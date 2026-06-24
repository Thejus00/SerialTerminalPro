<script>
    import FrameConfig from "../../routes/configuration/FrameConfig.svelte";
    import SerialConfig from "../../routes/configuration/SerialConfig.svelte";

    const tabs = [
        {
            label: "Serial Config",
            icon: "usb",
            component: SerialConfig,
        },
        {
            label: "Frame Config",
            icon: "package",
            component: FrameConfig,
        },
    ];
</script>

<h2>Configuration</h2>
<Tabs id="serial-port-configuration" {tabs}/>
