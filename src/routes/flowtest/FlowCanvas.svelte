<script>
  import { SvelteFlow, Background, Controls, MiniMap, useSvelteFlow } from '@xyflow/svelte';
  import '@xyflow/svelte/dist/style.css';
  import { visualScript } from '$lib/visualScript.svelte.js';

  let { nodeTypes, makeNodeId, paletteItems } = $props();

  const { screenToFlowPosition } = useSvelteFlow();

  function onDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }

  function onDrop(event) {
    event.preventDefault();
    const type = event.dataTransfer.getData('application/svelteflow-type');
    if (!type) return;

    const item = paletteItems.find((p) => p.type === type);
    if (!item) return;

    const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });

    visualScript.nodes.push({
      id: makeNodeId(),
      type,
      data: item.defaultData(),
      position,
    });
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  role="application"
  aria-label="Visual script canvas"
  style="width: 100%; height: 100%;"
  ondragover={onDragOver}
  ondrop={onDrop}
>
  <SvelteFlow bind:nodes={visualScript.nodes} bind:edges={visualScript.edges} {nodeTypes} fitView deleteKey={['Backspace', 'Delete']}>
    <Background />
    <Controls />
    <MiniMap />
  </SvelteFlow>
</div>