#!/usr/bin/env node

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const iconsetDir = join(root, 'build', 'icon.iconset')
const icnsPath = join(root, 'build', 'icon.icns')
const crcTable = Array.from({ length: 256 }, (_, index) => {
  let c = index
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  return c >>> 0
})

const iconFiles = [
  ['icon_16x16.png', 16],
  ['icon_16x16@2x.png', 32],
  ['icon_32x32.png', 32],
  ['icon_32x32@2x.png', 64],
  ['icon_128x128.png', 128],
  ['icon_128x128@2x.png', 256],
  ['icon_256x256.png', 256],
  ['icon_256x256@2x.png', 512],
  ['icon_512x512.png', 512],
  ['icon_512x512@2x.png', 1024]
]

mkdirSync(iconsetDir, { recursive: true })

for (const [fileName, size] of iconFiles) {
  const pngPath = join(iconsetDir, fileName)
  writeFileSync(pngPath, renderIcon(size))
}

writeFileSync(
  icnsPath,
  encodeIcns([
    ['icp4', renderIcon(16)],
    ['icp5', renderIcon(32)],
    ['icp6', renderIcon(64)],
    ['ic07', renderIcon(128)],
    ['ic08', renderIcon(256)],
    ['ic09', renderIcon(512)],
    ['ic10', renderIcon(1024)]
  ])
)

function renderIcon(size) {
  const pixels = Buffer.alloc(size * size * 4)
  const radius = size * 0.23
  const inset = size * 0.055
  const bgRadius = radius
  const waveColor = [171, 255, 212, 255]
  const micColor = [246, 255, 249, 255]
  const accentColor = [97, 239, 168, 255]

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4
      const alpha = roundedRectAlpha(x + 0.5, y + 0.5, inset, inset, size - inset * 2, size - inset * 2, bgRadius)
      if (alpha <= 0) continue

      const t = (x * 0.42 + y * 0.58) / size
      const vignette = distance(x, y, size * 0.5, size * 0.5) / (size * 0.72)
      const highlight = Math.max(0, 1 - distance(x, y, size * 0.28, size * 0.2) / (size * 0.55))
      const base = mix([15, 62, 53], [6, 18, 17], clamp(t + vignette * 0.2, 0, 1))
      const color = mix(base, [35, 143, 99], highlight * 0.24)

      pixels[index] = color[0]
      pixels[index + 1] = color[1]
      pixels[index + 2] = color[2]
      pixels[index + 3] = Math.round(255 * alpha)
    }
  }

  drawRoundedRect(pixels, size, size * 0.39, size * 0.23, size * 0.22, size * 0.36, size * 0.11, micColor)
  drawRoundedRect(pixels, size, size * 0.45, size * 0.28, size * 0.1, size * 0.26, size * 0.05, [16, 84, 68, 255])
  drawRoundedRect(pixels, size, size * 0.32, size * 0.53, size * 0.36, size * 0.06, size * 0.03, micColor)
  drawRoundedRect(pixels, size, size * 0.47, size * 0.56, size * 0.06, size * 0.14, size * 0.03, micColor)
  drawRoundedRect(pixels, size, size * 0.34, size * 0.69, size * 0.32, size * 0.055, size * 0.027, accentColor)

  drawWave(pixels, size, size * 0.72, size * 0.5, size * 0.1, size * 0.17, size * 0.028, waveColor)
  drawWave(pixels, size, size * 0.25, size * 0.5, size * 0.1, size * 0.17, size * 0.028, waveColor, true)
  drawCircle(pixels, size, size * 0.76, size * 0.26, size * 0.035, accentColor)
  drawCircle(pixels, size, size * 0.24, size * 0.74, size * 0.03, [106, 255, 179, 220])

  return encodePng(size, size, pixels)
}

function roundedRectAlpha(px, py, x, y, width, height, radius) {
  const cx = clamp(px, x + radius, x + width - radius)
  const cy = clamp(py, y + radius, y + height - radius)
  const d = distance(px, py, cx, cy)
  return clamp(radius + 0.8 - d, 0, 1)
}

function drawRoundedRect(pixels, size, x, y, width, height, radius, color) {
  const minX = Math.max(0, Math.floor(x - 1))
  const minY = Math.max(0, Math.floor(y - 1))
  const maxX = Math.min(size, Math.ceil(x + width + 1))
  const maxY = Math.min(size, Math.ceil(y + height + 1))

  for (let py = minY; py < maxY; py += 1) {
    for (let px = minX; px < maxX; px += 1) {
      const alpha = roundedRectAlpha(px + 0.5, py + 0.5, x, y, width, height, radius)
      if (alpha > 0) blendPixel(pixels, size, px, py, color, alpha)
    }
  }
}

function drawCircle(pixels, size, cx, cy, radius, color) {
  const minX = Math.max(0, Math.floor(cx - radius - 1))
  const minY = Math.max(0, Math.floor(cy - radius - 1))
  const maxX = Math.min(size, Math.ceil(cx + radius + 1))
  const maxY = Math.min(size, Math.ceil(cy + radius + 1))

  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      const alpha = clamp(radius + 0.8 - distance(x + 0.5, y + 0.5, cx, cy), 0, 1)
      if (alpha > 0) blendPixel(pixels, size, x, y, color, alpha)
    }
  }
}

function drawWave(pixels, size, cx, cy, width, height, stroke, color, flip = false) {
  const minX = Math.max(0, Math.floor(cx - width - stroke * 2))
  const minY = Math.max(0, Math.floor(cy - height - stroke * 2))
  const maxX = Math.min(size, Math.ceil(cx + width + stroke * 2))
  const maxY = Math.min(size, Math.ceil(cy + height + stroke * 2))

  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      const dx = (x + 0.5 - cx) / width
      const dy = (y + 0.5 - cy) / height
      const side = flip ? dx <= 0 : dx >= 0
      const ringDistance = Math.abs(dx * dx + dy * dy - 1)
      const alpha = side ? clamp(stroke / size / Math.max(ringDistance, 0.0001), 0, 0.9) : 0
      if (alpha > 0.08) blendPixel(pixels, size, x, y, color, alpha)
    }
  }
}

function blendPixel(pixels, size, x, y, color, coverage) {
  const index = (y * size + x) * 4
  const sourceAlpha = (color[3] / 255) * coverage
  const destinationAlpha = pixels[index + 3] / 255
  const outputAlpha = sourceAlpha + destinationAlpha * (1 - sourceAlpha)
  if (outputAlpha <= 0) return

  for (let channel = 0; channel < 3; channel += 1) {
    pixels[index + channel] = Math.round(
      (color[channel] * sourceAlpha + pixels[index + channel] * destinationAlpha * (1 - sourceAlpha)) /
        outputAlpha
    )
  }
  pixels[index + 3] = Math.round(outputAlpha * 255)
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const raw = Buffer.alloc((width * 4 + 1) * height)

  for (let y = 0; y < height; y += 1) {
    const rawOffset = y * (width * 4 + 1)
    raw[rawOffset] = 0
    rgba.copy(raw, rawOffset + 1, y * width * 4, (y + 1) * width * 4)
  }

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr(width, height)),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}

function encodeIcns(images) {
  const chunks = images.map(([type, data]) => {
    const header = Buffer.alloc(8)
    header.write(type, 0, 4, 'ascii')
    header.writeUInt32BE(data.length + 8, 4)
    return Buffer.concat([header, data])
  })
  const fileHeader = Buffer.alloc(8)
  fileHeader.write('icns', 0, 4, 'ascii')
  fileHeader.writeUInt32BE(8 + chunks.reduce((total, chunkBuffer) => total + chunkBuffer.length, 0), 4)
  return Buffer.concat([fileHeader, ...chunks])
}

function ihdr(width, height) {
  const data = Buffer.alloc(13)
  data.writeUInt32BE(width, 0)
  data.writeUInt32BE(height, 4)
  data[8] = 8
  data[9] = 6
  data[10] = 0
  data[11] = 0
  data[12] = 0
  return data
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type)
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const crcBuffer = Buffer.alloc(4)
  crcBuffer.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crcBuffer])
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function mix(a, b, amount) {
  return a.map((value, index) => Math.round(value + (b[index] - value) * amount))
}

function distance(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2)
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}
