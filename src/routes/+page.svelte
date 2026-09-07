<script>
  import { goto } from '$app/navigation';
  import { invoke } from '@tauri-apps/api/core';
  import { IsConnected, SerialPortConfig, RecentPackets } from '$lib/store.js';

  async function connectAndGo() {
    // Home doesn't own the connection form — Configuration does.
    // If a port is already selected (persisted from a previous session),
    // reuse it; otherwise send the user to Configuration to pick one.
    if (!$SerialPortConfig.port) {
      goto('/configuration');
      return;
    }
    await invoke('connect', { config: $SerialPortConfig });
    $IsConnected = true;
  }

  function loadLastSession() {
    goto('/configuration');
  }
</script>

<div class="p-6 space-y-6 font-sans">
  <!-- Status card -->
  <div class="card bg-base-200 border border-base-300 p-6">
    <div class="badge {$IsConnected ? 'badge-success' : 'badge-error'} gap-2 mb-3">
      <span class="w-2 h-2 rounded-full bg-current"></span>
      {$IsConnected ? `CONNECTED: ${$SerialPortConfig.port}` : 'SYSTEM DISCONNECTED'}
    </div>
    <h2 class="text-xl font-bold mb-2 text-white">
      {$IsConnected ? 'Terminal Active' : 'Port Access Required'}
    </h2>
    <p class="text-slate-400 mb-4 max-w-md">
      {#if $IsConnected}
        Connected to {$SerialPortConfig.port} at {$SerialPortConfig.baud_rate} baud.
        Head to Communication to view live data.
      {:else}
        S422 Terminal is standing by. Establish a serial connection to
        start monitoring data streams or load a previous configuration
        to resume your workflow.
      {/if}
    </p>
    <div class="flex gap-3">
      {#if $IsConnected}
        <a href="/communication" class="btn btn-primary">Go to Communication</a>
      {:else}
        <button class="btn btn-primary" onclick={connectAndGo}>Connect</button>
      {/if}
      <button class="btn btn-outline text-slate-300" onclick={loadLastSession}>
        {$SerialPortConfig.port ? `Edit Config (${$SerialPortConfig.port})` : 'Configure a Port'}
      </button>
    </div>
  </div>

  <!-- Recent Packets -->
  <div class="card bg-base-200 border border-base-300 p-4">
    <h3 class="font-mono text-sm text-slate-400 mb-3">RECENT PACKETS</h3>

    {#if $RecentPackets.length === 0}
      <p class="text-slate-600 text-sm text-center py-8">
        No packets sent yet. Recent frames you transmit will appear here.
      </p>
    {:else}
      <table class="table table-sm font-mono">
        <thead>
          <tr class="text-xs text-slate-500">
            <th>DATA</th><th>LENGTH</th><th>TIMESTAMP</th>
          </tr>
        </thead>
        <tbody>
          {#each $RecentPackets.slice(0, 8) as packet}
            <tr class="hover:bg-base-300">
              <td class="text-slate-200 truncate max-w-xs">{packet.Data}</td>
              <td class="text-slate-400">{packet.Length}B</td>
              <td class="text-slate-500">{new Date(packet.Timestamp).toLocaleTimeString()}</td>
            </tr>
          {/each}
        </tbody>
      </table>
      {#if $RecentPackets.length > 8}
        <p class="text-xs text-slate-600 text-center mt-2">
          +{$RecentPackets.length - 8} more — see Dashboard for full history
        </p>
      {/if}
    {/if}
  </div>

  <!-- Current port settings snapshot -->
  <div class="card bg-base-200 border border-base-300 p-4">
    <h3 class="font-mono text-sm text-slate-400 mb-3">CURRENT PORT SETTINGS</h3>
    {#if $SerialPortConfig.port}
      <div class="grid grid-cols-4 gap-4 text-sm font-mono">
        <div>
          <div class="text-slate-500 text-xs">PORT</div>
          <div class="text-slate-200">{$SerialPortConfig.port}</div>
        </div>
        <div>
          <div class="text-slate-500 text-xs">BAUD</div>
          <div class="text-slate-200">{$SerialPortConfig.baud_rate}</div>
        </div>
        <div>
          <div class="text-slate-500 text-xs">DATA BITS</div>
          <div class="text-slate-200">{$SerialPortConfig.data_bits}</div>
        </div>
        <div>
          <div class="text-slate-500 text-xs">PARITY</div>
          <div class="text-slate-200">{$SerialPortConfig.parity}</div>
        </div>
      </div>
    {:else}
      <p class="text-slate-600 text-sm">
        No port configured yet. <a href="/configuration" class="link text-primary">Set one up →</a>
      </p>
    {/if}
  </div>
</div>