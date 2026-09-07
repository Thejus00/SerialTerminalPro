// place files you want to import through the `$lib` alias in this folder.
import { get } from 'svelte/store';
import { RecentPackets, IsConnected, RunningMacroIds } from "$lib/store.js";
import { invoke } from "@tauri-apps/api/core";

// Tracks setInterval IDs for repetitive macros, keyed by macro name.
// Must live at module scope (not inside a component) so it persists
// across calls to executeCommands/stopMacro from anywhere in the app.
const activeIntervals = new Map();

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
    RecentPackets.update(list => list.filter(p => p.Data !== hexData));
};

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
    await invoke("send_data", { data: hexStringToBytes(data) });
    addRecentPacket(data);
};

function stopMacro(name) {
    if (activeIntervals.has(name)) {
        clearInterval(activeIntervals.get(name));
        activeIntervals.delete(name);
    }
    RunningMacroIds.update((set) => {
        set.delete(name);
        return set;
    });
}

export const executeCommands = async (cmd) => {
    if (!get(IsConnected)) return;

    // If already running, treat as "Stop" toggle
    if (get(RunningMacroIds).has(cmd.Name)) {
        stopMacro(cmd.Name);
        return;
    }

    RunningMacroIds.update((set) => {
        set.add(cmd.Name);
        return set;
    });

    const runSequence = async () => {
        for (const packet of cmd.Packets) {
            if (!get(RunningMacroIds).has(cmd.Name)) break; // Exit if stopped
            await sendRaw(packet.Data);
            if (packet.DelayMs > 0) {
                await new Promise((res) => setTimeout(res, packet.DelayMs));
            }
        }

        if (!cmd.IsRepetitive) {
            RunningMacroIds.update((set) => {
                set.delete(cmd.Name);
                return set;
            });
        }
    };

    if (cmd.IsRepetitive) {
        runSequence(); // Initial run
        const interval = setInterval(runSequence, cmd.IntervalMs || 1000);
        activeIntervals.set(cmd.Name, interval);
    } else {
        await runSequence();
    }
};