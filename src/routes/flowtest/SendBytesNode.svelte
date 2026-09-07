<script>
  import { Handle, Position } from '@xyflow/svelte';

  // Svelte Flow passes `id` (this node's unique id) and `data` (whatever
  // object we put in the node's `data` field back in +page.svelte) as props.
  let { id, data } = $props();
</script>

<div class="rounded-lg border border-primary/50 bg-base-200 shadow-lg min-w-45 font-sans">
  <!-- Handle = the connector dot. `Position.Left` means "attach on the left
       edge of this box" — this is an INPUT handle (data/execution flows IN
       here from a previous node). -->
  <Handle type="target" position={Position.Left} class="bg-primary!" />

  <div class="px-3 py-2 border-b border-base-300 bg-primary/10 rounded-t-lg">
    <span class="text-xs font-mono text-primary font-bold">▶ SEND BYTES</span>
  </div>

  <div class="p-3">
    <label class="text-[10px] text-slate-500 font-mono block mb-1" for="hex-{id}">HEX PAYLOAD</label>
    <input
      id="hex-{id}"
      class="input input-bordered input-xs w-full font-mono text-slate-200 nodrag"
      placeholder="41 54 0D 0A"
      bind:value={data.hexPayload}
    />
  </div>

  <!-- OUTPUT handle, on the right — this node's execution continues to
       whatever is connected here. -->
  <Handle type="source" position={Position.Right} class="bg-primary!" />
</div>
