<script>
  import { Handle, Position } from '@xyflow/svelte';

  let { data } = $props();

  $effect(() => {
    if (data.iterations === undefined) data.iterations = 3;
    if (data.intervalMs === undefined) data.intervalMs = 1000;
  });
</script>

<div class="rounded-lg border border-accent/50 bg-base-200 shadow-lg min-w-[180px] font-sans">
  <Handle type="target" position={Position.Left} class="!bg-pink-400" />

  <div class="px-3 py-2 border-b border-base-300 bg-pink-400/10 rounded-t-lg">
    <span class="text-xs font-mono text-pink-300 font-bold">🔁 LOOP</span>
  </div>

  <div class="p-3 space-y-2">
    <div>
      <label class="text-[10px] text-slate-500 font-mono block mb-1">ITERATIONS</label>
      <input class="input input-bordered input-xs w-full font-mono text-slate-200 nodrag" type="number" min="1" bind:value={data.iterations} />
    </div>
    <div>
      <label class="text-[10px] text-slate-500 font-mono block mb-1">INTERVAL (MS)</label>
      <input class="input input-bordered input-xs w-full font-mono text-slate-200 nodrag" type="number" min="0" bind:value={data.intervalMs} />
    </div>
    <p class="text-[9px] text-slate-600">Repeats everything connected below this node.</p>
  </div>

  <!-- Everything connected here is the "loop body" — it runs `iterations`
       times before the graph run ends. There's no further output after
       Loop, matching how repeating macros work elsewhere in the app. -->
  <Handle type="source" position={Position.Right} class="!bg-pink-400" />
</div>
