// Shared Autoresponder state. Same reasoning as visualScript.svelte.js —
// everything lives inside ONE exported object so the rules/history/engine
// toggle survive navigating between screens, and so bind: works correctly
// (binding directly to an imported `let` is illegal in JS).

export const autoresponderState = $state({
  rules: [
    { id: 1, pattern: '55 AA 01', matchType: 'exact', response: '41 43 4B 0A', enabled: true },
    { id: 2, pattern: '3F 50 49 4E 47', matchType: 'exact', response: '21 50 4F 4E 47', enabled: true },
  ],
  matchHistory: [],
  engineEnabled: true,
  seenCount: 0, // internal: how many log entries we've already processed
});

export function addRule(rule) {
  const nextId = autoresponderState.rules.length
    ? Math.max(...autoresponderState.rules.map((r) => r.id)) + 1
    : 1;
  autoresponderState.rules.push({ id: nextId, ...rule });
}

export function updateRule(id, changes) {
  const rule = autoresponderState.rules.find((r) => r.id === id);
  if (rule) Object.assign(rule, changes);
}

export function deleteRule(id) {
  autoresponderState.rules = autoresponderState.rules.filter((r) => r.id !== id);
}

export function toggleRule(id) {
  const rule = autoresponderState.rules.find((r) => r.id === id);
  if (rule) rule.enabled = !rule.enabled;
}

export function pushMatchHistory(entry) {
  autoresponderState.matchHistory.unshift(entry);
  if (autoresponderState.matchHistory.length > 50) {
    autoresponderState.matchHistory.length = 50;
  }
}

export function clearMatchHistory() {
  autoresponderState.matchHistory.length = 0;
}
