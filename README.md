import { invoke } from "@tauri-apps/api/core";

/**

* Converts a HEX string (e.g., "A0 C2") to a byte array for Rust
  */
  export const hexToBytes = (hex) => {
  const bytes = [];
  const cleanHex = hex.replace(/\s+/g, '');
  for (let i = 0; i < cleanHex.length; i += 2) {
  bytes.push(parseInt(cleanHex.substr(i, 2), 16));
  }
  return bytes;
  };

/**

* Common API wrappers
  */
  export const api = {
  connect: (config) => invoke("connect", { config }),
  disconnect: () => invoke("disconnect"),
  sendRaw: (bytes) => invoke("send_data", { data: bytes }),
  fetchLogs: (index) => invoke("load_data", { index }),
  getPorts: () => invoke("refresh_ports")
  };

<script>
    
    import { api } from "$lib/api.js";

    async function connect() {
        if (!$SerialPortConfig.port) return;
        try {
            // Rust expects: port, baud_rate, data_bits, stop_bits, parity, flow_control
            await api.connect($SerialPortConfig); // [cite: 30]
            isConnected = true;
        } catch (err) {
            console.error("Connection failed:", err);
        }
    }
</script>

import { api, hexToBytes } from "$lib/api.js";

async function executeMacro(macro) {
for (const packet of macro.Packets) {
// Convert the string representation to bytes for Rust
const byteData = hexToBytes(packet.Data);
await api.sendRaw(byteData); //

        if (packet.DelayMs > 0) {
            await new Promise(res => setTimeout(res, packet.DelayMs)); // [cite: 9]
        }
    }

}
