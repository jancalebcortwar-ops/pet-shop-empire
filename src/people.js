import { group, box, ball, tube, shadow, bake } from './geometry.js'
import { products } from './game.js'

const skin = ['#f7b67d', '#ba724b', '#ffd098', '#985132', '#f6ad77', '#dc9069']
const hair = ['#513126', '#382638', '#a84a23', '#301d2b', '#ffbb4f', '#552d29']
const tops = ['#13b3ae', '#ff614c', '#9c6cd8', '#ffbf22', '#469be5', '#7ec743']
const dark = '#293248'
const white = '#fffcf2'

// Reuse baked parts for shoppers with the same look.
const templates = []
function model(parent, i) {
  const g = group(parent)
  shadow(g, 0, 0, 1.56, 1.22)
  const body = group(g)
  const c = tops[i],
    h = hair[i],
    s = skin[i]
  tube(body, 0, 0.98, 0, 0.36, 0.68, c, 0.83)
  tube(body, 0, 0.66, 0, 0.34, 0.19, dark)
  tube(body, 0, 1.32, 0, 0.18, 0.23, s)
  ball(body, 0, 1.72, 0, 0.94, 0.98, 0.88, s)
  ball(body, 0, 1.96, -0.069, 1.03, 0.69, 0.99, h)
  ball(body, 0, 1.69, -0.203, 0.98, 0.96, 0.65, h)
  ball(body, -0.19, 2.03, 0.24, 0.58, 0.31, 0.41, h).rotation.z = 0.32
  if (i === 2 || i === 4) {
    ball(body, 0, 2.17, -0.47, 0.57, 0.58, 0.55, h)
    ball(body, 0, 1.76, -0.52, 0.49, 0.74, 0.38, h)
  }
  if (i === 0 || i === 3) {
    ball(body, 0, 2.089, 0, 1.08, 0.63, 1.04, c)
    ball(body, 0, 2.02, 0.38, 1.01, 0.104, 0.81, c)
    ball(body, 0, 2.19, 0.42, 0.26, 0.26, 0.105, white)
    box(body, 0, 1.1, 0.31, 0.23, 0.13, 0.08, white)
  }
  for (const a of [-1, 1]) {
    ball(body, a * 0.44, 1.67, 0, 0.17, 0.22, 0.17, s)
    ball(body, a * 0.18, 1.72, 0.407, 0.097, 0.156, 0.069, dark)
    ball(body, a * 0.19, 1.75, 0.44, 0.035, 0.042, 0.022, white)
    ball(body, a * 0.276, 1.59, 0.345, 0.14, 0.066, 0.045, '#e7846c')
    ball(body, a * 0.047, 1.541, 0.404, 0.12, 0.032, 0.031, '#713837').rotation.z = 0.34 * a
  }
  bake(body, false)
  for (const a of [-1, 1]) {
    const leg = group(g, a * 0.177, 0.68, 0)
    tube(leg, 0, -0.264, 0, 0.128, 0.55, dark, 1.1, 8)
    box(leg, 0, -0.54, 0.07, 0.289, 0.245, 0.45, white, 0.09)
    box(leg, 0, -0.585, 0.074, 0.298, 0.085, 0.46, c, 0.04)
    bake(leg, false)
    const arm = group(g, a * 0.378, 1.22, 0)
    tube(arm, 0, -0.268, 0, 0.107, 0.48, s, 1, 8)
    ball(arm, 0, -0.52, 0, 0.258, 0.27, 0.258, s)
    ball(arm, 0, -0.09, 0, 0.307, 0.427, 0.338, c)
    bake(arm, false)
  }
  return g
}
export function actor(parent, i) {
  if (!templates[i]) templates[i] = model(group(parent), i).removeFromParent()
  const g = templates[i].clone()
  parent.add(g)
  return g
}
export function packet(parent, i) {
  const g = group(parent, 0, 1, 0.53)
  box(g, 0, 0, 0, 0.56, 0.56, 0.39, products[i].color, 0.06)
  ball(g, 0, 0, 0.2, 0.34, 0.32, 0.07, white)
  return bake(g, false)
}
export function pose(g, p, time) {
  const [, body, left, armL, right, armR, bag] = g.children
  const step = p.moving ? Math.sin(p.walk) * 0.57 : 0
  const hold = p.phase === 'carry' || p.phase === 'queue'
  const ground = Math.min(1, Math.max(0, p.z - 5.49)) * -0.44
  g.position.set(p.x, ground, p.z)
  g.rotation.y = p.angle
  body.position.y = 0.11 * Math.abs(step) + 0.018 * Math.sin(time * 4 + p.x)
  left.rotation.x = step
  right.rotation.x = -step
  armL.rotation.x = hold ? -1.26 : -step
  armR.rotation.x = hold ? -1.26 : step
  if (bag) bag.visible = hold
}
