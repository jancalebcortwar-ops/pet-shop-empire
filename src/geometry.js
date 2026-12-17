import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
export const glass = new T.MeshStandardMaterial({
  color: 0x92edfa,
  transparent: true,
  opacity: 0.25,
  depthWrite: false,
  roughness: 0.22,
})
const cache = new Map()
function shape(key, make) {
  if (!cache.has(key)) {
    const g = make()
    cache.set(key, g.index ? g.toNonIndexed() : g)
  }
  return cache.get(key)
}
export function group(parent, x = 0, y = 0, z = 0, yaw = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  g.rotation.y = yaw
  return g
}
function part(parent, geo, x, y, z, w, h, d, color) {
  const mesh = new T.Mesh(geo, color.isMaterial ? color : paint)
  if (!color.isMaterial) mesh.tint = new T.Color(color)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  parent.add(mesh)
  return mesh
}
export function box(g, x, y, z, w, h, d, color, radius = 0) {
  if (radius) {
    const geo = shape([w, h, d, radius].join(), () => new RoundedBoxGeometry(w, h, d, 1, radius))
    return part(g, geo, x, y, z, 1, 1, 1, color)
  }
  return part(
    g,
    shape('box', () => new T.BoxGeometry()),
    x,
    y,
    z,
    w,
    h,
    d,
    color,
  )
}
export function ball(g, x, y, z, w, h, d, color) {
  return part(
    g,
    shape('ball', () => new T.SphereGeometry(0.5, 12, 8)),
    x,
    y,
    z,
    w,
    h,
    d,
    color,
  )
}
export function tube(g, x, y, z, r, h, color, top = 1, sides = 12) {
  const geo = shape('c' + top + ':' + sides, () => new T.CylinderGeometry(top, 1, 1, sides))
  return part(g, geo, x, y, z, r, h, r, color)
}

export function texture(draw, w = 512, h = 128) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const shade = new T.MeshBasicMaterial({
  map: texture(
    (ctx) => {
      const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      gradient.addColorStop(0, 'rgba(58,26,38,0.47)')
      gradient.addColorStop(0.55, 'rgba(58,26,38,0.23)')
      gradient.addColorStop(1, 'rgba(58,26,38,0)')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 128, 128)
    },
    128,
    128,
  ),
  transparent: true,
  depthWrite: false,
})
export function shadow(g, x, z, w, d, y = 0.012) {
  const mesh = new T.Mesh(
    shape('plane', () => new T.PlaneGeometry()),
    shade,
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.scale.set(w, d, 1)
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}
export function label(g, x, y, z, w, h, text, color = '#fff9df') {
  const map = texture(
    (ctx, W, H) => {
      ctx.font = '900 104px Nunito, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#38233455'
      ctx.fillText(text, W / 2, H / 2 + 9, W)
      ctx.fillStyle = color
      ctx.fillText(text, W / 2, H / 2 + 2, W)
    },
    Math.round((128 * w) / h),
  )
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  mat.userData.label = true
  const mesh = new T.Mesh(
    shape('plane', () => new T.PlaneGeometry()),
    mat,
  )
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, 1)
  g.add(mesh)
}

// Bake local transforms and per-part colors so a fixture or limb takes one draw call.
export function bake(root, cast = true) {
  const batches = new Map()
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  root.traverse((m) => {
    if (!m.isMesh) return
    const geo = m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld))
    if (m.tint) {
      const colors = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) m.tint.toArray(colors, i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    }
    if (!batches.has(m.material)) batches.set(m.material, [])
    batches.get(m.material).push(geo)
  })
  root.clear()
  for (const [material, parts] of batches) {
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    mesh.receiveShadow = mesh.castShadow = material === paint
    mesh.castShadow &&= cast
    root.add(mesh)
  }
  return root
}
