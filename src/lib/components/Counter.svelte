<script>
    import {count} from "$lib/store";
</script>

<button onclick={() => $count++}>
    Count: {$count}
</button>
