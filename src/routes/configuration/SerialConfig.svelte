<script>
    import {getSaveFilePath, openFilePath} from "$lib/scripts/plugin.js";
    import {invoke} from "@tauri-apps/api/core";
    import {SerialPortConfig} from "$lib/store.js";
    import {onMount} from "svelte";

    let all_ports = $state([]);
    onMount(() => {
        if (!SerialPortConfig) {
            $SerialPortConfig = {
                port: null,
                baud_rate:
                    9600,
                data_bits:
                    8,
                stop_bits:
                    1,
                parity:
                    "none",
                flow_control:
                    "none",
            }
        }
        requestPorts();
    })

    const baudRates = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 256000];

    async function requestPorts() {
        try {
            all_ports = await invoke("refresh_ports", {});
        } catch (err) {
            console.error("Port selection cancelled");
        }
    }


    async function save_settings() {
        const filePath = await getSaveFilePath();
        let payload = {filePath: filePath, config: {...$SerialPortConfig}};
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

<form class="mx-auto w-full max-w-md grid grid-cols-[120px_1fr_auto] gap-3 items-center">
    <span class="label-text text-lg">Select Port</span>
    <label class="label">
        <select bind:value={$SerialPortConfig.port} class="select" id="selected-port">
            {#each all_ports as port}
                <option value="{port}">{port}</option>
            {/each}
        </select>
    </label>
    <button aria-label="Refresh" class="btn-icon preset-filled" onclick={requestPorts} title="Refresh"
            type="button">
        <i class="ph ph-arrows-clockwise"></i>
    </button>

    <span class="label-text text-lg whitespace-nowrap">Baud Rate</span>
    <label class="label">
        <select bind:value={$SerialPortConfig.baud_rate} class="select" id="selected-rate">
            {#each baudRates as rate}
                <option value={rate}>{rate}</option>
            {/each}
        </select>
    </label>
    <div></div>

    <span class="label-text text-lg whitespace-nowrap">Data Bits</span>
    <label class="label">
        <select bind:value={$SerialPortConfig.data_bits} class="select" id="selected-data-bits">
            <option value={5}>5</option>
            <option value={6}>6</option>
            <option value={7}>7</option>
            <option value={8}>8</option>
        </select>
    </label>
    <div></div>

    <span class="label-text text-lg whitespace-nowrap">Stop Bits</span>
    <label class="label">
        <select bind:value={$SerialPortConfig.stop_bits} class="select" id="selected-stop-bits">
            <option value={1}>1</option>
            <option value={2}>2</option>
        </select>
    </label>
    <div></div>

    <span class="label-text text-lg whitespace-nowrap">Parity</span>
    <label class="label">
        <select bind:value={$SerialPortConfig.parity} class="select" id="selected-parity">
            <option value="None">None</option>
            <option value="Even">Even</option>
            <option value="Odd">Odd</option>
        </select>
    </label>
    <div></div>

    <span class="label-text text-lg whitespace-nowrap">Flow Control</span>
    <label class="label">
        <select bind:value={$SerialPortConfig.flow_control} class="select" id="selected-flow-control">
            <option value="None">None</option>
        </select>
    </label>
    <div></div>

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