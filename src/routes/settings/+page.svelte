<script>
  import { onMount } from 'svelte';
  import { invoke } from '@tauri-apps/api/core';

  // --- Interface: real theme toggle -------------------------------------------
  // Genuinely functional — swaps DaisyUI's data-theme attribute on <html>.
  // Persisted to localStorage directly (separate from store.js's stores,
  // since this is a UI preference, not serial-related state).
  let lightMode = $state(false);

  onMount(() => {
    const saved = localStorage.getItem('s422-theme');
    lightMode = saved === 'light';
    applyTheme();
  });

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', lightMode ? 's422light' : 's422dark');
    localStorage.setItem('s422-theme', lightMode ? 'light' : 'dark');
  }

  function toggleTheme() {
    lightMode = !lightMode;
    applyTheme();
  }

  let bufferLimit = $state('5000');
  const bufferOptions = ['1000', '5000', '10000', '50000'];

  // --- Logging -----------------------------------------------------------------
  // NOTE: start_log/stop_log take no arguments — the backend always writes
  // to `session_<timestamp>.log` in the app's working directory (see
  // fs.rs/app.rs). The destination path and "include hex data" toggle
  // below are UI-only right now; there's no backend support for a custom
  // path or format yet. Worth asking your guide if that's planned.
  let logDestination = $state('(backend writes to session_<timestamp>.log automatically)');
  let autoLogOnStartup = $state(false);
  let includeHexData = $state(true);
  let isLogging = $state(false);

    async function toggleLogging() {
  try {
    if (isLogging) {
      await invoke('stop_log');
      isLogging = false;
    } else {
      await invoke('start_log');
      isLogging = true;
    }
  } catch (err) {
    console.error('Logging toggle failed:', err);
    // optionally surface this to the UI the same way Configuration does
  }
}

  // --- Hardware Safety -----------------------------------------------------------
  // NOTE: no backend command exists for port-locking behavior — this is a
  // UI-only preference placeholder until your guide confirms whether it's
  // planned, and if so, how it should be enforced.
  let strictPortLocking = $state(true);

  // --- System Uptime: genuinely real, computed client-side ------------------------
  let uptimeSeconds = $state(0);
  onMount(() => {
    const interval = setInterval(() => (uptimeSeconds += 1), 1000);
    return () => clearInterval(interval);
  });

  function formatUptime(totalSeconds) {
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  const shortcuts = [
    { command: 'Clear Console', shortcut: 'Ctrl + L', description: 'Purges all text from the terminal buffer' },
    { command: 'Send Break', shortcut: 'Alt + B', description: 'Triggers hardware line break condition' },
    { command: 'Reconnect Port', shortcut: 'Ctrl + R', description: 'Closes and re-opens current COM handle' },
    { command: 'Toggle HEX View', shortcut: 'Ctrl + H', description: 'Switches terminal between ASCII and HEX' },
  ];
</script>

<div class="p-6 font-sans space-y-6 max-w-4xl">
  <h2 class="text-xl font-bold text-white mb-1">System Preferences</h2>
  <p class="text-slate-400 text-sm mb-4">Global configuration for terminal behavior and interface style.</p>

  <div class="grid grid-cols-2 gap-6">
    <!-- Interface -->
    <div class="card bg-base-200 border border-base-300 p-5">
      <h3 class="font-mono text-sm text-slate-300 mb-4">Interface</h3>

      <div class="flex items-center justify-between mb-4">
        <div>
          <div class="text-sm text-slate-200">Light Mode</div>
          <div class="text-xs text-slate-500">High contrast technical UI</div>
        </div>
        <input type="checkbox" class="toggle toggle-primary" checked={lightMode} onchange={toggleTheme} />
      </div>

      <label class="label text-xs text-slate-500" for="bufferLimit">TERMINAL BUFFER LIMIT</label>
      <select id="bufferLimit" class="select select-bordered select-sm w-full font-mono text-slate-200" bind:value={bufferLimit}>
        {#each bufferOptions as opt}
          <option value={opt}>{Number(opt).toLocaleString()} Lines</option>
        {/each}
      </select>
    </div>

    <!-- Logging -->
    <div class="card bg-base-200 border border-base-300 p-5">
      <h3 class="font-mono text-sm text-slate-300 mb-4">Logging</h3>

      <label class="label text-xs text-slate-500" for="logDest">LOG FILE DESTINATION</label>
      <input id="logDest" class="input input-bordered input-sm w-full font-mono text-slate-500 text-xs mb-3" value={logDestination} readonly />

      <div class="flex flex-col gap-2 mb-4">
        <label class="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" bind:checked={autoLogOnStartup} />
          Auto-log on startup
        </label>
        <label class="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" bind:checked={includeHexData} />
          Include hex data
        </label>
      </div>

      <button class="btn btn-sm {isLogging ? 'btn-error' : 'btn-primary'} w-full" onclick={toggleLogging}>
        {isLogging ? '■ Stop Logging' : '● Start Logging'}
      </button>
    </div>
  </div>

  <!-- Keyboard Shortcuts -->
  <div class="card bg-base-200 border border-base-300 p-5">
    <div class="flex items-center justify-between mb-4">
      <h3 class="font-mono text-sm text-slate-300">Keyboard Shortcuts</h3>
      <span class="text-xs text-slate-600">MANAGE CUSTOM BINDINGS</span>
    </div>
    <table class="table table-sm font-mono">
      <thead>
        <tr class="text-xs text-slate-500">
          <th>COMMAND</th><th>SHORTCUT</th><th>DESCRIPTION</th>
        </tr>
      </thead>
      <tbody>
        {#each shortcuts as s}
          <tr class="hover:bg-base-300">
            <td class="text-slate-200">{s.command}</td>
            <td><kbd class="kbd kbd-sm">{s.shortcut}</kbd></td>
            <td class="text-slate-500">{s.description}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="grid grid-cols-2 gap-6">
    <!-- Hardware Safety -->
    <div class="card border border-error/30 bg-error/5 p-5">
      <h3 class="font-mono text-sm text-amber-400 mb-3 flex items-center gap-2">⚠ Hardware Safety</h3>
      <div class="flex items-start justify-between">
        <div>
          <div class="text-sm text-slate-200">Strict Port Locking</div>
          <div class="text-xs text-slate-500 max-w-xs">Prevents other apps from hijacking COM</div>
        </div>
        <input type="checkbox" class="checkbox checkbox-error checkbox-sm mt-1" bind:checked={strictPortLocking} />
      </div>
      <p class="text-xs text-slate-600 italic mt-3">
        Changes to hardware parameters require a system restart or port reinitialization.
      </p>
    </div>

    <!-- System Uptime -->
    <div class="card bg-base-200 border border-base-300 p-5 text-center">
      <h3 class="font-mono text-sm text-slate-400 mb-2">SYSTEM UPTIME</h3>
      <div class="text-3xl font-mono text-green-400 mb-2">{formatUptime(uptimeSeconds)}</div>
      <p class="text-xs text-slate-600">Last Critical Error: None Detected</p>
    </div>
  </div>
</div>