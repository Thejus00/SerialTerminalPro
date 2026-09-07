// Shared visual-scripting state. Everything lives inside ONE exported
// reactive object (`visualScript`) rather than separate exported `let`
// bindings — binding directly to an imported `let` is illegal in
// JavaScript (imports are read-only from the importer's side), which is
// exactly the "cannot bind to import" / constant_binding error. Binding to
// a PROPERTY of an imported object (e.g. `visualScript.nodes`) is fine,
// since that's a normal property assignment, not a reassignment of the
// import itself.

export const visualScript = $state({
  nodes: [
    { id: '1', type: 'onDataReceived', data: {}, position: { x: 0, y: 160 } },
    { id: '2', type: 'ifCondition', data: { matchType: 'exact', pattern: '55 AA 01' }, position: { x: 260, y: 140 } },
    { id: '3', type: 'logMessage', data: { message: 'Matched! RX was {hex}' }, position: { x: 580, y: 40 } },
    { id: '4', type: 'delay', data: { delayMs: 300 }, position: { x: 820, y: 40 } },
    { id: '5', type: 'sendBytes', data: { hexPayload: '41 43 4B' }, position: { x: 1010, y: 40 } },

    { id: '6', type: 'onConnect', data: {}, position: { x: 0, y: 420 } },
    { id: '7', type: 'loop', data: { iterations: 3, intervalMs: 500 }, position: { x: 260, y: 420 } },
    { id: '8', type: 'logMessage', data: { message: 'Startup ping' }, position: { x: 540, y: 420 } },

    { id: '9', type: 'onDisconnect', data: {}, position: { x: 0, y: 620 } },
    { id: '10', type: 'logMessage', data: { message: 'Connection lost — cleaning up.' }, position: { x: 260, y: 620 } },
  ],
  edges: [
    { id: 'e1-2', source: '1', target: '2' },
    { id: 'e2-3-true', source: '2', sourceHandle: 'true', target: '3' },
    { id: 'e3-4', source: '3', target: '4' },
    { id: 'e4-5', source: '4', target: '5' },
    { id: 'e6-7', source: '6', target: '7' },
    { id: 'e7-8', source: '7', target: '8' },
    { id: 'e9-10', source: '9', target: '10' },
  ],
  engineEnabled: true,
  runLog: [],
});

export function log(msg, level = 'info') {
  visualScript.runLog.push({ time: new Date().toTimeString().split(' ')[0], msg, level });
  if (visualScript.runLog.length > 200) visualScript.runLog.shift();
}

export function clearLog() {
  visualScript.runLog.length = 0;
}
