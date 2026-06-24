<script>
    import InfiniteVirtualList from "../../routes/communication/InfiniteVirtualList.svelte";
    import {SerialPortConfig} from "$lib/store.js";
    import Accordion from "$lib/components/Accordion.svelte";
    import MacroComponent from "../../routes/communication/MacroComponent.svelte";
    import Button from "$lib/components/Button.svelte";

    let isConnected = $state(false);
    let isLogging = $state(false);

    async function connect() {
        if (!$SerialPortConfig.port) return;
        isConnected = true;
    }

    async function disconnect() {
        if (!$SerialPortConfig.port) return;
        isConnected = false;
    }

    async function startLog() {
        if (!$SerialPortConfig.port) return;
        isLogging = true;
    }

    async function stopLog() {
        if (!$SerialPortConfig.port) return;
        isLogging = false;
    }

</script>

<div style="width: 100%; height: 100%">
    <h2>Live Communication Log</h2>
    <div class="log-list-container ">
        <div class="container log-list">
            <InfiniteVirtualList/>
        </div>
        <div class="container controls">
            <div class="control-group">
                {#if !isConnected}
                    <Button
                            class="btn-brand"
                            disabled={!$SerialPortConfig.port}
                            onclick={connect}
                    >
                        Connect
                    </Button>
                {:else}
                    <Button
                            class="btn-alert"
                            onclick={disconnect}
                    >
                        Disconnect
                    </Button>
                {/if}
                {#if !isLogging}
                    <button
                            class="primary"
                            disabled={!$SerialPortConfig.port}
                            onclick={startLog}
                    >
                        Start Log
                    </button>
                {:else}
                    <button
                            class="danger"
                            onclick={stopLog}
                    >
                        Stop Log
                    </button>
                {/if}
            </div>
            <Accordion>
                <div class="control-group">
                    <button>Demo</button>
                    <MacroComponent/>
                </div>
            </Accordion>


        </div>

    </div>


</div>
<style>
    .log-list {
        /*width: 100%;*/
        flex-grow: 1;
    }

    .log-list-container {
        display: flex;
        flex-direction: row;
        list-style: none;
        height: 100%;
        border: 1px solid var(--border);
    }

    .actions {
        margin-top: 1.5rem;
        display: flex;
        justify-content: flex-end;
    }

    .controls {
        display: flex;
        flex-direction: column;
        align-items: start;
        gap: 1rem;
        padding: 1rem;
        width: 25em;
    }

    .control-group {
        display: flex;
        flex-direction: row;
        gap: 1rem;
        width: 100%;
    }

    .control-group button {
        width: 100%;
    }
</style>