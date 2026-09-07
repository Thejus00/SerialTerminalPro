<script>
  import { onMount } from 'svelte';
  import { invoke } from '@tauri-apps/api/core';
  import { SerialPortConfig, PacketConfig, IsConnected } from '$lib/store.js';
  import { getSaveFilePath, openFilePath } from '$lib/scripts/plugin.js';

  let activeTab = $state('port');

  // --- Serial Config (ported from SerialConfig.svelte) ---------------------
  let allPorts = $state([]);

  const baudRates = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 256000];

  onMount(() => {
    if (!$SerialPortConfig.port && Object.keys($SerialPortConfig).length === 0) {
      $SerialPortConfig = {
        port: null,
        baud_rate: 9600,
        data_bits: 8,
        stop_bits: 1,
        parity: 'None',
        flow_control: 'None',
      };
    }
    requestPorts();
  });

  async function requestPorts() {
    try {
      allPorts = await invoke('refresh_ports', {});
    } catch (err) {
      console.error('Failed to refresh ports', err);
    }
  }

  // Real connect/disconnect now return Result<(), String> from the backend,
  // so a failed connection (bad port, port busy, etc.) shows up here as a
  // genuine error message instead of the app silently pretending it worked.
  let connectError = $state('');

  async function toggleConnection() {
    if ($IsConnected) {
      try {
        await invoke('disconnect');
      } catch (err) {
        connectError = err;
      }
      $IsConnected = false;
    } else {
      if (!$SerialPortConfig.port) return;
      connectError = '';
      try {
        await invoke('connect', { config: $SerialPortConfig });
        $IsConnected = true;
      } catch (err) {
        connectError = err;
      }
    }
  }

  let saveStatus = $state('');
  function flashStatus(message) {
    saveStatus = message;
    setTimeout(() => (saveStatus = ''), 2000);
  }

  async function savePortSettings() {
    try {
      const filePath = await getSaveFilePath();
      if (!filePath) return;
      await invoke('save_settings', { filePath, config: { ...$SerialPortConfig } });
      flashStatus('Config saved');
    } catch (err) {
      console.error(err);
      flashStatus('Save failed');
    }
  }

  async function loadPortSettings() {
    // NOTE: real load_settings() is still an empty stub in the source
    // project — no backend command exists to read a config file back yet.
    // Leaving this as a clearly-marked no-op rather than faking success.
    const filePath = await openFilePath();
    console.warn('Load not yet implemented on the backend for path:', filePath);
    flashStatus('Load not available yet');
  }

  // --- Frame Config (ported from FrameConfig.svelte) ------------------------
  const CHECKSUM_ALGOS = [
    { name: 'CRC-8', value: 'crc8' },
    { name: 'CRC-16', value: 'crc16' },
    { name: 'Sum-8', value: 'sum8' },
  ];

  let blocks = $state([]);
  let nextId = $state(1);

  function addFixed() {
    blocks = [...blocks, { id: nextId++, type: 'fixed', label: 'Fixed', size: 1, bytes: '', includeInLength: true, includeInChecksum: true }];
  }

  function addDynamic() {
    if (blocks.some((b) => b.type === 'dynamic' && b.flexible)) {
      alert('Only one flexible dynamic block allowed.');
      return;
    }
    blocks = [...blocks, { id: nextId++, type: 'dynamic', label: 'Dynamic', size: 1, flexible: false, includeInLength: true, includeInChecksum: true }];
  }

  function addLengthBlock() {
    if (blocks.some((b) => b.type === 'length')) return;
    blocks = [...blocks, { id: nextId++, type: 'length', label: 'Length', size: 2, includeInChecksum: true }];
  }

  function addChecksumBlock() {
    if (blocks.some((b) => b.type === 'checksum')) return;
    blocks = [...blocks, { id: nextId++, type: 'checksum', label: 'Checksum', size: 2, algorithm: 'crc16', includeInLength: false }];
  }

  function removeBlock(id) {
    blocks = blocks.filter((b) => b.id !== id);
  }

  let baseLength = $derived(computeBaseLength());
  let totalLength = $derived(computeFinalLength());
  let frameBytes = $derived(buildFrameBytes());

  function computeBaseLength() {
    return blocks.filter((b) => b.type !== 'length' && b.type !== 'checksum').reduce((sum, b) => sum + (b.size || 0), 0);
  }

  function computeFinalLength() {
    let len = baseLength;
    const lengthBlock = blocks.find((b) => b.type === 'length');
    const checksumBlock = blocks.find((b) => b.type === 'checksum');
    if (lengthBlock) len += lengthBlock.size;
    if (checksumBlock) len += checksumBlock.size;
    return len;
  }

  function numberToBytes(num, size) {
    let arr = [];
    for (let i = size - 1; i >= 0; i--) {
      arr[i] = num & 0xff;
      num >>= 8;
    }
    return arr;
  }

  function buildFrameBytes() {
    let bytes = [];
    blocks.forEach((b) => {
      if (b.type === 'length') {
        bytes.push(...numberToBytes(totalLength, b.size));
      } else if (b.type === 'checksum') {
        bytes.push(...Array(b.size).fill(0)); // real checksum calc not implemented upstream yet
      } else {
        bytes.push(...Array(b.size).fill(0xaa));
      }
    });
    $PacketConfig = [...bytes];
    return bytes;
  }

  function computeFixedInput(block) {
    let newSize = block.bytes.replace(/\s/g, '').length;
    block.size = Math.ceil(newSize / 2.0);
    blocks = [...blocks];
  }

  function checkPress(e) {
    let key = e.key.toUpperCase();
    if (!((key >= 'A' && key <= 'F') || key === ' ' || (key >= '0' && key <= '9'))) {
      e.preventDefault();
    }
  }

  const blockColor = {
    fixed: 'bg-info',
    dynamic: 'bg-success',
    length: 'bg-warning',
    checksum: 'bg-error',
  };

  async function saveFrameSettings() {
    try {
      const filePath = await getSaveFilePath();
      if (!filePath) return;
      await invoke('save_settings', { filePath, config: { ...$PacketConfig } });
      flashStatus('Frame config saved');
    } catch (err) {
      console.error(err);
      flashStatus('Save failed');
    }
  }
</script>

<div class="p-6 font-sans">
  <!-- Sub-tabs -->
  <div class="tabs tabs-bordered mb-6">
    <button class="tab {activeTab === 'port' ? 'tab-active text-white' : 'text-slate-500'}" onclick={() => (activeTab = 'port')}>
      Port Setup
    </button>
    <button class="tab {activeTab === 'frame' ? 'tab-active text-white' : 'text-slate-500'}" onclick={() => (activeTab = 'frame')}>
      Frame Builder
    </button>
  </div>

  {#if activeTab === 'port'}
    <div class="card bg-base-200 border border-base-300 p-6 max-w-3xl">
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-lg font-bold text-white">Serial Configuration</h2>
        <div class="badge {$IsConnected ? 'badge-success' : 'badge-error'} gap-2">
          <span class="w-2 h-2 rounded-full bg-current"></span>
          {$IsConnected ? 'CONNECTED' : 'DISCONNECTED'}
        </div>
      </div>

      {#if connectError}
        <div class="alert alert-error text-sm mb-4">⚠ {connectError}</div>
      {/if}

      <div class="grid grid-cols-2 gap-6">
        <div>
          <label class="label text-xs text-slate-500" for="comPort">COM PORT</label>
          <div class="join w-full">
            <select id="comPort" class="select select-bordered select-sm join-item flex-1 font-mono text-slate-200" bind:value={$SerialPortConfig.port}>
              {#each allPorts as port}
                <option value={port}>{port}</option>
              {/each}
            </select>
            <button class="btn btn-sm join-item" onclick={requestPorts} aria-label="Refresh ports">⟳</button>
          </div>
        </div>

        <div>
          <label class="label text-xs text-slate-500" for="baudRate">BAUD RATE</label>
          <select id="baudRate" class="select select-bordered select-sm w-full font-mono text-slate-200" bind:value={$SerialPortConfig.baud_rate}>
            {#each baudRates as rate}
              <option value={rate}>{rate}</option>
            {/each}
          </select>
        </div>

        <div>
          <span class="label text-xs text-slate-500">DATA BITS</span>
          <div class="join w-full">
            {#each [5, 6, 7, 8] as bits}
              <button
                class="btn btn-sm join-item flex-1 {$SerialPortConfig.data_bits === bits ? 'btn-primary' : 'text-slate-300'}"
                onclick={() => ($SerialPortConfig.data_bits = bits)}
              >
                {bits}
              </button>
            {/each}
          </div>
        </div>

        <div>
          <label class="label text-xs text-slate-500" for="stopBits">STOP BITS</label>
          <select id="stopBits" class="select select-bordered select-sm w-full font-mono text-slate-200" bind:value={$SerialPortConfig.stop_bits}>
            <option value={1}>1</option>
            <option value={2}>2</option>
          </select>
        </div>

        <div>
          <label class="label text-xs text-slate-500" for="parity">PARITY</label>
          <select id="parity" class="select select-bordered select-sm w-full font-mono text-slate-200" bind:value={$SerialPortConfig.parity}>
            <option value="None">None</option>
            <option value="Even">Even</option>
            <option value="Odd">Odd</option>
          </select>
        </div>

        <div>
          <label class="label text-xs text-slate-500" for="flowControl">
            FLOW CONTROL <span class="text-slate-600">(only None supported currently)</span>
          </label>
          <select id="flowControl" class="select select-bordered select-sm w-full font-mono text-slate-200" bind:value={$SerialPortConfig.flow_control}>
            <option value="None">None</option>
          </select>
        </div>
      </div>

      <div class="flex items-center gap-4 mt-8 pt-6 border-t border-base-300">
        <button class="btn btn-outline btn-sm text-slate-300" onclick={loadPortSettings}>Load Config</button>
        <button class="btn btn-outline btn-sm text-slate-300" onclick={savePortSettings}>Save Config</button>
        {#if saveStatus}
          <span class="text-xs text-green-400">{saveStatus}</span>
        {/if}
        <button class="btn {$IsConnected ? 'btn-error' : 'btn-primary'} btn-sm ml-auto" onclick={toggleConnection}>
          {$IsConnected ? 'Disconnect' : 'Connect'}
        </button>
      </div>
    </div>

  {:else}
    <div class="card bg-base-200 border border-base-300 p-6 max-w-3xl">
      {#if blocks.length > 0}
        <div class="flex h-8 rounded-md overflow-hidden mb-2">
          {#each blocks as block (block.id)}
            <div
              class="flex items-center justify-center text-white text-xs font-bold {blockColor[block.type]}"
              style="width: {(block.size / totalLength) * 100}%"
            >
              {block.label}
            </div>
          {/each}
        </div>
      {/if}
      <p class="text-center text-slate-400 text-sm mb-6">Total Length: {totalLength} bytes</p>

      <div class="flex justify-center gap-2 mb-6">
        <button class="btn btn-sm btn-info text-white" onclick={addFixed}>+ Fixed</button>
        <button class="btn btn-sm btn-success text-white" onclick={addDynamic}>+ Dynamic</button>
        <button class="btn btn-sm btn-warning text-white" onclick={addLengthBlock}>+ Length</button>
        <button class="btn btn-sm btn-error text-white" onclick={addChecksumBlock}>+ Checksum</button>
      </div>

      {#if blocks.length === 0}
        <div class="border-2 border-dashed border-base-300 rounded-lg h-40 flex flex-col items-center justify-center text-slate-500 mb-6">
          <span class="text-3xl mb-2">🧩</span>
          <p class="text-sm">Add a block above to start building your frame</p>
        </div>
      {:else}
        <div class="space-y-3 mb-6">
          {#each blocks as block (block.id)}
            <div class="flex items-center gap-3 bg-base-300/50 rounded-md p-3">
              <span class="w-2 h-2 rounded-full {blockColor[block.type]}"></span>
              <strong class="text-slate-200 text-sm w-24">{block.label}</strong>

              {#if block.type === 'fixed'}
                <input
                  class="input input-bordered input-sm flex-1 font-mono text-slate-200"
                  type="text"
                  placeholder="AA BB ..."
                  bind:value={block.bytes}
                  onkeypress={checkPress}
                  oninput={() => computeFixedInput(block)}
                />
              {:else if block.type === 'dynamic'}
                <input class="input input-bordered input-sm flex-1 font-mono text-slate-200" type="number" placeholder="Size" bind:value={block.size} disabled={block.flexible} />
                <label class="flex items-center gap-2 text-xs text-slate-400">
                  <input type="checkbox" class="checkbox checkbox-sm checkbox-primary" bind:checked={block.flexible} />
                  Flexible
                </label>
              {:else if block.type === 'length'}
                <span class="flex-1 text-xs text-slate-500 font-mono">Auto-calculated ({block.size}B)</span>
              {:else if block.type === 'checksum'}
                <select class="select select-bordered select-sm flex-1 font-mono text-slate-200" bind:value={block.algorithm}>
                  {#each CHECKSUM_ALGOS as algo}
                    <option value={algo.value}>{algo.name}</option>
                  {/each}
                </select>
              {/if}

              <button class="btn btn-xs btn-ghost text-red-400" onclick={() => removeBlock(block.id)} aria-label="Remove block">🗑</button>
            </div>
          {/each}
        </div>
      {/if}

      <div class="flex justify-center gap-4 pt-4 border-t border-base-300">
        <button class="btn btn-outline btn-sm text-slate-300" onclick={saveFrameSettings}>Save</button>
        <button class="btn btn-outline btn-sm text-slate-300" onclick={loadPortSettings}>Load</button>
      </div>
    </div>
  {/if}
</div>