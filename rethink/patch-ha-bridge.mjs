import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const target = resolve(process.argv[2] ?? 'cloud/ha_bridge.ts')
let source = readFileSync(target, 'utf8')

function insertOnceAfter(needle, addition, label) {
    const parts = source.split(needle)
    if (parts.length !== 2) {
        throw new Error(`Expected exactly 1 occurrence for ${label}, found ${parts.length - 1}`)
    }
    source = `${parts[0]}${needle}${addition}${parts[1]}`
}

insertOnceAfter(
    "import WTWN3 from './devices/WTWN3'",
    "\nimport PA0F_F from './devices/PA0F_F'",
    'WTWN3 import',
)

insertOnceAfter(
    '    WTDN3,',
    '\n    PA0F_F, // LG 14kg Smart Drum top-load washer (ThinQ1, QCA4002 module)',
    'WTDN3 t1deviceTypes entry',
)

writeFileSync(target, source, 'utf8')
console.log(`[patch-ha-bridge] Registered PA0F_F in ${target}`)
