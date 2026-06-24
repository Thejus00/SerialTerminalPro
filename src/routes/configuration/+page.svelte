<script type="text/javascript">

    import {Tabs} from '@skeletonlabs/skeleton-svelte';
    import SerialConfig from "./SerialConfig.svelte";
    import FrameConfig from "./FrameConfig.svelte";
</script>
<div>
    <Tabs defaultValue="frame">
        <Tabs.List>
            <Tabs.Trigger class="flex-1" value="serial">
                <i class="ph ph-usb"></i>
                <span class="text-lg">Serial</span>
            </Tabs.Trigger>
            <Tabs.Trigger class="flex-1" value="frame">
                <i class="ph ph-package"></i>
                <span class="text-lg">Frame</span>
            </Tabs.Trigger>
            <Tabs.Indicator/>
        </Tabs.List>
        <Tabs.Content value="serial">
            <SerialConfig/>
        </Tabs.Content>
        <Tabs.Content value="frame">
            <FrameConfig/>
        </Tabs.Content>
    </Tabs>
</div>
<style></style>
