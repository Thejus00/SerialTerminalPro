<script>
    import {slide} from 'svelte/transition';

    let {title = "Accordion Title", isOpen = false, children = null} = $props();

    function toggle() {
        isOpen = !isOpen;
    }
</script>

<div class="accordion-wrapper">
    <button
            aria-expanded={isOpen}
            class="accordion-header"
            onclick={toggle}
    >
        <span class="title">{title}</span>
        <span class="icon" class:rotate={isOpen}>
            <i class="ph" class:ph-minus={isOpen} class:ph-plus={!isOpen}></i>
        </span>
    </button>

    {#if isOpen}
        <div class="accordion-content" transition:slide={{ duration: 300 }}>
            <div class="inner-padding">
                {@render children?.()}
            </div>
        </div>
    {/if}
</div>

<style>
    .accordion-wrapper {
        border: 1px solid var(--border-color);
        border-radius: 8px;
        overflow: hidden;
        margin-bottom: 0.5rem;
        background: var(--background-color);
        width: 100%;
    }

    .accordion-header {
        width: 100%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1rem;
        background: var(--surface);
        border: none;
        cursor: pointer;
        font-weight: 600;
        transition: background 0.2s;
    }

    .accordion-header:hover {
        background: var(--surface);
    }

    .icon {
        transition: transform 0.3s ease;
        font-size: 0.8rem;
    }

    .rotate {
        transform: rotate(180deg);
    }

    .inner-padding {
        padding: 1rem;
        border-top: 1px solid var(--border-color);
    }
</style>