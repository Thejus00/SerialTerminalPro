<script>
    import {Grid, WillowDark} from "@svar-ui/svelte-grid";
    import {onMount} from "svelte";

    import {writable} from 'svelte/store';
    import {IsConnected} from "$lib/store.js";
    import {invoke} from "@tauri-apps/api/core";

    let dataListStore = writable([]);
    let dataList = $derived([...$dataListStore]);
    onMount(() => {
        const intervalId = setInterval(async () => {
            if (!$IsConnected) return;
            // Dummy api call
            dataListStore.update(async (list) => {
                const rows = await invoke("read_data_page",{"index": list.length - 1});
                for (let i = 0; i < rows?.entries?.length; i++) {
                    console.log(rows[i]);
                }

                // for (let i = 0; i < Math.floor(Math.random() * 25); i++) {
                //     list.unshift({
                //         id: list.length + 1,
                //         rx: Math.random() > 0.5 ? "TX" : "RX",
                //         timestamp: new Date().toISOString(),
                //         bytes: Array.from({length: Math.floor(Math.random() * 64)}, () =>
                //             Math.floor(Math.random() * 256)
                //         ).join(" "),
                //     });
                // }

                return list;        // same reference → store emits a change
            });

        }, 1000);
        clearInterval(intervalId);
    });

    const columns = [
        {id: "id", width: 50, header: "#", sort: true, resize: true},
        {id: "direction", width: 64, header: "TX", sort: true, resize: true},
        {id: "time", width: 128, header: "Date", editor: "datepicker", collapsible: "first", resize: true},
        {id: "data", header: "Bytes", flexgrow: 1, auto: "data", editor: "text", sort: true}
    ];
    //
</script>
<WillowDark>
    <Grid {columns} data={dataList}/>
</WillowDark>



