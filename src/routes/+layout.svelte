<script>
    import './layout.css';
    import favicon from '$lib/assets/favicon.svg';
    import SplitPanel from "$lib/components/SplitPanel.svelte";

    let {children} = $props();
    const linksSidebar = [
        {
            label: "Dashboard",
            icon: "squares-four",
            href: "/dashboard",
        },
        {
            label: "Configuration",
            icon: "plug",
            href: "/configuration",
        },
        {
            label: "Communication",
            icon: "messenger-logo",
            href: "/communication",
        },
        {
            label: "Autoresponder",
            icon: "arrows-left-right",
            href: "/autoresponder",
        },
        {
            label: "Scripting",
            icon: "scroll",
            href: "/scripting",
        },
        {
            label: "About",
            icon: "info",
            href: "/about",
        }
    ];
</script>

<svelte:head>
    <link href={favicon} rel="icon"/>
</svelte:head>

<SplitPanel
        defaultMode="compact"
        {linksSidebar}
>
    {@render children?.()}
</SplitPanel>
