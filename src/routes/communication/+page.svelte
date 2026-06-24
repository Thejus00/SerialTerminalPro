<script type="text/javascript">
    import InfiniteVirtualList from "./InfiniteVirtualList.svelte";
    import {Tabs} from "@skeletonlabs/skeleton-svelte";
    import {IsConnected, SerialPortConfig} from "$lib/store.js";
    import MacroComponent from "./MacroComponent.svelte";
    import RecentPacketsList from "./RecentPacketsList.svelte";
    import {executeCommands} from "$lib/helper";

    let isLogging = $state(false);

    async function connect() {
        if (!$SerialPortConfig.port) return;
        $IsConnected = true;
    }

    async function disconnect() {
        if (!$SerialPortConfig.port) return;
        $IsConnected = false;
    }

    function toggleConnection() {
        if ($IsConnected) {
            disconnect();
        } else {
            connect();
        }
    }

    async function startLog() {
        if (!$SerialPortConfig.port) return;
        isLogging = true;
    }

    async function stopLog() {
        if (!$SerialPortConfig.port) return;
        isLogging = false;
    }

    function toggleLogging() {
        if (isLogging) {
            stopLog();
        } else {
            startLog();
        }
    }

    let manualHex = $state("");

    function handleReuse(data) {
        manualHex = data;
    }


    let cmdString = $state("");
    let cmdIsRepeated = $state(false);
    let cmdInterval = $state(5);

    function sendCommand() {
        if (!$IsConnected) return;
        executeCommands({
            Name: "demo",
            IntervalMs: cmdInterval,
            Packets: [
                {
                    Data: cmdString,
                    DelayMs: 0
                }
            ],
            IsRepetitive: cmdIsRepeated,
        })
    }

</script>
<div class="flex max-h-screen w-full overflow-hidden bg-surface-50-950 p-2 gap-2">
    <main class="flex-1 card variant-soft-surface overflow-hidden border border-surface-500/20 shadow-xl">
        <InfiniteVirtualList/>
    </main>
    <aside class="w-96 card variant-glass-surface flex flex-col p-4 shadow-2xl border-l border-surface-500/20">
        <Tabs defaultValue="packets">
            <Tabs.List class="variant-soft-surface rounded-token p-1 mb-4">
                <Tabs.Trigger class="flex-1 py-2" value="controls">Controls</Tabs.Trigger>
                <Tabs.Trigger class="flex-1 py-2" value="packets">Packets</Tabs.Trigger>
                <Tabs.Trigger class="flex-1 py-2" value="recents">Recent</Tabs.Trigger>
                <Tabs.Indicator class="variant-filled-primary"/>
            </Tabs.List>
            <Tabs.Content value="controls">
                <div class="grid grid-cols-8 gap-2">
                    <button class="btn btn-sm preset-filled col-span-4" onclick={toggleConnection} type="button">
                        {#if !$IsConnected}
                            <span>Connect</span>
                            <i class="ph ph-plugs-connected"></i>
                        {:else}
                            <span>Disconnect</span>
                            <i class="ph ph-plugs"></i>
                        {/if}
                    </button>
                    <button class="btn btn-sm preset-filled col-span-4" onclick={toggleLogging} type="button">
                        {#if !isLogging}
                            <span>Start Log</span>
                            <i class="ph ph-disc"></i>
                        {:else}
                            <span>Stop Log</span>
                            <i class="ph ph-eject"></i>
                        {/if}
                    </button>
                </div>

            </Tabs.Content>
            <Tabs.Content value="packets">
                <div class="space-y-6">
                    <section class="space-y-2">
                        <p class="text-xs font-bold uppercase tracking-widest opacity-60">Direct Command</p>
                        <div class="flex flex-col">
                            <form class="flex flex-col gap-2">
                                <div class="input-group grid-cols-[auto_1fr_auto]">
                                    <div class="ig-cell preset-tonal">
                                        <i class="ph ph-terminal"></i>
                                    </div>
                                    <input bind:value={cmdString} class="ig-input" placeholder="A0 C2 ..." type="text"/>
                                    <select class="ig-select">
                                        <option value="hex">HEX</option>
                                        <option value="ascii">ASCII</option>
                                        <option value="binary">BIN</option>
                                    </select>
                                </div>
                                <div class="input-group grid-cols-[auto_1fr_auto]">
                                    <div class="ig-cell preset-tonal">
                                        <i class="ph ph-timer"></i>
                                    </div>
                                    <input bind:value={cmdInterval} class="ig-input" disabled="{!cmdIsRepeated}"
                                           max="10000"
                                           min="5" placeholder="Repeat every milliseconds"
                                           type="number"/>
                                    <span class="ig-cell preset-tonal">
                                        <input bind:checked={cmdIsRepeated} type="checkbox">
                                    </span>
                                </div>
                                <button class="btn preset-filled" onclick={sendCommand} title="Send Command"
                                        type="button">
                                    <span>Send</span>
                                    <i class="ph ph-paper-plane-right"></i>
                                </button>
                            </form>
                        </div>
                    </section>
                    <hr class="opacity-10"/>
                    <MacroComponent {$IsConnected}/>
                </div>

            </Tabs.Content>
            <Tabs.Content value="recents">
                <RecentPacketsList onReuse={handleReuse}/>
            </Tabs.Content>
        </Tabs>
    </aside>
</div>
<style></style>