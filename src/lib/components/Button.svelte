<script>
    let {type = 'button', class: className = $bindable(""), disabled = false, children, ...rest} = $props();

</script>

<button
        {...rest}
        class="btn {className}"
        {disabled}
        {type}
>
    {@render children?.()}
</button>

<style>
    /* Base Reset & Core Style */
    .btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        /*font-family: var(--font-family);*/
        font-weight: 500;
        cursor: pointer;
        transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
        border: 1px solid transparent;
        user-select: none;
        white-space: nowrap;
    }

    .btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        filter: grayscale(1);
    }

    /* --- Variants --- */

    /* Primary: Windows Action Blue / Apple Tint */
    .btn-brand {
        background: var(--brand-500);
        color: var(--text-brand-800);
        border-radius: var(--radius-sm); /* Sharper Windows feel */
    }

    .btn-brand:hover:not(:disabled) {
        background: var(--brand-200) !important;
        box-shadow: var(--shadow-sm);
    }

    .btn-accent {
        background: var(--accent-500);
        color: var(--text-accent);
        border-radius: var(--radius-sm); /* Sharper Windows feel */
    }

    .btn-accent:hover:not(:disabled) {
        background: var(--accent-200) !important;
        box-shadow: var(--shadow-sm);
    }

    /* Outline: Professional Researcher look */
    .btn-outline {
        background: transparent;
        border-color: var(--color-border-heavy);
        color: var(--color-text-main);
        border-radius: var(--radius-sm);
    }

    .btn-outline:hover:not(:disabled) {
        background: rgba(0, 0, 0, 0.04);
        border-color: var(--color-text-main);
    }

    /* Ghost: Apple-inspired menu style */
    .btn-ghost {
        background: transparent;
        color: var(--color-text-main);
        border-radius: var(--radius-md); /* Softer Apple feel */
    }

    .btn-ghost:hover:not(:disabled) {
        background: rgba(0, 0, 0, 0.05);
    }

    /* Text: Minimalist */
    .btn-text {
        background: transparent;
        color: var(--color-primary);
        padding-left: 4px;
        padding-right: 4px;
    }

    .btn-text:hover:not(:disabled) {
        text-decoration: underline;
    }

    /* --- Sizes --- */

    .btn-sm {
        padding: 2px 8px;
        font-size: var(--text-xs);
        height: 24px;
    }

    .btn-md {
        padding: 6px 16px;
        font-size: var(--text-sm);
        height: 32px; /* Standard Research Dashboard height */
    }

    .btn-lg {
        padding: 10px 24px;
        font-size: var(--text-md);
        height: 40px;
    }
</style>