// The interpreter: takes a Svelte Flow graph (nodes + edges) and actually
// RUNS it, calling real functions for each node type it encounters.
//
// This is intentionally kept separate from any UI component — it's pure
// logic, so it can be tested/reused regardless of how the canvas looks.

// Reserved value returned by nodes (currently only Loop) that fully manage
// their own downstream execution — signals the main loop to stop rather
// than looking for an edge matching this "handle" name.
const HANDLED = Symbol('handled');

function outgoingEdges(edges, nodeId, handleId = undefined) {
  return edges.filter((e) => {
    if (e.source !== nodeId) return false;
    if (handleId !== undefined && e.sourceHandle !== handleId) return false;
    return true;
  });
}

function findNode(nodes, id) {
  return nodes.find((n) => n.id === id);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runNode(node, context, api, nodes, edges) {
  switch (node.type) {
    case 'onDataReceived':
    case 'onConnect':
    case 'onDisconnect':
      // Trigger nodes don't "do" anything when visited — they're just
      // the starting point. Nothing to execute here.
      return undefined;

    case 'ifCondition': {
      const hex = context.hex ?? '';
      const { matchType, pattern } = node.data;
      let matched = false;
      if (matchType === 'exact') {
        matched = hex.trim().toUpperCase() === (pattern ?? '').trim().toUpperCase();
      } else {
        try {
          matched = new RegExp(pattern, 'i').test(hex);
        } catch {
          matched = false;
        }
      }
      api.log(`If: "${pattern}" (${matchType}) against "${hex}" → ${matched}`);
      return matched ? 'true' : 'false';
    }

    case 'sendBytes': {
      const hexPayload = node.data.hexPayload ?? '';
      api.log(`Send Bytes: ${hexPayload}`);
      await api.send(hexPayload);
      return undefined;
    }

    case 'delay': {
      const ms = Number(node.data.delayMs) || 0;
      api.log(`Delay: waiting ${ms}ms...`);
      await sleep(ms);
      return undefined;
    }

    case 'logMessage': {
      const template = node.data.message ?? '';
      const message = template.replace(/\{hex\}/g, context.hex ?? '');
      api.log(`Log: ${message}`);
      return undefined;
    }

    case 'loop': {
      const iterations = Math.max(1, Number(node.data.iterations) || 1);
      const intervalMs = Number(node.data.intervalMs) || 0;
      const bodyEdges = outgoingEdges(edges, node.id);

      for (let i = 0; i < iterations; i++) {
        api.log(`Loop: iteration ${i + 1}/${iterations}`);
        for (const edge of bodyEdges) {
          await runGraphFrom(nodes, edges, edge.target, context, api);
        }
        if (i < iterations - 1 && intervalMs > 0) {
          await sleep(intervalMs);
        }
      }
      // Loop already ran its entire downstream body itself — tell the
      // caller not to try following an edge from here too.
      return HANDLED;
    }

    default:
      api.log(`Unknown node type: ${node.type}`, 'error');
      return undefined;
  }
}

/**
 * Walks the graph starting from `startNodeId`, following edges (and
 * respecting branch handles like true/false) until there's nothing left
 * to visit.
 */
export async function runGraphFrom(nodes, edges, startNodeId, context, api) {
  let currentId = startNodeId;

  const MAX_STEPS = 200;
  let steps = 0;

  while (currentId && steps < MAX_STEPS) {
    steps++;
    const node = findNode(nodes, currentId);
    if (!node) break;

    const nextHandle = await runNode(node, context, api, nodes, edges);

    if (nextHandle === HANDLED) break;

    const edgesOut = outgoingEdges(edges, currentId, nextHandle);
    if (edgesOut.length === 0) break;

    currentId = edgesOut[0].target;
  }

  if (steps >= MAX_STEPS) {
    api.log('Execution stopped: possible cycle detected (step limit reached).', 'error');
  }
}

/**
 * Finds all trigger nodes of a given type in the graph — used to know
 * which node(s) to start running from when a real event happens.
 */
export function findTriggerNodes(nodes, triggerType) {
  return nodes.filter((n) => n.type === triggerType);
}
