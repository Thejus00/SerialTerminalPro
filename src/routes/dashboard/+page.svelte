<script>
  let activeTab = $state('controls');
  let inputFormat = $state('hex');
</script>

<div class="p-6 font-sans">
  <!-- Sub-tabs -->
  <div class="tabs tabs-bordered mb-6">
    <button
      class="tab {activeTab === 'controls' ? 'tab-active text-white' : 'text-slate-500'}"
      onclick={() => (activeTab = 'controls')}
    >
      Controls
    </button>
    <button
      class="tab {activeTab === 'packets' ? 'tab-active text-white' : 'text-slate-500'}"
      onclick={() => (activeTab = 'packets')}
    >
      Packets
    </button>
    <button
      class="tab {activeTab === 'recent' ? 'tab-active text-white' : 'text-slate-500'}"
      onclick={() => (activeTab = 'recent')}
    >
      Recent
    </button>
  </div>

  {#if activeTab === 'controls'}
    <div class="grid grid-cols-2 gap-6 mb-6">
      <!-- Direct Command -->
      <div class="card bg-base-200 border border-base-300 p-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-mono text-sm text-slate-300">Direct Command</h3>
          <span class="badge badge-outline text-slate-400 text-xs">READY</span>
        </div>

        <label class="label text-xs text-slate-500">INPUT FORMAT</label>
        <div class="join mb-3">
          <button
            class="btn btn-sm join-item {inputFormat === 'hex' ? 'btn-primary' : 'text-slate-300'}"
            onclick={() => (inputFormat = 'hex')}
          >
            HEX
          </button>
          <button
            class="btn btn-sm join-item {inputFormat === 'ascii' ? 'btn-primary' : 'text-slate-300'}"
            onclick={() => (inputFormat = 'ascii')}
          >
            ASCII
          </button>
        </div>

        <textarea
          class="textarea textarea-bordered w-full font-mono text-sm text-slate-200 mb-4"
          rows="3"
          placeholder="0x41 0x54 0x2B 0x47 0x4D 0x52 0x0D 0x0A"
        ></textarea>

        <div class="flex items-end gap-4">
          <div class="flex-1">
            <label class="label text-xs text-slate-500">REPEAT INTERVAL (MS)</label>
            <input class="input input-bordered input-sm w-full font-mono text-slate-200" value="1000" />
          </div>
          <label class="flex items-center gap-2 text-sm text-slate-300 pb-2">
            <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" />
            Enable Repeat
          </label>
          <button class="btn btn-primary btn-sm">▶ Transmit</button>
        </div>
      </div>

      <!-- Sequence Macros -->
      <div class="card bg-base-200 border border-base-300 p-5">
        <h3 class="font-mono text-sm text-slate-300 mb-4">Sequence Macros</h3>

        <div class="border-2 border-dashed border-base-300 rounded-lg h-24 flex flex-col items-center justify-center text-slate-500 mb-4">
          <p class="text-xs text-center px-4">Drop macro JSON configuration or click to browse.</p>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between p-2 rounded-md bg-base-300/50">
            <div>
              <div class="font-mono text-sm text-slate-200">INIT_MODEM_V1</div>
              <div class="text-xs text-slate-500">8 STEPS | 250MS DELAY</div>
            </div>
            <button class="btn btn-xs btn-ghost text-slate-400">▶</button>
          </div>
          <div class="flex items-center justify-between p-2 rounded-md bg-base-300/50">
            <div>
              <div class="font-mono text-sm text-slate-200">CALIBRATE_ADC</div>
              <div class="text-xs text-slate-500">3 STEPS | 1.2S DELAY</div>
            </div>
            <button class="btn btn-xs btn-ghost text-slate-400">▶</button>
          </div>
          <div class="flex items-center justify-between p-2 rounded-md bg-base-300/30 opacity-40">
            <div>
              <div class="font-mono text-sm text-slate-400">DEBUG_LOOP_BRK</div>
              <div class="text-xs text-slate-500">N/A | PERSISTENT</div>
            </div>
            <button class="btn btn-xs btn-ghost text-slate-500" disabled>▶</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats bg-base-200 border border-base-300 w-full">
      <div class="stat">
        <div class="stat-title font-mono text-xs text-slate-500">UP TIME</div>
        <div class="stat-value text-2xl font-mono text-white">02:14:55</div>
      </div>
      <div class="stat">
        <div class="stat-title font-mono text-xs text-slate-500">TX TOTAL</div>
        <div class="stat-value text-2xl font-mono text-primary">12.4 KB</div>
      </div>
      <div class="stat">
        <div class="stat-title font-mono text-xs text-slate-500">RX TOTAL</div>
        <div class="stat-value text-2xl font-mono text-amber-400">256.1 KB</div>
      </div>
      <div class="stat">
        <div class="stat-title font-mono text-xs text-slate-500">ERROR RATE</div>
        <div class="stat-value text-2xl font-mono text-red-400">0.02%</div>
      </div>
    </div>

  {:else if activeTab === 'packets'}
    <div class="card bg-base-200 border border-base-300 p-4">
      <table class="table table-sm font-mono">
        <thead>
          <tr class="text-xs text-slate-500">
            <th>#</th><th>TX/RX</th><th>DATE</th><th>BYTES</th>
          </tr>
        </thead>
        <tbody>
          <tr class="text-slate-600">
            <td colspan="4" class="text-center py-8">No packets captured yet</td>
          </tr>
        </tbody>
      </table>
    </div>

  {:else}
    <div class="card bg-base-200 border border-base-300 p-4">
      <p class="text-slate-500 text-center py-8">No recent activity</p>
    </div>
  {/if}
</div>