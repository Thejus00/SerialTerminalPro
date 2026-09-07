<script>
  import { Handle, Position } from '@xyflow/svelte';

  let { data } = $props();
</script>

<div class="rounded-lg border border-success/50 bg-base-200 shadow-lg min-w-45 font-sans">
  <div class="px-3 py-2 border-b border-base-300 bg-success/10 rounded-t-lg">
    <span class="text-xs font-mono text-green-400 font-bold">⚡ ON DATA RECEIVED</span>
  </div>
  <div class="p-3">
    <p class="text-[10px] text-slate-500">Fires whenever a new RX byte packet arrives.</p>
  </div>

  <!-- Trigger nodes are the START of a flow — only an output, no input. -->
  <Handle type="source" position={Position.Right} class="bg-success!" />
</div>
