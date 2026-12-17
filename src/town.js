import { MeshBasicMaterial } from 'three'
import { group, box, ball, tube, shadow, bake } from './geometry.js'

function tree(parent, x, z, size) {
  const g = group(parent, x, -0.45, z)
  g.scale.setScalar(size)
  shadow(g, 0, 0, 5.3, 5.3)
  tube(g, 0, 1.41, 0, 0.27, 2.8, '#8d5132', 0.66, 8)
  for (const side of [-1, 1])
    tube(g, side * 0.31, 2.05, 0, 0.15, 1.23, '#85412c', 0.77, 8).rotation.z = -side * 0.64
  ball(g, 0, 3.29, 0, 3.74, 3.3, 3.36, '#419e4b')
  ball(g, -0.91, 3.34, 0.43, 2.42, 2.66, 2.66, '#72bc37')
  ball(g, 0.93, 3.32, 0.36, 2.63, 2.38, 2.46, '#64bc49')
  ball(g, -0.08, 4.16, 0, 3.01, 2.76, 2.97, '#82c841')
  // Clusters of sunlit leaves break up the larger canopy volumes.
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = 0.45 + i * 0.16
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    const y = 4.13 + Math.sqrt(2.18 - r * r) * 0.92
    ball(g, x, y, z, 0.38, 0.17, 0.26, '#aade4a').rotation.z = -0.5 * x
  }
}
function lamp(g, x, z, bulbs) {
  const dark = '#284655'
  shadow(g, x, z, 1.3, 1.3, -0.43)
  tube(g, x, -0.02, z, 0.23, 0.84, dark, 0.73)
  tube(g, x, 1.43, z, 0.094, 3, dark)
  tube(g, x, 2.84, z, 0.22, 0.19, dark, 1.67, 6)
  tube(g, x, 3.24, z, 0.27, 0.67, bulbs, 1.35, 6)
  tube(g, x, 3.69, z, 0.51, 0.32, dark, 0.18, 6)
  ball(g, x, 3.92, z, 0.19, 0.23, 0.19, '#ffcc58')
}
function flowers(g, x, z, n) {
  for (let i = 0; i < n; i++) {
    const xx = x + (i - n / 2) * 0.71
    ball(g, xx, -0.15, z, 1.26, 0.97, 1.17, i % 2 ? '#46a554' : '#74bf41')
    for (let j = 0; j < 3; j++)
      ball(
        g,
        xx + Math.sin(j * 2) * 0.29,
        0.23,
        z + Math.cos(j * 2) * 0.26,
        0.22,
        0.21,
        0.21,
        ['#ff6687', '#fff1b1', '#ffba19'][(i + j) % 3],
      )
  }
}
function car(g, x, z, c) {
  const p = group(g, x, -0.48, z)
  shadow(p, 0, 0, 6.5, 3.35)
  box(p, 0, 0.75, 0, 4.49, 0.93, 2.23, c, 0.35)
  box(p, -0.24, 1.39, 0, 2.94, 1.16, 2, '#385c75', 0.42)
  box(p, -0.24, 1.93, 0, 2.56, 0.21, 1.94, c, 0.09)
  box(p, -0.29, 1.48, 0, 0.14, 0.92, 2.04, c)
  for (const side of [-1, 1]) {
    box(p, 2.2, 0.85, side * 0.65, 0.15, 0.32, 0.62, '#fff7bf', 0.07)
    box(p, -2.2, 0.85, side * 0.65, 0.15, 0.32, 0.62, '#ef4934', 0.07)
    for (const axle of [-1, 1]) {
      tube(p, axle * 1.36, 0.44, side * 1, 0.47, 0.39, '#273250').rotation.x = Math.PI / 2
      tube(p, axle * 1.36, 0.44, side * 1.21, 0.26, 0.04, '#d9deea').rotation.x = Math.PI / 2
    }
  }
}
function bench(g, x, z) {
  shadow(g, x, z, 4.8, 2, -0.43)
  for (const side of [-1, 1]) {
    box(g, x + side * 1.17, 0, z, 0.15, 0.9, 0.69, '#214252')
    box(g, x + side * 1.17, 0.8, z - 0.34, 0.14, 1.1, 0.12, '#214252')
  }
  for (let i = 0; i < 3; i++) {
    box(g, x, 0.42, z + 0.29 * (i - 1), 3.15, 0.13, 0.26, '#dd854a')
    box(g, x, 0.77 + i * 0.27, z - 0.31, 3.15, 0.22, 0.12, '#ed9553')
  }
}
export function town(parent) {
  const g = group(parent)
  const bulbs = new MeshBasicMaterial()
  box(g, 0, -0.71, 0, 120, 0.43, 120, '#96ce5c')
  // Extend the paths through the park behind the shop.
  for (const side of [-1, 1]) {
    box(g, side * 6.97, -0.52, -23.1, 2.63, 0.14, 12.61, '#f3d4b7')
    flowers(g, side * 12, -12.8, 8)
    flowers(g, side * 3.3, -16, 8)
    box(g, side * 5.53, 0.04, -8.48, 0.34, 1.39, 0.34, '#fff3ce')
  }
  for (let i = 0; i < 220; i++) {
    const x = 18 * Math.sin(2.44 * i),
      z = 17 * Math.sin(i * 6.72) - 1
    if ((Math.abs(x) < 8.5 && z > -12.5) || z > 5.3 || (z < -9 && z > -12.5)) continue
    for (let j = -1; j <= 1; j++)
      tube(g, x + j * 0.09, -0.36, z, 0.053, 0.22, '#70b742', 0, 4).rotation.z = -j * 0.52
    if (i % 3 === 0) {
      tube(g, x, -0.24, z, 0.14, 0.055, '#fff9d3', 1, 6)
      tube(g, x, -0.2, z, 0.06, 0.042, '#f4a32f', 1, 6)
    }
  }
  box(g, 0, -0.58, 12.31, 100, 0.2, 6.54, '#596582')
  box(g, 0, -0.58, 0, 16.32, 0.23, 17.98, '#c8ad9d')
  for (let i = -20; i <= 20; i++) {
    for (const j of [6.4, 8, 16.4, 18]) {
      box(g, i * 1.66, -0.52, j, 1.632, 0.14, 1.58, (i + j * 5) % 3 ? '#f4d2b0' : '#efd0b9')
    }
    for (const j of [8.93, 15.48]) box(g, i * 1.66, -0.5, j, 1.645, 0.18, 0.31, '#ffefdc')
    if (Math.abs(i - 1) > 1) box(g, i * 3, -0.47, 12.24, 1.64, 0.02, 0.12, '#fff4c6')
  }
  for (let i = 0; i < 8; i++) box(g, 2.5, -0.47, 9.62 + i * 0.74, 3.11, 0.02, 0.42, '#fff4dc')
  for (const side of [-1, 1]) {
    for (let i = -10; i <= 3; i++) box(g, side * 6.97, -0.52, i * 1.6, 2.63, 0.14, 1.58, '#f3d4b7')
    flowers(g, side * 3.64, 5.96, 4)
    bench(g, side * 11.6, 5.05)
    lamp(g, side * 7.68, 8.21, bulbs)
    tree(g, side * 11.82, -1.81, 1.21)
    tree(g, side * 9.72, 5.48, 0.87)
    tree(g, side * 14.32, 5.48, 1.12)
    tree(g, side * 9.55, -6.26, 1.08)
    tree(g, side * 5.34, -7.62, 0.89)
    tree(g, side * 7.15, 19.62, 1.32)
    flowers(g, side * 12, 6.12, 9)
    flowers(g, side * 6, 19.14, 11)
    flowers(g, side * 12, -5.2, 9)
    lamp(g, side * 7.31, -8.94, bulbs)
  }
  for (let i = -3; i <= 3; i++) {
    tree(g, i * 4.8, -15 + Math.sin(i) * 1.65, 1.25 + Math.cos(i) * 0.24)
    tree(g, i * 5 + 1, 23 + Math.cos(i) * 2, 1.28)
  }
  box(g, 0, -0.51, -10.68, 100, 0.1, 2.95, '#f2ce95')
  for (let i = -36; i <= 36; i++) {
    if (Math.abs(Math.abs(i * 0.52) - 6.97) < 1.4) continue
    box(g, i * 0.52, 0.12, -8.48, 0.34, 1.26, 0.16, '#fff3ce')
    tube(g, i * 0.52, 0.84, -8.48, 0.24, 0.18, '#ffe1bb', 0, 4).rotation.y = Math.PI / 4
  }
  for (const y of [0, 0.52]) {
    box(g, 0, y, -8.51, 11.24, 0.14, 0.18, '#e6c08d')
    for (const side of [-1, 1]) box(g, side * 13.67, y, -8.51, 10.74, 0.14, 0.18, '#e6c08d')
  }
  flowers(g, 0, -7.37, 10)
  bench(g, 1, -12.67)
  car(g, -4.22, 10.74, '#ffb123')
  car(g, 10.65, 13.78, '#ef6256')
  car(g, -15.21, 13.8, '#48c8ca')
  bake(g)
  return bulbs
}
