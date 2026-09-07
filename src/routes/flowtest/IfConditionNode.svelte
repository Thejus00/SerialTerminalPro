<script>
  import { Handle, Position } from '@xyflow/svelte';

  let { id, data } = $props();

  // Defaults so the node works even before the user configures it.
  $effect(() => {
    if (data.matchType === undefined) data.matchType = 'exact';
    if (data.pattern === undefined) data.pattern = '';
  });
</script>

<div class="rounded-lg border border-warning/50 bg-base-200 shadow-lg min-w-50 font-sans relative">
  <Handle type="target" position={Position.Left} class="bg-warning" />

  <div class="px-3 py-2 border-b border-base-300 bg-warning/10 rounded-t-lg">
    <span class="text-xs font-mono text-amber-400 font-bold">◆ IF / CONDITION</span>
  </div>

  <div class="p-3 space-y-2">
    <div class="join w-full">
      <button
        type="button"
        class="btn btn-xs join-item flex-1 nodrag {data.matchType === 'exact' ? 'btn-primary' : ''}"
        onclick={() => (data.matchType = 'exact')}
      >
        EXACT
      </button>
      <button
        type="button"
        class="btn btn-xs join-item flex-1 nodrag {data.matchType === 'regex' ? 'btn-warning text-white' : ''}"
        onclick={() => (data.matchType = 'regex')}
      >
        REGEX
      </button>
    </div>
    <input
      class="input input-bordered input-xs w-full font-mono text-slate-200 nodrag"
      placeholder="e.g. 55 AA 01"
      bind:value={data.pattern}
    />
  </div>

  <!-- Two outputs: TRUE (top-right) and FALSE (bottom-right). Each Handle
       needs a unique `id` so the interpreter can tell them apart later —
       an edge's `sourceHandle` field will record which one it came from. -->
  <div class="flex justify-between px-3 pb-2 text-[9px] font-mono">
    <span class="text-green-400">TRUE</span>
    <span class="text-red-400">FALSE</span>
  </div>
  <Handle type="source" position={Position.Right} id="true" style="top: 65%" class="bg-green-400!" />
  <Handle type="source" position={Position.Right} id="false" style="top: 85%" class="bg-red-400!" />
</div>
