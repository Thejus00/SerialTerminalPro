<script>
  const recentSessions = [
    { port: 'COM3', label: 'USB Serial', baud: 115200, date: '2023-10-27' },
    { port: 'ttyUSB0', label: 'Linux Dev', baud: 9600, date: '2023-10-25' },
    { port: 'COM1', label: 'Internal', baud: 57600, date: '2023-10-20' },
  ];
</script>

<div class="p-6 space-y-6 font-sans">
  <!-- Status card -->
  <div class="card bg-base-200 border border-base-300 p-6">
    <div class="badge badge-error gap-2 mb-3">
      <span class="w-2 h-2 rounded-full bg-current"></span>
      SYSTEM DISCONNECTED
    </div>
    <h2 class="text-xl font-bold mb-2 text-white">Port Access Required</h2>
    <p class="text-slate-400 mb-4 max-w-md">
      S422 Terminal is standing by. Establish a serial connection to
      start monitoring data streams or load a previous configuration
      to resume your workflow.
    </p>
    <div class="flex gap-3">
      <button class="btn btn-primary">Connect</button>
      <button class="btn btn-outline text-slate-300">Load Last Session</button>
    </div>
  </div>

  <div class="grid grid-cols-3 gap-6">
    <!-- Recent Sessions -->
    <div class="col-span-2 card bg-base-200 border border-base-300 p-4">
      <h3 class="font-mono text-sm text-slate-400 mb-3">RECENT SESSIONS</h3>
      <table class="table table-sm font-mono">
        <thead>
          <tr class="text-xs text-slate-500">
            <th>DEVICE/PORT</th><th>BAUD RATE</th><th>DATE</th><th></th>
          </tr>
        </thead>
        <tbody>
          {#each recentSessions as s}
            <tr class="hover:bg-base-300">
              <td class="text-slate-200">{s.port} <span class="text-slate-500">({s.label})</span></td>
              <td class="text-slate-200">{s.baud}</td>
              <td class="text-slate-200">{s.date}</td>
              <td>
                <button class="btn btn-xs btn-primary">▶</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <!-- Port Settings -->
    <div class="card bg-base-200 border border-base-300 p-4">
      <h3 class="font-mono text-sm text-slate-400 mb-3">PORT SETTINGS</h3>
      <label class="label text-xs text-slate-500">BAUD RATE</label>
      <select class="select select-bordered select-sm w-full mb-3 font-mono text-slate-200">
        <option>115200</option>
        <option>9600</option>
      </select>
      <label class="label text-xs text-slate-500">FLOW CONTROL</label>
      <div class="join w-full">
        <button class="btn btn-sm join-item flex-1 btn-primary">NONE</button>
        <button class="btn btn-sm join-item flex-1 text-slate-300">RTS/CTS</button>
      </div>
    </div>
  </div>

  <!-- System log -->
  <div class="card bg-base-200 border border-base-300 p-4">
    <h3 class="font-mono text-sm text-slate-400 mb-2">SYSTEM_INITIALIZATION_LOG</h3>
    <pre class="font-mono text-xs text-green-400 leading-relaxed">[00:00:01] kernel: Initializing serial drivers...
[00:00:02] drivers: USB serial bridge detected at port COM3.
[00:00:02] drivers: UART controller operational.
[00:00:03] s422: Listening for connection requests...</pre>
  </div>

  <!-- Stats -->
  <div class="stats bg-base-200 border border-base-300 w-full">
    <div class="stat">
      <div class="stat-title font-mono text-xs text-slate-500">TOTAL SESSIONS</div>
      <div class="stat-value text-2xl font-mono text-white">1,248</div>
    </div>
    <div class="stat">
      <div class="stat-title font-mono text-xs text-slate-500">LAST DURATION</div>
      <div class="stat-value text-2xl font-mono text-green-400">02:45:12</div>
    </div>
    <div class="stat">
      <div class="stat-title font-mono text-xs text-slate-500">AVG DATA/SEC</div>
      <div class="stat-value text-2xl font-mono text-amber-400">4.2 KB</div>
    </div>
  </div>
</div>