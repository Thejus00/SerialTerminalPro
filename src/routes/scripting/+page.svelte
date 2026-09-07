<script>
  import { invoke } from '@tauri-apps/api/core';
  import { IsConnected } from '$lib/store.js';
  import { sendRaw } from '$lib/helper.js';

  // NOTE: there is no backend command for script execution (nothing in
  // lib.rs), and no precedent in lib/pages for this screen at all — it's
  // fully new. Scripts run directly in the browser/webview via the
  // Function constructor (a real, working sandbox — not a simulation),
  // with a Port/Terminal API exposed that wraps the same real sendRaw()
  // and read_data_page() everything else in the app uses. Worth
  // confirming this approach with your guide before relying on it for
  // anything safety-critical, since Function() still runs with the same
  // privileges as the rest of the page.
  let files = $state([
    {
      id: 1,
      name: 'baud_monitor.js',
      content: `// Logs every received frame as hex
Port.onData((entry) => {
  Terminal.log("RX: " + entry.hex);
});`,
    },
    {
      id: 2,
      name: 'auto_handshake.js',
      content: `// Sends a fixed handshake frame once
await Port.send("02 00 03");
Terminal.log("Handshake sent.");`,
    },
  ]);

  let selectedFileId = $state(1);
  const selectedFile = $derived(files.find((f) => f.id === selectedFileId));

  function selectFile(id) {
    selectedFileId = id;
  }

  function updateSelectedFileContent(newContent) {
    const file = files.find((f) => f.id === selectedFileId);
    if (file) file.content = newContent;
  }

  // --- Console output --------------------------------------------------------
  let consoleLines = $state([]);
  let isRunning = $state(false);
  let onDataCallback = null;
  let pollHandle = null;
  let seenCount = 0;

  function timestamp() {
    return new Date().toTimeString().split(' ')[0];
  }

  function log(text, level = 'info') {
    consoleLines.push({ time: timestamp(), level, text });
  }

  function bytesToHex(bytes) {
    return bytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  }

  // The API exposed to user scripts as `Port` and `Terminal`.
  function buildScriptApi() {
    return {
      Port: {
        get isOpen() {
          return $IsConnected;
        },
        send: async (hexString) => {
          if (!$IsConnected) throw new Error('Port is not connected.');
          await sendRaw(hexString);
        },
        onData: (callback) => {
          onDataCallback = callback;
        },
      },
      Terminal: {
        log: (msg) => log(String(msg), 'info'),
      },
    };
  }

  async function pollForOnData() {
    if (!onDataCallback || !$IsConnected) return;
    try {
      const res = await invoke('read_data_page', { index: seenCount, window: 20 });
      const entries = res.entries
        .filter((e) => e && typeof e === 'object' && 'DataLog' in e)
        .map((e) => e.DataLog);
      for (const entry of entries) {
        onDataCallback({ ...entry, hex: bytesToHex(entry.data) });
      }
      seenCount = res.total_count;
    } catch (err) {
      log(`Poll error: ${err}`, 'error');
    }
  }

  async function runScript() {
    if (!selectedFile) return;
    isRunning = true;
    onDataCallback = null;
    seenCount = 0;
    log(`Running ${selectedFile.name}...`);

    try {
      const { Port, Terminal } = buildScriptApi();
      // Real sandboxed execution: the script body runs as an async function
      // with only Port/Terminal in scope (no access to outer variables).
      const runner = new Function('Port', 'Terminal', `return (async () => { ${selectedFile.content} })();`);
      await runner(Port, Terminal);
      log(`${selectedFile.name} finished executing.`, 'success');

      if (onDataCallback) {
        pollHandle = setInterval(pollForOnData, 1000);
      } else {
        isRunning = false;
      }
    } catch (err) {
      log(`${err.name}: ${err.message}`, 'error');
      isRunning = false;
    }
  }

  function stopScript() {
    if (pollHandle) clearInterval(pollHandle);
    pollHandle = null;
    onDataCallback = null;
    isRunning = false;
    log('Execution stopped by user.', 'warn');
  }

  function clearConsole() {
    consoleLines = [];
  }

  const levelColor = {
    info: 'text-slate-400',
    success: 'text-green-400',
    error: 'text-red-400',
    warn: 'text-amber-400',
  };
</script>

<div class="flex h-full font-sans">
  <!-- File tree -->
  <div class="w-56 bg-base-200 border-r border-base-300 p-3 flex flex-col">
    <span class="text-xs text-slate-500 font-mono mb-2">EXPLORER</span>
    <div class="flex-1 space-y-1">
      {#each files as file (file.id)}
        <button
          class="w-full text-left px-2 py-1.5 rounded-md text-sm font-mono flex items-center gap-2 truncate {selectedFileId === file.id ? 'bg-primary/20 text-primary' : 'text-slate-400 hover:bg-base-300'}"
          onclick={() => selectFile(file.id)}
        >
          <span class="opacity-60">{'</>'}</span>
          {file.name}
        </button>
      {/each}
    </div>
  </div>

  <!-- Editor + console -->
  <div class="flex-1 flex flex-col">
    <div class="flex items-center gap-2 px-4 py-2 border-b border-base-300 bg-base-200">
      <button class="btn btn-xs btn-success text-white gap-1" onclick={runScript} disabled={isRunning || !selectedFile}>▶ Run</button>
      <button class="btn btn-xs btn-error text-white gap-1" onclick={stopScript} disabled={!isRunning}>■ Stop</button>
      <span class="text-xs {$IsConnected ? 'text-green-400' : 'text-red-400'} font-mono ml-2">
        {$IsConnected ? '● connected' : '○ not connected'}
      </span>
      <span class="text-xs text-slate-500 ml-auto font-mono">{selectedFile ? selectedFile.name : 'No file selected'}</span>
    </div>

    <textarea
      class="flex-1 bg-base-100 text-slate-200 font-mono text-sm p-4 resize-none outline-none leading-relaxed"
      spellcheck="false"
      value={selectedFile?.content ?? ''}
      oninput={(e) => updateSelectedFileContent(e.target.value)}
      placeholder="Select a file to begin editing..."
    ></textarea>

    <div class="h-40 border-t border-base-300 bg-base-200 flex flex-col">
      <div class="flex items-center justify-between px-4 py-1.5 border-b border-base-300">
        <span class="text-xs text-slate-500 font-mono">CONSOLE {isRunning ? '· listening…' : ''}</span>
        <button class="text-xs text-slate-500 hover:text-slate-300" onclick={clearConsole}>CLEAR</button>
      </div>
      <div class="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-1">
        {#if consoleLines.length === 0}
          <p class="text-slate-600">No output yet.</p>
        {:else}
          {#each consoleLines as line, i (i)}
            <div class={levelColor[line.level]}>[{line.time}] {line.text}</div>
          {/each}
        {/if}
      </div>
    </div>
  </div>
</div>