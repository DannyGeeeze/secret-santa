// Regenerates the home-screen icons from scripts/icon.svg:  npm run icons
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

const src = fileURLToPath(new URL('./icon.svg', import.meta.url))
const out = (name) => fileURLToPath(new URL(`../public/icons/${name}`, import.meta.url))

const sizes = [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-maskable-512.png', 512],
]

for (const [name, size] of sizes) {
  await sharp(src, { density: 300 }).resize(size, size).png().toFile(out(name))
  console.log('wrote', name)
}
