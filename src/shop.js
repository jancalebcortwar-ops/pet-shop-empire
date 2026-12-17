import { group, box, ball, tube, label, shadow, glass, bake } from './geometry.js'
import { products } from './game.js'
import { catalog } from './layout.js'

const teal = '#129d9a',
  deep = '#166072',
  cream = '#fff2ce',
  white = '#fffaf2'
const wood = '#d57b43',
  oak = '#ffbb72',
  gold = '#ffba25',
  coral = '#ff6250'
const trim = [teal, '#387fda', '#9752c9', '#ff9429']

export function paw(g, x, y, z, r, c) {
  ball(g, x, y - r * 0.17, z, r * 0.67, r * 0.54, r * 0.13, c)
  for (let i = 0; i < 4; i++) {
    const a = i * 0.76 - 1.14
    ball(
      g,
      x + Math.sin(a) * r * 0.47,
      y + Math.cos(a) * r * 0.48 - r * 0.075,
      z,
      r * 0.21,
      r * 0.27,
      r * 0.13,
      c,
    ).rotation.z = -a * 0.65
  }
}

export function plant(g, x, y, z, s = 1) {
  const p = group(g, x, y, z)
  p.scale.setScalar(s)
  shadow(p, 0, 0, 1.35, 1.35)
  tube(p, 0, 0.32, 0, 0.32, 0.64, cream, 1.32)
  tube(p, 0, 0.58, 0, 0.45, 0.14, wood)
  tube(p, 0, 0.66, 0, 0.37, 0.03, '#633827')
  for (let i = 0; i < 9; i++) {
    const stem = group(p, 0, 0.63, 0, i * 2.4)
    const angle = i * 0.115
    ball(
      stem,
      Math.sin(angle) * 0.49,
      Math.cos(angle) * 0.49,
      0,
      0.3,
      1.18,
      0.23,
      ['#248754', '#85c837', '#48b665'][i % 3],
    ).rotation.z = -angle
  }
}

function windowFrame(g, x) {
  box(g, x, 2, 0.128, 2.52, 2.28, 0.18, cream, 0.06)
  box(g, x, 2, 0.225, 2.31, 2.02, 0.04, '#70cfe6')
  for (let i = -1; i <= 1; i++) {
    box(g, x + 0.64 * i, 2, 0.25, 0.15, 1.8, 0.02, '#abe7f4').rotation.z = -0.4
  }
  box(g, x, 2, 0.28, 0.09, 2.06, 0.09, white)
  box(g, x, 2.25, 0.28, 2.4, 0.09, 0.09, white)
  box(g, x, 0.91, 0.32, 2.74, 0.14, 0.5, oak, 0.04)
  for (let i = -3; i <= 3; i++) {
    const c = i % 2 ? coral : cream
    box(g, x + i * 0.39, 3.12, 0.4, 0.39, 0.1, 0.75, c).rotation.x = 0.32
    box(g, x + i * 0.39, 2.91, 0.74, 0.39, 0.3, 0.12, c, 0.06)
  }
}

function walls(g) {
  box(g, 0, -0.28, 0, 11.4, 0.42, 11.4, deep, 0.07)
  box(g, 0, -0.11, 0, 11.28, 0.16, 11.28, '#c48e79')
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) box(g, i, -0.04, j, 0.986, 0.08, 0.986, (i + j) % 2 ? '#ffe5bb' : '#fff0cd')
  for (const side of [group(g, 0, 0, -5.5), group(g, -5.5, 0, 0, Math.PI / 2)]) {
    box(side, 0, 1.9, 0, 11.25, 3.8, 0.26, '#ffe5b0')
    box(side, 0, 0.59, 0.14, 11.25, 1.18, 0.06, '#57c6b3')
    for (let i = -11; i <= 11; i++) box(side, i / 2, 0.6, 0.17, 0.035, 1.1, 0.025, '#2caba8')
    box(side, 0, 1.16, 0.18, 11.25, 0.1, 0.15, white)
    box(side, 0, 0.12, 0.18, 11.25, 0.22, 0.14, deep)
    box(side, 0, 3.78, 0, 11.45, 0.24, 0.48, teal, 0.05)
    box(side, 0, 3.93, 0, 11.5, 0.09, 0.5, '#83e2c8')
  }
  windowFrame(group(g, -5.5, 0, 0, Math.PI / 2), -3.27)
  windowFrame(group(g, -5.5, 0, 0, Math.PI / 2), 3.63)
  for (const [x, z] of [
    [-5.5, 5.47],
    [5.5, -5.5],
    [-5.5, -5.5],
  ]) {
    box(g, x, 1.87, z, 0.42, 3.75, 0.42, teal, 0.04)
    box(g, x, 3.88, z, 0.52, 0.22, 0.52, cream, 0.04)
  }
  // Cutaway parapets and plate glass storefront
  for (const [x, w] of [
    [-3.82, 3.4],
    [3.15, 4.68],
  ]) {
    box(g, x, 0.37, 5.5, w, 0.74, 0.25, teal)
    box(g, x, 0.75, 5.5, w, 0.12, 0.34, cream)
    box(g, x, 1.12, 5.5, w, 0.65, 0.05, glass)
    box(g, x, 1.48, 5.5, w, 0.065, 0.09, deep)
    for (const k of [-0.5, 0, 0.5]) box(g, x + k * w, 0.94, 5.5, 0.09, 1.08, 0.1, deep)
    for (let i = 0; i < 6; i++) box(g, x + w * (i / 6 - 0.42), 0.34, 5.637, 0.04, 0.62, 0.035, '#52c8b6')
  }
  box(g, 5.5, 0.34, 0, 0.24, 0.68, 11.22, teal)
  box(g, 5.5, 0.71, 0, 0.36, 0.14, 11.35, cream, 0.035)
  box(g, 5.5, 1.07, 0, 0.07, 0.63, 11, glass)
  box(g, 5.5, 1.4, 0, 0.09, 0.09, 11.15, deep)
  for (let i = 0; i < 6; i++) box(g, 5.5, 1.05, 5.5 - i * 2.2, 0.11, 0.75, 0.11, deep)
  for (const x of [-2.12, 0.82]) box(g, x, 1.38, 5.5, 0.17, 2.76, 0.24, deep, 0.03)
  box(g, -0.65, 2.81, 5.5, 3.25, 0.23, 0.43, teal, 0.06)
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 ? cream : coral
    box(g, -0.65 + i * 0.38, 2.79, 5.86, 0.38, 0.12, 0.92, c).rotation.x = 0.28
    box(g, -0.65 + i * 0.38, 2.55, 6.28, 0.38, 0.32, 0.12, c, 0.06)
  }
  box(g, -0.65, -0.22, 5.91, 3.38, 0.28, 0.74, '#eacaaf', 0.05)
  box(g, -0.65, -0.36, 6.36, 3.68, 0.18, 0.42, '#ffebd4', 0.04)
  box(g, -0.65, 0.024, 4.35, 2.61, 0.05, 1.15, deep, 0.024)
  box(g, -0.65, 0.055, 4.35, 2.48, 0.02, 1.03, teal)
  const mat = group(g, -0.65, 0.08, 4.35)
  mat.rotation.x = -Math.PI / 2
  label(mat, 0, 0, 0, 2.1, 0.49, 'WELCOME')
  // Large dimensional shop sign
  for (const x of [-3.44, 1.28]) box(g, x, 4, -5.32, 0.21, 0.84, 0.25, deep)
  const sign = group(g, -1.1, 4.65, -5.28)
  box(sign, 0, 0, 0, 6.13, 1.55, 0.4, deep, 0.19)
  box(sign, 0, 0, 0.16, 6.01, 1.43, 0.26, cream, 0.128)
  box(sign, 0, 0, 0.26, 5.86, 1.27, 0.24, teal, 0.115)

  ball(sign, -2.26, 0, 0.38, 1.43, 1.43, 0.36, coral)
  paw(sign, -2.26, 0, 0.58, 1.04, white)
}

export function door(parent, side) {
  const g = group(parent, -0.65 + side * 0.7, 0, 5.52)
  box(g, 0, 1.32, 0, 1.4, 2.64, 0.055, glass)
  for (const dir of [-1, 1]) {
    box(g, dir * 0.67, 1.32, 0, 0.065, 2.64, 0.09, deep)
    box(g, 0, 1.32 + dir * 1.25, 0, 1.38, 0.14, 0.11, teal)
  }
  box(g, -side * 0.45, 1.19, 0.1, 0.08, 0.65, 0.09, gold)
  return bake(g, false)
}

function crate(g, x, y, z, w = 1) {
  const b = group(g, x, y, z)
  b.scale.setScalar(w)
  box(b, 0, 0.45, 0, 1.12, 0.9, 0.94, '#c88749', 0.035)
  box(b, 0, 0.45, 0, 0.22, 0.918, 0.957, '#edb66c')
  box(b, -0.31, 0.46, 0.48, 0.32, 0.25, 0.02, cream)
  for (let i = 0; i < 4; i++) box(b, -0.41 + i * 0.058, 0.46, 0.494, 0.034, 0.15, 0.01, deep)
}

const palettes = [
  ['#fa6534', '#ffac1e', '#d73328', '#ff8730'],
  ['#448eea', '#5bd1ce', '#8755d6', '#3398c9'],
  ['#fe6692', '#7852c9', '#16b2a6', '#ffba30'],
]
function bag(g, x, y, z, c) {
  const b = group(g, x, y, z)
  box(b, 0, 0.31, 0, 0.51, 0.62, 0.39, c, 0.075)
  box(b, 0, 0.62, 0, 0.52, 0.09, 0.22, c, 0.03)
  box(b, 0, 0.12, 0.196, 0.48, 0.08, 0.017, cream)
  ball(b, 0, 0.38, 0.202, 0.34, 0.32, 0.035, cream)
  paw(b, 0, 0.38, 0.23, 0.222, '#753f36')
}
function shelf(parent, i, level, fraction) {
  const color = trim[level],
    w = i === 2 ? 3.22 : 3.12
  const g = group(parent)
  const rows = level ? 3 : 2,
    h = 0.9 * rows + 0.35
  shadow(g, 0, 0.41, w * 1.6, 2.4)
  box(g, 0, h / 2, -0.36, w, h, 0.12, '#b96839')
  box(g, 0, 0.17, 0, w, 0.34, 0.91, color, 0.05)
  for (let k of [-1, 1]) box(g, k * (w / 2 - 0.07), h / 2, 0, 0.14, h, 0.87, level ? color : oak, 0.04)
  for (let j = 0; j < rows; j++) {
    const y = 0.35 + 0.9 * j
    box(g, 0, y, 0, w, 0.14, 0.99, oak, 0.022)
    box(g, 0, y, 0.5, w, 0.12, 0.02, level > 1 ? gold : wood)
    for (let k = -1; k <= 1; k++) box(g, k * 0.91, y, 0.52, 0.31, 0.105, 0.03, white)
    const n = level > 1 ? 5 : 4
    for (let k = 0; k < n; k++) {
      if (j * n + k >= Math.ceil(fraction * n * rows)) break
      const x = ((k - (n - 1) / 2) * 2.73) / n
      const c = palettes[i][(k + 2 * j) % 4]
      if (i !== 2) bag(g, x, y + 0.075, 0.14, c)
      else if (k % 2) {
        ball(g, x, y + 0.36, 0.15, 0.55, 0.55, 0.55, c)
        tube(g, x, y + 0.36, 0.15, 0.28, 0.08, white)
      } else {
        tube(g, x, y + 0.17, 0.15, 0.29, 0.21, c, 0.83)
        const bone = group(g, x, y + 0.48, 0.15)
        bone.rotation.z = 0.5
        box(bone, 0, 0, 0, 0.39, 0.13, 0.14, white)
        for (const a of [-1, 1])
          for (const b of [-1, 1]) ball(bone, a * 0.17, b * 0.07, 0, 0.16, 0.16, 0.16, white)
      }
    }
  }
  box(g, 0, h, 0, w + 0.06, 0.19, 1.02, level === 3 ? gold : oak, 0.05)
  box(g, 0, h + 0.23, 0.19, w - 0.06, 0.55, 0.32, level ? color : products[i].color, 0.09)
  label(g, 0, h + 0.23, 0.36, w - 0.32, 0.48, ['DOG FOOD', 'CAT FOOD', 'PET TOYS'][i])
  if (level) g.scale.y = 0.94
  return bake(g)
}

function counter(parent, level) {
  const g = group(parent)
  shadow(g, 0, 0, 4.95, 2.6)
  box(g, 0, 0.55, 0, 3.15, 1.1, 1.05, trim[level], 0.09)
  for (let i = -6; i <= 6; i++) box(g, i * 0.228, 0.51, 0.525, 0.145, 0.91, 0.025, level ? gold : oak)
  box(g, 0, 1.12, 0, 3.33, 0.18, 1.29, level > 1 ? white : oak, 0.06)
  ball(g, 0, 0.55, 0.56, 0.93, 0.93, 0.15, deep)
  paw(g, 0, 0.56, 0.65, 0.72, white)
  box(g, 0.28, 1.31, 0, 0.75, 0.19, 0.55, deep, 0.045)
  box(g, 0.28, 1.55, 0, 0.13, 0.4, 0.15, deep)
  box(g, 0.28, 1.79, 0, 1.04, 0.72, 0.14, '#20384d', 0.065).rotation.x = -0.14
  box(g, 0.28, 1.8, 0.081, 0.93, 0.59, 0.02, '#6dd9f4').rotation.x = -0.14
  for (let i = 0; i < 3; i++) box(g, 0.24, 1.65 + 0.12 * i, 0.13, 0.61, 0.05, 0.03, white)
  box(g, 0.28, 1.24, 0.43, 0.79, 0.06, 0.29, '#334960')
  plant(g, 1.18, 1.21, 0, 0.48)
  if (level) {
    box(g, -1, 1.37, 0, 0.64, 0.32, 0.57, deep, 0.07)
    box(g, -1, 1.55, 0, 0.44, 0.045, 0.32, '#77eeff')
  }
  return bake(g)
}

function puppy(g) {
  const p = group(g, 0, 0, 0, 0.4)
  shadow(p, 0, 0, 3.2, 2.9)
  ball(p, 0, 0.17, 0, 2.1, 0.44, 1.81, coral)
  ball(p, 0, 0.32, 0, 1.78, 0.3, 1.53, '#ffc78e')
  ball(p, 0, 0.86, 0, 0.91, 1.08, 0.93, '#e5842b')
  for (const x of [-1, 1]) {
    ball(p, x * 0.31, 0.64, 0.3, 0.32, 0.5, 0.4, cream)
    tube(p, x * 0.4, 1.87, 0, 0.25, 0.62, '#cd6725', 0.09).rotation.z = -x * 0.27
  }
  tube(p, 0, 1.17, 0, 0.49, 0.19, teal)
  ball(p, 0, 1.55, 0.08, 1.39, 1.13, 1.18, '#fa9f38')
  ball(p, 0, 1.53, 0.57, 0.22, 0.84, 0.26, cream)
  for (const x of [-1, 1]) {
    ball(p, x * 0.29, 1.58, 0.61, 0.16, 0.2, 0.14, '#2a2031')
    ball(p, x * 0.29, 1.62, 0.675, 0.052, 0.052, 0.035, white)
    ball(p, x * 0.16, 1.36, 0.62, 0.46, 0.4, 0.33, cream)
  }
  ball(p, 0, 1.49, 0.805, 0.23, 0.16, 0.11, '#34202c')
  ball(p, 0, 1.19, 0.77, 0.18, 0.22, 0.09, '#ff5767')
}

export function shop(parent) {
  const g = group(parent)
  walls(g)
  return bake(g)
}

export function signage(parent, name, isOpen) {
  const g = group(parent)
  label(g, -0.45, 4.65, -4.88, 4.21, 1.08, name.toUpperCase())
  const plate = group(g, 2.06, 1.12, 5.59)
  box(plate, 0, 0, 0, 2.1, 0.76, 0.15, cream, 0.07)
  box(plate, 0, 0, 0.07, 1.98, 0.64, 0.11, isOpen ? '#169b62' : '#ea503e', 0.04)
  label(plate, 0, 0, 0.136, 1.79, 0.53, isOpen ? 'OPEN' : 'CLOSED')
  return bake(g)
}

export function extension(parent, expanded) {
  const g = group(parent)
  if (expanded) {
    const rug = group(g, -0.68, 0.024, 0.11)
    rug.rotation.x = -Math.PI / 2
    ball(rug, 0, 0, 0, 4.04, 4.04, 0.04, '#e17047')
    ball(rug, 0, 0, 0.016, 3.86, 3.86, 0.042, '#ffb04e')
    paw(rug, 0, 0, 0.037, 2.29, cream)
  } else {
    for (let z = -5; z <= 5; z++) {
      box(g, 4.45, 0.014, z, 1.89, 0.026, 0.99, '#d7aa83')
      box(g, 3.58, 0.036, z, 0.11, 0.024, 0.63, cream)
    }
    const decal = group(g, 4.51, 0.052, 0, Math.PI / 2)
    decal.rotation.order = 'YXZ'
    decal.rotation.x = -Math.PI / 2
    label(decal, 0, 0, 0, 4.7, 0.65, 'EXPAND • LV 3')
  }
  return bake(g)
}

export function model(parent, f, s, fraction = 0) {
  const def = catalog[f.type]
  let g
  if (def.slots) {
    const tier = Math.min(3, s.upgrades[def.item] + (def.slots > 8 ? 1 : 0))
    g = shelf(parent, def.item, tier, fraction)
    g.scale.set(0.86, g.scale.y, 0.8)
  } else if (def.till) {
    g = counter(parent, Math.min(3, s.upgrades[3] + (f.type === 'express' ? 1 : 0)))
    g.scale.set(0.86, 1, 0.72)
  } else {
    g = group(parent)
    if (f.type === 'plant') plant(g, 0, 0, 0, 0.72)
    if (f.type === 'puppy') {
      puppy(g)
      g.scale.setScalar(0.49)
    }
    if (f.type === 'lamp') {
      shadow(g, 0, 0, 1.15, 1.15)
      tube(g, 0, 0.08, 0, 0.35, 0.16, deep)
      tube(g, 0, 1, 0, 0.068, 1.9, gold)
      tube(g, 0, 2, 0, 0.45, 0.62, '#ffce64', 0.57)
      tube(g, 0, 1.71, 0, 0.46, 0.06, coral)
      ball(g, 0, 1.72, 0, 0.4, 0.41, 0.4, '#fff6c8')
      ball(g, 0, 2.35, 0, 0.16, 0.16, 0.16, deep)
    }
    if (f.type === 'rack') {
      shadow(g, 0, 0, 4, 1.55)
      for (const x of [-1.36, 1.36]) box(g, x, 1.35, 0, 0.13, 2.7, 0.8, teal)
      for (const y of [0.14, 1.03, 1.92]) {
        box(g, 0, y, 0, 2.88, 0.12, 0.86, oak)
        for (const x of [-0.84, 0, 0.84]) crate(g, x, y + 0.06, 0, 0.72)
      }
      box(g, 0, 2.71, 0, 2.8, 0.37, 0.6, wood, 0.07)
      label(g, 0, 2.71, 0.31, 1.85, 0.38, 'STORAGE')
    }
    bake(g)
  }
  g.position.set(f.x, 0.012, f.z)
  g.rotation.y = (f.r * Math.PI) / 2
  return g
}
