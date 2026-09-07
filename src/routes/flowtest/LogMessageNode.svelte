<script>
  import { Handle, Position } from '@xyflow/svelte';

  let { data } = $props();

  $effect(() => {
    if (data.message === undefined) data.message = 'Checkpoint reached';
  });
</script>

<div class="rounded-lg border border-secondary/50 bg-base-200 shadow-lg min-w-[180px] font-sans">
  <Handle type="target" position={Position.Left} class="!bg-purple-400" />

  <div class="px-3 py-2 border-b border-base-300 bg-purple-400/10 rounded-t-lg">
    <span class="text-xs font-mono text-purple-300 font-bold">📝 LOG MESSAGE</span>
  </div>

  <div class="p-3">
    <label class="text-[10px] text-slate-500 font-mono block mb-1">MESSAGE</label>
    <input
      class="input input-bordered input-xs w-full font-mono text-slate-200 nodrag"
      placeholder="Checkpoint reached"
      bind:value={data.message}
    />
    <p class="text-[9px] text-slate-600 mt-1">
      Use {'{hex}'} to insert the triggering RX data.
    </p>
  </div>

  <Handle type="source" position={Position.Right} class="!bg-purple-400" />
</div>
