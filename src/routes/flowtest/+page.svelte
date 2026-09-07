<script>
  import { SvelteFlowProvider } from '@xyflow/svelte';
  import SendBytesNode from './SendBytesNode.svelte';
  import OnDataReceivedNode from './OnDataReceivedNode.svelte';
  import IfConditionNode from './IfConditionNode.svelte';
  import DelayNode from './DelayNode.svelte';
  import LogMessageNode from './LogMessageNode.svelte';
  import OnConnectNode from './OnConnectNode.svelte';
  import OnDisconnectNode from './OnDisconnectNode.svelte';
  import LoopNode from './LoopNode.svelte';
  import FlowCanvas from './FlowCanvas.svelte';
  import { runGraphFrom, findTriggerNodes } from './interpreter.js';
  import { sendRaw } from '$lib/helper.js';
  import { IsConnected } from '$lib/store.js';
  import { visualScript, log, clearLog } from '$lib/visualScript.svelte.js';

  const nodeTypes = {
    sendBytes: SendBytesNode,
    onDataReceived: OnDataReceivedNode,
    ifCondition: IfConditionNode,
    delay: DelayNode,
    logMessage: LogMessageNode,
    onConnect: OnConnectNode,
    onDisconnect: OnDisconnectNode,
    loop: LoopNode,
  };

  const paletteItems = [
    { type: 'onDataReceived', label: '⚡ On Data Received', accent: 'border-success/50 text-green-400', defaultData: () => ({}) },
    { type: 'onConnect', label: '🔌 On Connect', accent: 'border-info/50 text-blue-400', defaultData: () => ({}) },
    { type: 'onDisconnect', label: '🔌 On Disconnect', accent: 'border-error/50 text-red-400', defaultData: () => ({}) },
    { type: 'ifCondition', label: '◆ If / Condition', accent: 'border-warning/50 text-amber-400', defaultData: () => ({ matchType: 'exact', pattern: '' }) },
    { type: 'sendBytes', label: '▶ Send Bytes', accent: 'border-primary/50 text-primary', defaultData: () => ({ hexPayload: '' }) },
    { type: 'delay', label: '⏱ Delay', accent: 'border-slate-400/50 text-slate-300', defaultData: () => ({ delayMs: 500 }) },
    { type: 'logMessage', label: '📝 Log Message', accent: 'border-purple-400/50 text-purple-300', defaultData: () => ({ message: '' }) },
    { type: 'loop', label: '🔁 Loop', accent: 'border-pink-400/50 text-pink-300', defaultData: () => ({ iterations: 3, intervalMs: 1000 }) },
  ];

  function onDragStart(event, item) {
    event.dataTransfer.setData('application/svelteflow-type', item.type);
    event.dataTransfer.effectAllowed = 'move';
  }

  function makeNodeId() {
    return `n_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  }

  const api = {
    log,
    send: async (hex) => {
      if (!$IsConnected) {
        log(`(skipped real send — not connected) would send: ${hex}`, 'warn');
        return;
      }
      await sendRaw(hex);
    },
  };

  let testInputHex = $state('55 AA 01');

  async function testRunRx() {
    log(`Simulated RX: ${testInputHex}`);
    for (const trigger of findTriggerNodes(visualScript.nodes, 'onDataReceived')) {
      await runGraphFrom(visualScript.nodes, visualScript.edges, trigger.id, { hex: testInputHex }, api);
    }
  }

  async function testRunConnect() {
    log('Simulated: On Connect event');
    for (const trigger of findTriggerNodes(visualScript.nodes, 'onConnect')) {
      await runGraphFrom(visualScript.nodes, visualScript.edges, trigger.id, {}, api);
    }
  }
</script>

<div class="flex h-full">
  <div class="w-52 bg-base-200 border-r border-base-300 p-3 flex-shrink-0 overflow-y-auto">
    <h3 class="text-xs font-mono text-slate-500 mb-3">DRAG A NODE ONTO THE CANVAS</h3>
    <div class="space-y-2">
      {#each paletteItems as item}
        <div
          role="button"
          tabindex="0"
          draggable="true"
          ondragstart={(e) => onDragStart(e, item)}
          class="cursor-grab active:cursor-grabbing rounded-md border bg-base-300/40 px-3 py-2 text-xs font-mono {item.accent} hover:bg-base-300 transition-colors select-none"
        >
          {item.label}
        </div>
      {/each}
    </div>
    <p class="text-[10px] text-slate-600 mt-4">
      Tip: click a node on the canvas, then press Backspace/Delete to remove it.
    </p>
  </div>

  <div class="flex-1 flex flex-col">
    <SvelteFlowProvider>
      <FlowCanvas {nodeTypes} {makeNodeId} {paletteItems} />
    </SvelteFlowProvider>

    <div class="p-4 bg-base-200 border-t border-base-300" style="height: 40vh; overflow-y: auto;">
      <div class="flex items-center gap-3 mb-3 flex-wrap">
        <label class="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" class="toggle toggle-primary toggle-sm" bind:checked={visualScript.engineEnabled} />
          Live Engine {visualScript.engineEnabled ? 'On' : 'Off'}
        </label>
        <span class="text-xs {$IsConnected ? 'text-green-400' : 'text-red-400'}">
          {$IsConnected ? '● connected' : '○ not connected'}
        </span>
        <button class="btn btn-xs btn-ghost ml-auto" onclick={clearLog}>Clear Log</button>
      </div>

      <div class="flex items-center gap-2 mb-2 flex-wrap">
        <span class="text-xs text-slate-500">Manual test:</span>
        <input class="input input-bordered input-sm font-mono" bind:value={testInputHex} placeholder="Simulated RX hex" />
        <button class="btn btn-sm btn-primary" onclick={testRunRx}>▶ Simulate RX</button>
        <button class="btn btn-sm btn-outline" onclick={testRunConnect}>▶ Simulate On Connect</button>
      </div>

      <div class="font-mono text-xs space-y-1">
        {#if visualScript.runLog.length === 0}
          <p class="text-slate-600">No activity yet.</p>
        {:else}
          {#each visualScript.runLog as entry, i (i)}
            <div class="{entry.level === 'error' ? 'text-red-400' : entry.level === 'warn' ? 'text-amber-400' : 'text-slate-300'}">
              [{entry.time}] {entry.msg}
            </div>
          {/each}
        {/if}
      </div>
    </div>
  </div>
</div>