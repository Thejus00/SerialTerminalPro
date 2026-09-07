<script>
  import '../app.css';
  import favicon from '$lib/assets/favicon.svg';
  import { page } from '$app/stores';
  import {
    Home, LayoutGrid, SlidersHorizontal, Terminal,
    Repeat, Code2, Info, Settings
  } from 'lucide-svelte';
  import { invoke } from '@tauri-apps/api/core';
  import { IsConnected } from '$lib/store.js';
  import { sendRaw } from '$lib/helper.js';
  import { visualScript, log } from '$lib/visualScript.svelte.js';
  import { runGraphFrom, findTriggerNodes } from '../routes/flowtest/interpreter.js';
  import { autoresponderState, pushMatchHistory } from '$lib/autoresponder.svelte.js';

  let { children } = $props();

  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Configuration', href: '/configuration', icon: SlidersHorizontal },
    { label: 'Communication', href: '/communication', icon: Terminal },
    { label: 'Autoresponder', href: '/autoresponder', icon: Repeat },
    { label: 'Scripting', href: '/scripting', icon: Code2 },
    { label: 'Flow Test', href: '/flowtest', icon: Home },
  ];

  const bottomItems = [
    { label: 'About', href: '/about', icon: Info },
    { label: 'Settings', href: '/settings', icon: Settings },
  ];

  function bytesToHex(bytes) {
    return bytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  }

  // =====================================================================
  // Visual scripting engine — runs app-wide regardless of active screen
  // =====================================================================
  const scriptApi = {
    log,
    send: async (hex) => {
      if (!$IsConnected) {
        log(`(skipped real send — not connected) would send: ${hex}`, 'warn');
        return;
      }
      try {
        await sendRaw(hex);
      } catch (err) {
        log(`Send failed: ${err}`, 'error');
      }
    },
  };

  let vsSeenCount = 0;
  let vsPollHandle = null;

  async function visualScriptPollAndRun() {
    if (!$IsConnected || !visualScript.engineEnabled) return;
    try {
      const res = await invoke('read_data_page', { index: vsSeenCount, window: 20 });
      const rxEntries = res.entries
        .filter((e) => e && typeof e === 'object' && 'DataLog' in e)
        .map((e) => e.DataLog)
        .filter((d) => d.direction === 'Rx');

      const triggers = findTriggerNodes(visualScript.nodes, 'onDataReceived');
      for (const entry of rxEntries) {
        const hex = bytesToHex(entry.data);
        log(`RX: ${hex}`);
        for (const trigger of triggers) {
          await runGraphFrom(visualScript.nodes, visualScript.edges, trigger.id, { hex }, scriptApi);
        }
      }
      vsSeenCount = res.total_count;
    } catch (err) {
      log(`Poll error: ${err}`, 'error');
    }
  }

  $effect(() => {
    if ($IsConnected && visualScript.engineEnabled) {
      vsPollHandle = setInterval(visualScriptPollAndRun, 1000);
    }
    return () => {
      if (vsPollHandle) clearInterval(vsPollHandle);
    };
  });

  let previousConnected = $IsConnected;

  $effect(() => {
    const nowConnected = $IsConnected;
    if (nowConnected !== previousConnected) {
      if (nowConnected) {
        log('Connection established — running On Connect triggers.');
        for (const trigger of findTriggerNodes(visualScript.nodes, 'onConnect')) {
          runGraphFrom(visualScript.nodes, visualScript.edges, trigger.id, {}, scriptApi);
        }
      } else {
        log('Connection dropped — running On Disconnect triggers.');
        for (const trigger of findTriggerNodes(visualScript.nodes, 'onDisconnect')) {
          runGraphFrom(visualScript.nodes, visualScript.edges, trigger.id, {}, scriptApi);
        }
      }
      previousConnected = nowConnected;
    }
  });

  // =====================================================================
  // Autoresponder engine — runs app-wide regardless of active screen
  // =====================================================================
  function matchesAutoresponderRule(hexData, rule) {
    if (rule.matchType === 'exact') {
      return hexData.trim().toUpperCase() === rule.pattern.trim().toUpperCase();
    }
    try {
      return new RegExp(rule.pattern, 'i').test(hexData);
    } catch {
      return false;
    }
  }

  let arPollHandle = null;

  async function autoresponderPollAndMatch() {
    if (!$IsConnected || !autoresponderState.engineEnabled) return;
    try {
      const res = await invoke('read_data_page', { index: autoresponderState.seenCount, window: 20 });
      const rxEntries = res.entries
        .filter((e) => e && typeof e === 'object' && 'DataLog' in e)
        .map((e) => e.DataLog)
        .filter((d) => d.direction === 'Rx');

      for (const entry of rxEntries) {
        const hexData = bytesToHex(entry.data);
        const matchedRule = autoresponderState.rules.find((r) => r.enabled && matchesAutoresponderRule(hexData, r));

        if (matchedRule) {
          // sendRaw now genuinely throws on failure (backend returns
          // Result<(), String>), so a bad/dropped port during an
          // auto-reply shows up clearly in the history instead of
          // silently doing nothing or crashing the poll loop.
          try {
            await sendRaw(matchedRule.response);
            pushMatchHistory({
              time: entry.time,
              rx: hexData,
              result: `MATCH: ${matchedRule.pattern} → sent ${matchedRule.response}`,
              matched: true,
            });
          } catch (err) {
            pushMatchHistory({
              time: entry.time,
              rx: hexData,
              result: `MATCH but send failed: ${err}`,
              matched: false,
            });
          }
        } else {
          pushMatchHistory({ time: entry.time, rx: hexData, result: 'NO_MATCH', matched: false });
        }
      }
      autoresponderState.seenCount = res.total_count;
    } catch (err) {
      log(`Autoresponder poll failed: ${err}`, 'error');
    }
  }

  $effect(() => {
    if ($IsConnected && autoresponderState.engineEnabled) {
      arPollHandle = setInterval(autoresponderPollAndMatch, 1000);
    }
    return () => {
      if (arPollHandle) clearInterval(arPollHandle);
    };
  });
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<div class="flex h-screen bg-base-100 text-base-content font-sans">
  <aside class="w-25 bg-base-200 border-r border-base-300 flex flex-col justify-between py-4">
    <div>
      <div class="text-center mb-6">
        <div class="font-mono font-bold text-primary text-lg">S422</div>
        <div class="font-mono text-[10px] text-base-content/50">v2.1.0-stable</div>
      </div>
      <nav class="flex flex-col gap-1 px-2">
        {#each navItems as item}
          {@const active = $page.url.pathname === item.href}
          <a href={item.href} class="flex flex-col items-center gap-1 py-2 rounded-md text-[10px] transition-colors {active ? 'bg-primary text-primary-content' : 'text-base-content/70 hover:bg-base-300'}">
            <item.icon size={18} />
            <span>{item.label}</span>
          </a>
        {/each}
      </nav>
    </div>
    <nav class="flex flex-col gap-1 px-2">
      {#each bottomItems as item}
        {@const active = $page.url.pathname === item.href}
        <a href={item.href} class="flex flex-col items-center gap-1 py-2 rounded-md text-[10px] transition-colors {active ? 'bg-primary text-primary-content' : 'text-base-content/70 hover:bg-base-300'}">
          <item.icon size={18} />
          <span>{item.label}</span>
        </a>
      {/each}
    </nav>
  </aside>
  <main class="flex-1 overflow-y-auto">
    {@render children()}
  </main>
</div>
