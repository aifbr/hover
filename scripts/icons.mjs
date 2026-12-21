// Build the paired Dock states from the same artwork as the console.
import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync, mkdtempSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
const svg = readFileSync('scripts/brand.svg', 'utf8')
const active = svg.replace('fill="url(#gloss)"', 'fill="#0a0604"').replaceAll('#0a0604"', '#c2683a"')
const render = (art, size) => new Resvg(art, { fitTo: { mode: 'width', value: size } }).render().asPng()
const tmp = mkdtempSync(join(tmpdir(), 'dock-'))
writeFileSync('src-rust/icons/active.png', render(active, 512))
writeFileSync(join(tmp, 'logo.png'), render(svg, 1024))
execFileSync('node_modules/.bin/tauri', ['icon', join(tmp, 'logo.png'), '--output', tmp], { stdio: 'ignore' })
for (const file of ['icon.png', 'icon.ico', 'icon.icns'])
  copyFileSync(join(tmp, file), 'src-rust/icons/' + file)
