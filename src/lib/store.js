import {writable} from 'svelte/store';
import {browser} from '$app/environment'; // Helps with SvelteKit SSR issues

export const persistentStore = (key, startValue, {serialize, deserialize}) => {
    const store = writable(startValue);

    // Only run in the browser environment
    if (browser) {
        const storedValue = localStorage.getItem(key);
        if (storedValue !== null) {
            try {
                const value = deserialize
                    ? deserialize(JSON.parse(storedValue))
                    : JSON.parse(storedValue);

                store.set(value);
            } catch (e) {
                // Handle error if stored data is corrupted
                console.error('Error parsing stored value for', key, e);
            }
        }

        // Subscribe to store changes and update localStorage
        store.subscribe((value) => {
            const data = serialize ? serialize(value) : JSON.stringify(value);
            localStorage.setItem(key, data);
        });
    }

    return store;
};

export const SerialPortConfig = persistentStore(`serial-config`, {}, {});
export const PacketConfig = persistentStore(`packet-config`, {}, {});
export const RecentPackets = persistentStore('recent-packets', [], {});
export const IsConnected = persistentStore('is-connected', false, {});
export const RunningMacroIds = persistentStore(
    'running-macros',
    new Set(),
    {
        serialize: (set) => JSON.stringify(Array.from(set)),
        deserialize: (arr) => new Set(arr)
    }
);
