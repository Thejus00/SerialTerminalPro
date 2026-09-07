<script>
  import { Handle, Position } from '@xyflow/svelte';
</script>

<div class="rounded-lg border border-info/50 bg-base-200 shadow-lg min-w-[170px] font-sans">
  <div class="px-3 py-2 border-b border-base-300 bg-info/10 rounded-t-lg">
    <span class="text-xs font-mono text-blue-400 font-bold">🔌 ON CONNECT</span>
  </div>
  <div class="p-3">
    <p class="text-[10px] text-slate-500">Fires once when a port connection succeeds.</p>
  </div>
  <Handle type="source" position={Position.Right} class="!bg-info" />
</div>
