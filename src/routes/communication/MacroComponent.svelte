<script>
    import {slide} from 'svelte/transition';
    import {IsConnected, RunningMacroIds} from "$lib/store.js";

    // State
    let macros = $state([]);
    let dragOver = $state(false);
    let activeIntervals = new Map(); // Store IDs for repetitive macros

    function handleFileUpload(event) {
        const file = event.target?.files?.[0] || event.dataTransfer?.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                macros = JSON.parse(e.target.result);
                // console.log(macros)
            } catch (err) {
                console.error("Invalid JSON");
            }
        };
        reader.readAsText(file);
    }

    function isRunning(name) {
        return $RunningMacroIds.has(name)
    }
</script>

<div class="space-y-4">
    <header class="flex justify-between items-center">
        <p class="text-xs font-bold uppercase tracking-widest opacity-60">Sequence Macros</p>
        <span class="badge {macros.length ? 'variant-filled-success' : 'variant-soft-surface'}">
            {macros.length} Loaded
        </span>
    </header>

    <div
            class="card variant-soft p-8 border-2 border-dashed flex flex-col items-center justify-center transition-all"
            class:border-primary-500={dragOver}
            ondragleave={() => dragOver = false}
            ondragover={() => dragOver = true}
            ondrop={(e) => { dragOver = false; handleFileUpload(e); }}
    >
        <i class="ph ph-file-js text-4xl mb-2"></i>
        <p class="text-sm opacity-60 mb-4 text-center">Drop Macro JSON or click to browse</p>
        <label class="btn variant-filled-primary cursor-pointer">
            <span>Upload JSON</span>
            <input accept=".json" hidden onchange={handleFileUpload} type="file"/>
        </label>
    </div>

    <!-- <FileUpload>
        <FileUpload.Label>Upload your files</FileUpload.Label>
        <FileUpload.Dropzone>
            <i class="ph ph-file"></i>
            <span>Select file or drag here.</span>
            <FileUpload.Trigger>Browse Files</FileUpload.Trigger>
            <FileUpload.HiddenInput />
        </FileUpload.Dropzone>
        <FileUpload.ItemGroup>
            <FileUpload.Context>
                {#snippet children(fileUpload)}
                    {#each fileUpload().acceptedFiles as file (file.name)}
                        <FileUpload.Item {file}>
                            <FileUpload.ItemName>{file.name}</FileUpload.ItemName>
                            <FileUpload.ItemSizeText>{file.size} bytes</FileUpload.ItemSizeText>
                            <FileUpload.ItemDeleteTrigger />
                        </FileUpload.Item>
                    {/each}
                {/snippet}
            </FileUpload.Context>
        </FileUpload.ItemGroup>
        <FileUpload.ClearTrigger>Clear Files</FileUpload.ClearTrigger>
    </FileUpload> -->

    {#if macros.length > 0}
        <div class="grid grid-cols-1 gap-4" transition:slide>
            {#each macros as macro}
                <div class="card p-4 variant-filled-surface border border-surface-500/30">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <p class="font-bold">{macro.Name}</p>
                            <div class="flex gap-2 mt-1">
                                <span class="badge variant-soft-secondary text-xs">
                                    {macro.Packets.length} Packets
                                </span>
                                {#if macro.IsRepetitive}
                                    <span class="badge variant-soft-warning text-xs">
                                        Loop: {macro.IntervalMs}ms
                                    </span>
                                {/if}
                            </div>
                        </div>

                        <button
                                class="btn-icon variant-filled-{isRunning(macro.Name) ? 'error' : 'primary'}"
                                disabled={!$IsConnected && !isRunning(macro.Name)}
                                onclick={() => executeCommands(macro)}
                        >
                            {#if isRunning(macro.Name)}
                                <i class="ph ph-stop"></i>
                            {:else}
                                <i class="ph ph-play"></i>
                            {/if}
                        </button>
                    </div>
                </div>
            {/each}
        </div>
    {/if}
</div>