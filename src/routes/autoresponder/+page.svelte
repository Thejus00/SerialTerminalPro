<script>
  import { IsConnected } from '$lib/store.js';
  import {
    autoresponderState,
    addRule,
    updateRule,
    deleteRule,
    toggleRule,
    clearMatchHistory,
  } from '$lib/autoresponder.svelte.js';

  // The actual polling + matching engine now lives in +layout.svelte, so it
  // keeps running app-wide even when you're not looking at this screen.
  // This page just reads/edits the shared state and displays it.

  const activeRuleCount = $derived(autoresponderState.rules.filter((r) => r.enabled).length);

  // --- Modal / form state (local — fine to reset when navigating away) --------
  let modalOpen = $state(false);
  let editingId = $state(null);
  let formPattern = $state('');
  let formMatchType = $state('exact');
  let formResponse = $state('');
  let formEnabled = $state(true);

  function openAddModal() {
    editingId = null;
    formPattern = '';
    formMatchType = 'exact';
    formResponse = '';
    formEnabled = true;
    modalOpen = true;
  }

  function openEditModal(rule) {
    editingId = rule.id;
    formPattern = rule.pattern;
    formMatchType = rule.matchType;
    formResponse = rule.response;
    formEnabled = rule.enabled;
    modalOpen = true;
  }

  function closeModal() {
    modalOpen = false;
  }

  function saveRule() {
    if (!formPattern.trim() || !formResponse.trim()) return;
    const payload = {
      pattern: formPattern.trim(),
      matchType: formMatchType,
      response: formResponse.trim(),
      enabled: formEnabled,
    };
    if (editingId === null) {
      addRule(payload);
    } else {
      updateRule(editingId, payload);
    }
    closeModal();
  }

  function matchTypeBadgeClass(type) {
    return type === 'regex' ? 'badge-warning' : 'badge-neutral';
  }
</script>

<div class="p-6 font-sans relative min-h-full">
  <div class="flex items-start justify-between mb-6">
    <div>
      <h2 class="text-xl font-bold text-white mb-1">Autoresponder Rules</h2>
      <p class="text-slate-400 text-sm">Define patterns for automated serial port interaction.</p>
    </div>
    <div class="flex items-center gap-3">
      <label class="flex items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" class="toggle toggle-primary toggle-sm" bind:checked={autoresponderState.engineEnabled} />
        Engine {autoresponderState.engineEnabled ? 'On' : 'Off'}
      </label>
      <button class="btn btn-primary btn-sm" onclick={openAddModal}>+ Add Rule</button>
    </div>
  </div>

  {#if !$IsConnected}
    <div class="alert bg-base-200 border border-base-300 text-slate-400 text-sm mb-6">
      Not connected — rules are configured but won't run until a port is connected.
    </div>
  {/if}

  <p class="text-[10px] text-slate-600 mb-4">
    This engine now runs app-wide — it keeps matching and auto-replying even while you're on a different screen.
  </p>

  <div class="stats bg-base-200 border border-base-300 w-full mb-6">
    <div class="stat">
      <div class="stat-title font-mono text-xs text-slate-500">TOTAL RULES</div>
      <div class="stat-value text-2xl font-mono text-white">{autoresponderState.rules.length}</div>
    </div>
    <div class="stat">
      <div class="stat-title font-mono text-xs text-slate-500">ACTIVE RULES</div>
      <div class="stat-value text-2xl font-mono text-green-400">{activeRuleCount}</div>
    </div>
    <div class="stat">
      <div class="stat-title font-mono text-xs text-slate-500">ENGINE STATE</div>
      <div class="stat-value text-lg font-mono {autoresponderState.engineEnabled && $IsConnected ? 'text-green-400' : 'text-slate-500'} flex items-center gap-2">
        {autoresponderState.engineEnabled && $IsConnected ? 'RUNNING' : 'IDLE'}
        <span class="w-2 h-2 rounded-full {autoresponderState.engineEnabled && $IsConnected ? 'bg-green-400' : 'bg-slate-500'}"></span>
      </div>
    </div>
  </div>

  <div class="card bg-base-200 border border-base-300 p-4 mb-6">
    {#if autoresponderState.rules.length === 0}
      <div class="text-center py-10 text-slate-500">
        <p class="mb-2">No rules configured yet.</p>
        <button class="btn btn-primary btn-sm" onclick={openAddModal}>+ Add your first rule</button>
      </div>
    {:else}
      <table class="table table-sm font-mono">
        <thead>
          <tr class="text-xs text-slate-500">
            <th>TRIGGER PATTERN (HEX)</th>
            <th>MATCH TYPE</th>
            <th>RESPONSE (HEX)</th>
            <th>STATUS</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {#each autoresponderState.rules as rule (rule.id)}
            <tr class="hover:bg-base-300">
              <td class="text-slate-200">{rule.pattern}</td>
              <td>
                <span class="badge badge-sm {matchTypeBadgeClass(rule.matchType)}">{rule.matchType.toUpperCase()}</span>
              </td>
              <td class="text-green-400">{rule.response}</td>
              <td>
                <input type="checkbox" class="toggle toggle-primary toggle-sm" checked={rule.enabled} onchange={() => toggleRule(rule.id)} />
              </td>
              <td>
                <div class="flex gap-2">
                  <button class="btn btn-xs btn-ghost text-slate-400" aria-label="Edit rule" onclick={() => openEditModal(rule)}>✎</button>
                  <button class="btn btn-xs btn-ghost text-red-400" aria-label="Delete rule" onclick={() => deleteRule(rule.id)}>🗑</button>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>

  <div class="card bg-base-200 border border-base-300 p-4">
    <div class="flex items-center justify-between mb-3">
      <h3 class="font-mono text-sm text-slate-300 flex items-center gap-2">
        <span class="w-2 h-2 rounded-full {autoresponderState.engineEnabled && $IsConnected ? 'bg-amber-400' : 'bg-slate-600'}"></span>
        LIVE MATCH HISTORY
      </h3>
      <button class="text-xs text-slate-500 hover:text-slate-300 disabled:opacity-30" onclick={clearMatchHistory} disabled={autoresponderState.matchHistory.length === 0}>
        CLEAR HISTORY
      </button>
    </div>

    {#if autoresponderState.matchHistory.length === 0}
      <p class="text-slate-600 text-sm text-center py-6">No activity yet.</p>
    {:else}
      <div class="font-mono text-xs space-y-1 max-h-48 overflow-y-auto">
        {#each autoresponderState.matchHistory as entry, i (i)}
          <div class="text-slate-500">[{entry.time}] RX: <span class="text-slate-300">{entry.rx}</span></div>
          <div class="{entry.matched ? 'text-green-400' : 'text-slate-600'} mb-2">&gt; {entry.result}</div>
        {/each}
      </div>
    {/if}
  </div>

  <button class="btn btn-circle btn-primary fixed bottom-6 right-6 shadow-lg" aria-label="Add rule" onclick={openAddModal}>+</button>

  {#if modalOpen}
    <div class="modal modal-open">
      <div class="modal-box bg-base-200 border border-base-300">
        <h3 class="font-bold text-white text-lg mb-4">{editingId === null ? 'Add Rule' : 'Edit Rule'}</h3>
        <div class="space-y-4">
          <div>
            <label class="label text-xs text-slate-500" for="rulePattern">TRIGGER PATTERN (HEX)</label>
            <input id="rulePattern" class="input input-bordered w-full font-mono text-slate-200" placeholder="e.g. 55 AA 01" bind:value={formPattern} />
          </div>
          <div>
            <span class="label text-xs text-slate-500">MATCH TYPE</span>
            <div class="join w-full">
              <button type="button" class="btn btn-sm join-item flex-1 {formMatchType === 'exact' ? 'btn-primary' : 'text-slate-300'}" onclick={() => (formMatchType = 'exact')}>EXACT</button>
              <button type="button" class="btn btn-sm join-item flex-1 {formMatchType === 'regex' ? 'btn-warning text-white' : 'text-slate-300'}" onclick={() => (formMatchType = 'regex')}>REGEX</button>
            </div>
          </div>
          <div>
            <label class="label text-xs text-slate-500" for="ruleResponse">RESPONSE (HEX)</label>
            <input id="ruleResponse" class="input input-bordered w-full font-mono text-green-400" placeholder="e.g. 41 43 4B 0A" bind:value={formResponse} />
          </div>
          <label class="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" bind:checked={formEnabled} />
            Enabled
          </label>
        </div>
        <div class="modal-action">
          <button class="btn btn-outline text-slate-300" onclick={closeModal}>Cancel</button>
          <button class="btn btn-primary" disabled={!formPattern.trim() || !formResponse.trim()} onclick={saveRule}>
            {editingId === null ? 'Add Rule' : 'Save Changes'}
          </button>
        </div>
      </div>
      <button class="modal-backdrop" aria-label="Close modal" onclick={closeModal}></button>
    </div>
  {/if}
</div>
