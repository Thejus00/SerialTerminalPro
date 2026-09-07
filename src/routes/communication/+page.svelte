<script>
  import { invoke } from '@tauri-apps/api/core';
  import { IsConnected, SerialPortConfig, RecentPackets, RunningMacroIds } from '$lib/store.js';
  import { sendRaw, executeCommands } from '$lib/helper.js';

  // --- Live message log (from the old Communication screen) -----------------
  let messages = $state([]);
  let pollHandle = null;

  async function pollLog() {
    if (!$IsConnected) return;
    try {
      const res = await invoke('read_data_page', { index: messages.length, window: 20 });
      const dataLogs = res.entries
        .filter((e) => e && typeof e === 'object' && 'DataLog' in e)
        .map((e) => e.DataLog);
      if (dataLogs.length > 0) {
        messages = [...messages, ...dataLogs];
      }
    } catch (err) {
      console.error('Failed to poll data page', err);
    }
  }

  $effect(() => {
    if ($IsConnected) {
      pollHandle = setInterval(pollLog, 1000);
    }
    return () => {
      if (pollHandle) clearInterval(pollHandle);
    };
  });

  const demoScript = [
    { direction: 'Tx', text: 'AT+GMR' },
    { direction: 'Rx', text: 'SDK version:1.5.4(ba07000)\nOK' },
    { direction: 'Tx', text: 'AT+CWMODE=1' },
    { direction: 'Rx', text: 'OK' },
    { direction: 'Rx', text: 'STATUS: READY' },
  ];

  function textToBytes(text) {
    return Array.from(text).map((c) => c.charCodeAt(0));
  }

  function injectDemoData() {
    const now = new Date();
    const newMessages = demoScript.map((entry, i) => ({
      direction: entry.direction,
      time: new Date(now.getTime() + i * 400).toTimeString().split(' ')[0],
      data: textToBytes(entry.text),
      simulated: true,
    }));
    messages = [...messages, ...newMessages];
  }

  let viewMode = $state('text');
  let filterQuery = $state('');
  let autoScroll = $state(true);

  const filteredMessages = $derived(
    filterQuery.trim()
      ? messages.filter((m) => bytesToText(m.data).toLowerCase().includes(filterQuery.toLowerCase()))
      : messages
  );

  function bytesToText(bytes) {
    return bytes.map((b) => String.fromCharCode(b)).join('');
  }

  function bytesToHex(bytes) {
    return bytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  }

  function hexDump(bytes) {
    const rows = [];
    for (let i = 0; i < bytes.length; i += 16) {
      const chunk = bytes.slice(i, i + 16);
      const hex = chunk.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
      rows.push({ offset: i.toString(16).padStart(4, '0').toUpperCase(), hex });
    }
    return rows;
  }

  let sendInput = $state('');
  let sending = $state(false);

  async function sendMessage() {
    if (!$IsConnected || !sendInput.trim()) return;
    sending = true;
    try {
      const hex = Array.from(sendInput)
        .map((c) => c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(' ');
      await sendRaw(hex);
      sendInput = '';
    } catch (err) {
      console.error('Send failed', err);
    } finally {
      sending = false;
    }
  }

  function handleSendKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function clearMessages() {
    messages = [];
  }

  function exportMessages() {
    const lines = messages.map(
      (m) => `[${m.time}]${m.simulated ? ' [DEMO]' : ''} ${m.direction.toUpperCase()}: ${bytesToText(m.data).replace(/\n/g, '\\n')}`
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `s422-session-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const bytesReceived = $derived(
    messages.filter((m) => m.direction === 'Rx').reduce((sum, m) => sum + m.data.length, 0)
  );
  const packetsSent = $derived(messages.filter((m) => m.direction === 'Tx').length);

  let logContainer = $state(null);
  $effect(() => {
    messages.length;
    if (autoScroll && logContainer) {
      logContainer.scrollTop = logContainer.scrollHeight;
    }
  });

  // --- Side panel: Controls / Packets / Recent (from the old Dashboard screen) ----
  let sideTab = $state('controls');

  // Controls: Direct Command
  let cmdString = $state('');
  let cmdInterval = $state(1000);
  let cmdIsRepeated = $state(false);
  let cmdSending = $state(false);

  async function transmit() {
    if (!$IsConnected || !cmdString.trim()) return;
    cmdSending = true;
    try {
      await sendRaw(cmdString);
    } catch (err) {
      console.error('Send failed', err);
    } finally {
      cmdSending = false;
    }
  }

  // Controls: Sequence Macros
  let macros = $state([]);
  let dragOver = $state(false);

  function handleMacroUpload(event) {
    const file = event.target?.files?.[0] || event.dataTransfer?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        macros = JSON.parse(e.target.result);
      } catch (err) {
        console.error('Invalid macro JSON', err);
      }
    };
    reader.readAsText(file);
  }

  function isRunning(name) {
    return $RunningMacroIds.has(name);
  }

  // Packets tab: reuses the same polled `messages` array — no separate fetch needed,
  // since it's the same underlying data as the main log, just table-formatted.
</script>

<div class="flex h-full font-sans">
  <!-- Main log area -->
  <div class="flex-1 flex flex-col">
    <div class="flex items-center gap-2 px-4 py-1.5 border-b border-base-300 bg-base-200 text-xs font-mono">
      <span class="w-2 h-2 rounded-full {$IsConnected ? 'bg-green-400' : 'bg-red-400'}"></span>
      {$IsConnected ? `${$SerialPortConfig.port}: ${$SerialPortConfig.baud_rate} ${$SerialPortConfig.data_bits}${($SerialPortConfig.parity ?? 'N')[0]}${$SerialPortConfig.stop_bits}` : 'Not connected'}
    </div>

    <div class="flex items-center gap-3 px-4 py-2 border-b border-base-300 bg-base-200">
      <input class="input input-bordered input-sm w-56 font-mono text-slate-200" placeholder="Filter stream..." bind:value={filterQuery} />
      <div class="join">
        <button class="btn btn-xs join-item {viewMode === 'text' ? 'btn-primary' : 'text-slate-300'}" onclick={() => (viewMode = 'text')}>TEXT</button>
        <button class="btn btn-xs join-item {viewMode === 'hex' ? 'btn-primary' : 'text-slate-300'}" onclick={() => (viewMode = 'hex')}>HEX</button>
        <button class="btn btn-xs join-item {viewMode === 'ascii' ? 'btn-primary' : 'text-slate-300'}" onclick={() => (viewMode = 'ascii')}>ASCII</button>
      </div>
      <button class="btn btn-xs text-slate-300" onclick={clearMessages}>Clear</button>
      <button class="btn btn-xs text-slate-300" onclick={exportMessages}>Export</button>
      <button class="btn btn-xs btn-outline btn-warning" onclick={injectDemoData}>+ Simulate Data</button>
      <label class="flex items-center gap-2 text-xs text-slate-400 ml-auto">
        Auto-scroll
        <input type="checkbox" class="toggle toggle-primary toggle-xs" bind:checked={autoScroll} />
      </label>
    </div>

    <div class="flex-1 overflow-y-auto p-4 space-y-3" bind:this={logContainer}>
      {#if !$IsConnected && messages.length === 0}
        <p class="text-slate-600 text-sm text-center py-10">
          Not connected. Head to Configuration to connect a port, or click "Simulate Data" above for a demo.
        </p>
      {:else if filteredMessages.length === 0}
        <p class="text-slate-600 text-sm text-center py-10">
          {messages.length === 0 ? 'No messages yet.' : 'No messages match your filter.'}
        </p>
      {:else}
        {#each filteredMessages as msg, i (i)}
          <div class="flex {msg.direction === 'Tx' ? 'justify-end' : 'justify-start'}">
            <div class="max-w-lg">
              <div class="rounded-lg px-3 py-2 font-mono text-sm {msg.direction === 'Tx' ? 'bg-primary text-white' : 'bg-base-200 border border-base-300 text-slate-200'}">
                <div class="text-[10px] opacity-60 mb-1 flex items-center gap-2">
                  {msg.direction === 'Tx' ? '↑ TX' : '↓ RX'}
                  {#if msg.simulated}
                    <span class="badge badge-xs badge-warning">DEMO</span>
                  {/if}
                </div>
                {#if viewMode === 'text'}
                  <div class="whitespace-pre-wrap wrap-break-word">{bytesToText(msg.data)}</div>
                {:else if viewMode === 'hex'}
                  <div class="space-y-0.5">
                    {#each hexDump(msg.data) as row}
                      <div class="text-xs"><span class="opacity-50">{row.offset}:</span> {row.hex}</div>
                    {/each}
                  </div>
                {:else}
                  <div class="text-xs break-all opacity-80">{bytesToHex(msg.data)}</div>
                {/if}
              </div>
              <div class="text-[10px] text-slate-500 mt-1 {msg.direction === 'Tx' ? 'text-right' : ''}">{msg.time}</div>
            </div>
          </div>
        {/each}
      {/if}
    </div>

    <div class="border-t border-base-300 bg-base-200 p-3 flex gap-2">
      <input
        class="input input-bordered flex-1 font-mono text-slate-200"
        placeholder={$IsConnected ? 'Type command here...' : 'Connect to a port first'}
        bind:value={sendInput}
        onkeydown={handleSendKeydown}
        disabled={!$IsConnected}
      />
      <button class="btn btn-primary" onclick={sendMessage} disabled={!$IsConnected || !sendInput.trim() || sending}>
        {sending ? '…' : 'Send ➤'}
      </button>
    </div>
  </div>

  <!-- Side panel: Controls / Packets / Recent -->
  <div class="w-96 bg-base-200 border-l border-base-300 flex flex-col">
    <div class="tabs tabs-bordered px-2 pt-2">
      <button class="tab {sideTab === 'controls' ? 'tab-active text-white' : 'text-slate-500'}" onclick={() => (sideTab = 'controls')}>Controls</button>
      <button class="tab {sideTab === 'packets' ? 'tab-active text-white' : 'text-slate-500'}" onclick={() => (sideTab = 'packets')}>Packets</button>
      <button class="tab {sideTab === 'recent' ? 'tab-active text-white' : 'text-slate-500'}" onclick={() => (sideTab = 'recent')}>Recent</button>
    </div>

    <div class="flex-1 overflow-y-auto p-4">
      {#if sideTab === 'controls'}
        <div class="space-y-4">
          <div>
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-mono text-sm text-slate-300">Direct Command</h3>
              <span class="badge badge-outline text-slate-400 text-xs">{$IsConnected ? 'READY' : 'DISCONNECTED'}</span>
            </div>
            <textarea
              class="textarea textarea-bordered w-full font-mono text-sm text-slate-200 mb-3"
              rows="2"
              placeholder="41 54 2B 47 4D 52 0D 0A"
              bind:value={cmdString}
            ></textarea>
            <div class="flex items-center gap-2 mb-3">
              <input class="input input-bordered input-sm flex-1 font-mono text-slate-200" type="number" bind:value={cmdInterval} disabled={!cmdIsRepeated} />
              <label class="flex items-center gap-1 text-xs text-slate-300 whitespace-nowrap">
                <input type="checkbox" class="checkbox checkbox-primary checkbox-xs" bind:checked={cmdIsRepeated} />
                Repeat
              </label>
            </div>
            <button class="btn btn-primary btn-sm w-full" onclick={transmit} disabled={!$IsConnected || !cmdString.trim() || cmdSending}>
              {cmdSending ? '…' : '▶ Transmit'}
            </button>
          </div>

          <div class="divider my-2"></div>

          <div>
            <h3 class="font-mono text-sm text-slate-300 mb-3">Sequence Macros</h3>
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
              role="region"
              aria-label="Macro JSON dropzone"
              class="border-2 border-dashed rounded-lg h-20 flex flex-col items-center justify-center text-slate-500 mb-3 transition-colors {dragOver ? 'border-primary' : 'border-base-300'}"
              ondragover={(e) => { e.preventDefault(); dragOver = true; }}
              ondragleave={() => (dragOver = false)}
              ondrop={(e) => { e.preventDefault(); dragOver = false; handleMacroUpload(e); }}
            >
              <p class="text-xs text-center px-4 mb-1">Drop macro JSON or click to browse.</p>
              <label class="btn btn-xs btn-outline text-slate-300 cursor-pointer">
                Browse
                <input type="file" accept=".json" hidden onchange={handleMacroUpload} />
              </label>
            </div>

            {#if macros.length === 0}
              <p class="text-slate-600 text-xs text-center py-3">No macros loaded yet.</p>
            {:else}
              <div class="space-y-2">
                {#each macros as macro}
                  <div class="flex items-center justify-between p-2 rounded-md bg-base-300/50">
                    <div>
                      <div class="font-mono text-xs text-slate-200">{macro.Name}</div>
                      <div class="text-[10px] text-slate-500">
                        {macro.Packets?.length ?? 0} STEPS{macro.IsRepetitive ? ` | ${macro.IntervalMs}ms` : ''}
                      </div>
                    </div>
                    <button
                      class="btn btn-xs {isRunning(macro.Name) ? 'btn-error' : 'btn-ghost text-slate-400'}"
                      disabled={!$IsConnected && !isRunning(macro.Name)}
                      onclick={() => executeCommands(macro)}
                    >
                      {isRunning(macro.Name) ? '■' : '▶'}
                    </button>
                  </div>
                {/each}
              </div>
            {/if}
          </div>
        </div>

      {:else if sideTab === 'packets'}
        {#if messages.length === 0}
          <p class="text-slate-600 text-sm text-center py-8">No packets captured yet.</p>
        {:else}
          <table class="table table-sm font-mono">
            <thead>
              <tr class="text-xs text-slate-500">
                <th>#</th><th>DIR</th><th>TIME</th><th>BYTES</th>
              </tr>
            </thead>
            <tbody>
              {#each messages as p, i}
                <tr class="hover:bg-base-300">
                  <td class="text-slate-500">{i + 1}</td>
                  <td>
                    <span class="badge badge-sm {p.direction === 'Tx' ? 'badge-primary' : 'badge-success'}">{p.direction?.toUpperCase()}</span>
                  </td>
                  <td class="text-slate-400 text-xs">{p.time}</td>
                  <td class="text-slate-200 truncate max-w-32 text-xs">{bytesToHex(p.data)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}

      {:else}
        {#if $RecentPackets.length === 0}
          <p class="text-slate-500 text-center py-8">No recent activity</p>
        {:else}
          <table class="table table-sm font-mono">
            <thead>
              <tr class="text-xs text-slate-500">
                <th>DATA</th><th>LEN</th><th>TIME</th>
              </tr>
            </thead>
            <tbody>
              {#each $RecentPackets as packet}
                <tr class="hover:bg-base-300">
                  <td class="text-slate-200 truncate max-w-32 text-xs">{packet.Data}</td>
                  <td class="text-slate-400 text-xs">{packet.Length}B</td>
                  <td class="text-slate-500 text-xs">{new Date(packet.Timestamp).toLocaleTimeString()}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}
      {/if}
    </div>

    <!-- Live metrics footer -->
    <div class="border-t border-base-300 p-3 grid grid-cols-2 gap-2">
      <div class="bg-base-300/50 rounded-md p-2">
        <div class="text-[10px] text-slate-500 font-mono">RX BYTES</div>
        <div class="text-sm font-mono text-green-400">{bytesReceived}</div>
      </div>
      <div class="bg-base-300/50 rounded-md p-2">
        <div class="text-[10px] text-slate-500 font-mono">TX PACKETS</div>
        <div class="text-sm font-mono text-white">{packetsSent}</div>
      </div>
    </div>
  </div>
</div>
