<script>
    import {RecentPackets} from "$lib/store.js";
    import {slide} from 'svelte/transition';

    let {onReuse} = $props(); // Callback to fill the send input

    function clearHistory() {
        if (confirm("Clear all recent packets?")) RecentPackets.set([]);
    }
</script>

<div class="flex flex-col h-full space-y-4">
    <header class="flex justify-between items-center px-1">
        <span class="text-xs font-bold uppercase tracking-wider opacity-50">Unique History</span>
        <button class="btn btn-sm variant-soft-error" onclick={clearHistory}>
            <i class="ph ph-trash"></i>
        </button>
    </header>

    <div class="space-y-2 overflow-y-auto pr-2 custom-scrollbar" style="max-height: 400px;">
        {#each $RecentPackets as packet (packet.Data)}
            <div
                    class="card p-3 variant-soft-surface border border-surface-500/20 hover:border-primary-500/50 transition-colors group"
                    transition:slide={{ duration: 150 }}
                    style="content-visibility: auto;"
            >
                <div class="flex justify-between items-center gap-4">
                    <div class="flex-1 min-w-0">
                        <code class="text-sm font-mono truncate block text-primary-400">
                            {packet.Data}
                        </code>
                        <p class="text-[10px] opacity-40 mt-1">
                            {packet.Length} bytes • {new Date(packet.Timestamp).toLocaleTimeString()}
                        </p>
                    </div>

                    <button
                            class="btn-icon btn-icon-sm variant-filled-primary opacity-0 group-hover:opacity-100 transition-opacity"
                            onclick={() => onReuse(packet.Data)}
                            title="Load into Send Buffer"
                    >
                        <i class="ph ph-arrow-u-up-left"></i>
                    </button>
                </div>
            </div>
        {:else}
            <div class="text-center py-10 opacity-30 italic text-sm">
                No packets transmitted yet.
            </div>
        {/each}
    </div>
</div>