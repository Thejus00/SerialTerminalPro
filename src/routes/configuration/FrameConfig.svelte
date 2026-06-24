<script>
    import {getSaveFilePath, openFilePath} from "$lib/scripts/plugin.js";
    import {invoke} from "@tauri-apps/api/core";
    import {PacketConfig} from "$lib/store.js";

    const CHECKSUM_ALGOS = [
        {name: "CRC-8", value: "crc8"},
        {name: "CRC-16", value: "crc16"},
        {name: "Sum-8", value: "sum8"},
    ];

    let blocks = $state([]);
    let nextId = $state(1);

    function addFixed() {
        blocks = [
            ...blocks,
            {
                id: nextId++,
                type: "fixed",
                label: "Fixed",
                size: 1,
                bytes: "",
                includeInLength: true,
                includeInChecksum: true,
            },
        ];
    }

    function addDynamic() {
        if (blocks.some((b) => b.type === "dynamic" && b.flexible)) {
            alert("Only one flexible dynamic block allowed.");
            return;
        }

        blocks = [
            ...blocks,
            {
                id: nextId++,
                type: "dynamic",
                label: "Dynamic",
                size: 1,
                flexible: false,
                includeInLength: true,
                includeInChecksum: true,
            },
        ];
    }

    function addLengthBlock() {
        if (blocks.some((b) => b.type === "length")) return;

        blocks = [
            ...blocks,
            {
                id: nextId++,
                type: "length",
                label: "Length",
                size: 2,
                includeInChecksum: true,
            },
        ];
    }

    function addChecksumBlock() {
        if (blocks.some((b) => b.type === "checksum")) return;

        blocks = [
            ...blocks,
            {
                id: nextId++,
                type: "checksum",
                label: "Checksum",
                size: 2,
                algorithm: "crc16",
                includeInLength: false,
            },
        ];
    }

    function removeBlock(id) {
        blocks = blocks.filter((b) => b.id !== id);
    }

    /* -----------------------------------------
         SAFE DERIVED CALCULATION (NO RACE)
      ------------------------------------------*/
    let baseLength = $derived(computeBaseLength());
    let frameBytes = $derived(buildFrameBytes());
    let totalLength = $derived(computeFinalLength());

    function computeBaseLength() {
        return blocks.filter((b) => b.type !== "length" && b.type !== "checksum").reduce((sum, b) => sum + (b.size || 0), 0);
    }

    function computeFinalLength() {
        let len = baseLength;

        const lengthBlock = blocks.find((b) => b.type === "length");
        const checksumBlock = blocks.find((b) => b.type === "checksum");

        if (lengthBlock) len += lengthBlock.size;
        if (checksumBlock) len += checksumBlock.size;

        return len;
    }

    function buildFrameBytes() {
        let bytes = [];

        blocks.forEach((b) => {
            if (b.type === "length") {
                bytes.push(...numberToBytes(totalLength, b.size));
            } else if (b.type === "checksum") {
                bytes.push(...Array(b.size).fill(0)); // placeholder
            } else {
                bytes.push(...Array(b.size).fill(0xaa));
            }
        });

        $PacketConfig = [...bytes];
        return bytes;
    }

    function numberToBytes(num, size) {
        let arr = [];
        for (let i = size - 1; i >= 0; i--) {
            arr[i] = num & 0xff;
            num >>= 8;
        }
        return arr;
    }

    function blockColor(type) {
        switch (type) {
            case "fixed":
                return "#3498db";
            case "dynamic":
                return "#2ecc71";
            case "length":
                return "#f1c40f";
            case "checksum":
                return "#e74c3c";
            default:
                return "#999";
        }
    }

    function computeFixedInput(block) {
        let new_size = block.bytes.replace(/\s/g, "").length;
        block.size = Math.ceil(new_size / 2.0);
        blocks = [...blocks];
    }

    function checkPress(e) {
        let key = e.key.toUpperCase();
        if (!((key >= "A" && key <= "F") || key == " " || (key >= "0" && key <= "9"))) {
            e.preventDefault();
        }
    }

    async function save_settings() {
        const filePath = await getSaveFilePath();
        let payload = {filePath: filePath, config: {...$PacketConfig}};
        // console.log(payload);
        await invoke("save_settings", payload);
    }

    async function load_settings() {
        const filePath = await openFilePath();
        // let payload = {filePath: filePath, config: {...$SerialPortConfig}};
        // console.log(payload);
        // await invoke("save_settings", payload);
    }
</script>

<form class="mx-auto w-full max-w-md space-y-4">

    <div class="bar">
        {#each blocks as block (block.id)}
            <div
                    class="segment"
                    style="
                width: {(block.size / totalLength) * 100}%;
                background:{blockColor(block.type)}
            "
            >
                {block.label}
            </div>
        {/each}
    </div>
    <h3 class="text-center w-full">Total Length: {totalLength} bytes</h3>

    <div class="flex justify-center space-x-1">
        <button class="btn btn-sm preset-filled" onclick={addFixed} type="button">
            <i class="ph ph-plus"></i>
            <span>Fixed</span>
        </button>
        <button class="btn btn-sm preset-filled" onclick={addDynamic} type="button">
            <i class="ph ph-plus"></i>
            <span>Dynamic</span>
        </button>
        <button class="btn btn-sm preset-filled" onclick={addLengthBlock} type="button">
            <i class="ph ph-plus"></i>
            <span>Length</span>
        </button>
        <button class="btn btn-sm preset-filled" onclick={addChecksumBlock} type="button">
            <i class="ph ph-plus"></i>
            <span>Checksum</span>
        </button>
    </div>

    {#each blocks as block (block.id)}

        <strong>{block.label}</strong>
        {#if block.type === "fixed"}

            <div class="input-group grid-cols-[auto_1fr_auto]">
                <div class="ig-cell preset-tonal">
                    <i class="ph ph-slideshow"></i>
                </div>
                <input class="ig-input" type="text" placeholder="AA BB ..." onkeypress={checkPress}
                       bind:value={block.bytes}
                       oninput={() => computeFixedInput(block)}/>
                <button class="ig-cell preset-tonal" onclick={() => removeBlock(block.id)} title="icon">
                    <i class="ph ph-trash"></i>
                </button>
            </div>

        {:else if block.type === "dynamic"}

            <div class="input-group grid-cols-[auto_1fr_auto_auto]">
                <div class="ig-cell preset-tonal">
                    <i class="ph ph-arrows-horizontal"></i>
                </div>
                <input class="ig-input" type="number" placeholder="Size" bind:value={block.size}
                       disabled={block.flexible}/>
                <label class="flex items-center space-x-2">
                    <input class="checkbox" type="checkbox" bind:checked={block.flexible}/>
                </label>
                <button class="ig-cell preset-tonal" onclick={() => removeBlock(block.id)} title="remove">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        {:else if block.type === "length"}
            <div class="input-group grid-cols-[auto_1fr_auto]">
                <div class="ig-cell preset-tonal">
                    <i class="ph ph-ruler"></i>
                </div>
                <input class="ig-input" type="number" disabled="true"/>
                <button class="ig-cell preset-tonal" onclick={() => removeBlock(block.id)} title="remove">
                    <i class="ph ph-trash"></i>
                </button>
            </div>

        {:else if block.type === "checksum"}
            <div class="input-group grid-cols-[auto_1fr_auto]">
                <div class="ig-cell preset-tonal">
                    <i class="ph ph-key"></i>
                </div>
                <select class="select" bind:value={block.algorithm}>
                    {#each CHECKSUM_ALGOS as algo}
                        <option value={algo.value}>{algo.name}</option>
                    {/each}
                </select>
                <button class="ig-cell preset-tonal" onclick={() => removeBlock(block.id)} title="remove">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        {/if}

    {/each}
    <fieldset class="flex gap-x-4 justify-center col-span-3">
        <button aria-label="Save Settings" class="btn preset-filled" onclick={save_settings} title="Save Settings"
                type="button">
            <i class="ph ph-floppy-disk"></i>
            <span>Save</span>
        </button>
        <button aria-label="Load Settings" class="btn preset-filled" onclick={load_settings} title="Load Settings"
                type="button">
            <i class="ph ph-folder-open"></i>
            <span>Load</span>
        </button>
    </fieldset>
</form>

<style>
    .bar {
        display: flex;
        height: 2rem;
        border-radius: 8px;
        overflow: hidden;
        margin-top: 20px;
    }

    .segment {
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        font-weight: bold;
    }

    .panel {
        border: 1px solid #ddd;
        padding: 10px;
        margin-bottom: 10px;
        border-radius: 6px;
    }
</style>
