# rethink-ha (PA0F_F)

Custom Home Assistant OS app repository building [`anszom/rethink`](https://github.com/anszom/rethink) pinned at commit `188822c373ba319789416618ec2be0c0adba0203` with a local ThinQ1 driver for the LG 14kg Smart Drum top-load washer (`PA0F_F`, `QCA4002` / `QC_Modem_1.2.80`, `deviceType` `201`).

## Features
- 100% local ThinQ1 control and monitoring via MQTT discovery (`bridge_dns: []` by default).
- Home Assistant Supervisor builds `rethink/Dockerfile` natively on the HA host (no external prebuilt fork image).
- Includes `rethink/PA0F_F.ts` and `rethink/patch-ha-bridge.mjs` verified against live captured 25-byte ThinQ1 status frames.

## Installation
1. In Home Assistant: **Settings → Apps → App store → ⋮ → Repositories**.
2. Add `https://github.com/j05hau/rethink-ha`.
3. Install and start **Rethink (PA0F_F)** with `hostname: rethink.lan` and `bridge_dns: []`.
