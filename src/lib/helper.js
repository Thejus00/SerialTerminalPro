// place files you want to import through the `$lib` alias in this folder.
import {RecentPackets} from "$lib/store.js";
import {invoke} from "@tauri-apps/api/core";

export const addRecentPacket = (hexData) => {
    RecentPackets.update(list => {
        // Remove existing if it's a duplicate to maintain "Unique" requirement
        const filtered = list.filter(p => p.Data !== hexData);
        // Add new entry at the top with a structure similar to macros
        const newEntry = {
            Data: hexData,
            Timestamp: new Date().toISOString(),
            Length: hexData.split(' ').length
        };
        return [newEntry, ...filtered].slice(0, 100); // Keep last 100 unique frames
    });
};

export const removeRecentPacket = (hexData) => {
}

function hexStringToBytes(hexStr) {
    // 1. Normalise: trim leading/trailing whitespace
    const trimmed = hexStr.trim();

    // 2. Split on one or more whitespace characters
    const tokens = trimmed.split(/\s+/);

    // 3. Convert each token to a number, ignoring any empty tokens
    const bytes = tokens
        .filter(t => t.length > 0)
        .map(t => parseInt(t, 16));

    return bytes;
}

export const sendRaw = async (data) => {
    invoke("send_data", {data: hexStringToBytes(data)});
}

export const executeCommands = async (cmd) => {

    if (!$IsConnected) return;
    // If already running, treat as "Stop" toggle
    if ($RunningMacroIds.has(cmd.Name)) {
        stopMacro(cmd.Name);
        return;
    }

    $RunningMacroIds.add(cmd.Name);

    const runSequence = async () => {
        for (const packet of cmd.Packets) {
            if (!$RunningMacroIds.has(cmd.Name)) break; // Exit if stopped
            sendRaw(packet.Data);
            if (packet.DelayMs > 0) {
                await new Promise(res => setTimeout(res, packet.DelayMs));
            }
        }

        if (!cmd.IsRepetitive) $RunningMacroIds.delete(cmd.Name);
    };

    if (cmd.IsRepetitive) {
        runSequence(); // Initial run
        const interval = setInterval(runSequence, cmd.IntervalMs || 1000);
        activeIntervals.set(cmd.Name, interval);
    } else {
        await runSequence();
    }
};

function stopMacro(name) {
    if (activeIntervals.has(name)) {
        clearInterval(activeIntervals.get(name));
        activeIntervals.delete(name);
    }
    $RunningMacroIds.delete(name);
}