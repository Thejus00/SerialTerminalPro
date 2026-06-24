<script>
    import {Navigation} from '@skeletonlabs/skeleton-svelte';

    let {linksSidebar = {}, children} = $props();
</script>

<main class="w-full h-screen grid grid-cols-[auto_1fr] border border-surface-200-800">
    <!-- --- -->
    <Navigation layout="rail" >
        <Navigation.Header>
            <Navigation.TriggerAnchor aria-label="View Homepage" href="/#" title="View Homepage">
                <i class="ph ph-house"></i>
                <Navigation.TriggerText>Home</Navigation.TriggerText>
            </Navigation.TriggerAnchor>
        </Navigation.Header>
        <Navigation.Content>
            <Navigation.Menu>
                {#each linksSidebar as tab, index}
                    <Navigation.TriggerAnchor href={tab.href}>
                        <i class="ph ph-{tab.icon}"></i>
                        <Navigation.TriggerText>{tab.label}</Navigation.TriggerText>
                    </Navigation.TriggerAnchor>
                {/each}
            </Navigation.Menu>
        </Navigation.Content>
        <Navigation.Footer>
            <Navigation.TriggerAnchor aria-label="Settings" href="/settings" title="Settings">
                <i class="ph ph-gear"></i>
                <Navigation.TriggerText>Settings</Navigation.TriggerText>
            </Navigation.TriggerAnchor>
        </Navigation.Footer>
    </Navigation>
    <div class="justify-center items-center overflow-y-auto">
        {@render children?.()}
    </div>
</main>
