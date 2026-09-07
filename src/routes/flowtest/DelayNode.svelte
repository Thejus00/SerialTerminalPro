<script>
  import { Handle, Position } from '@xyflow/svelte';

  let { data } = $props();

  $effect(() => {
    if (data.delayMs === undefined) data.delayMs = 500;
  });
</script>

<div class="rounded-lg border border-slate-500/50 bg-base-200 shadow-lg min-w-[160px] font-sans">
  <Handle type="target" position={Position.Left} class="!bg-slate-400" />

  <div class="px-3 py-2 border-b border-base-300 bg-slate-500/10 rounded-t-lg">
    <span class="text-xs font-mono text-slate-300 font-bold">⏱ DELAY</span>
  </div>

  <div class="p-3">
    <label class="text-[10px] text-slate-500 font-mono block mb-1">MILLISECONDS</label>
    <input
      class="input input-bordered input-xs w-full font-mono text-slate-200 nodrag"
      type="number"
      min="0"
      bind:value={data.delayMs}
    />
  </div>

  <Handle type="source" position={Position.Right} class="!bg-slate-400" />
</div>
