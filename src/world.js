import * as T from 'three'
import { group, bake, tube } from './geometry.js'
import { shop, counter, shelf, door } from './shop.js'
import { town } from './town.js'
import { actor, packet, pose } from './people.js'

export function createWorld(canvas, select) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  scene.background = new T.Color('#a0ce6e')
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 160)
  const center = new T.Vector3()
  const offset = new T.Vector3(29, 45, 46)
  const sky = new T.HemisphereLight(0xfff6ee, 0xffd3c2, 1.85)
  const sun = new T.DirectionalLight(0xffedd1, 2.12)
  sun.position.set(-6, 17, 6)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00045
  sun.shadow.normalBias = 0.021
  sun.shadow.radius = 4
  const light = new T.PointLight(0xffd699, 0, 13, 1.5)
  light.position.set(0, 6, 0)
  scene.add(sun, sky, light)
  const warm = new T.Color(0xfff6ee),
    cool = new T.Color(0x829fea)
  const bulbs = town(scene)
  const store = shop(scene)
  const doors = [door(scene, -1), door(scene, 1)]
  const fixtures = []
  const characters = new Map()
  const packets = [0, 1, 2].map((i) => packet(scene, i).removeFromParent())
  const cashier = actor(scene, 0)
  const ray = new T.Raycaster()
  const coin = group(scene)
  tube(coin, 0, 0, 0, 0.15, 0.061, '#ffa900', 1, 16)
  tube(coin, 0, 0.04, 0, 0.114, 0.02, '#fff05a', 1, 16)
  bake(coin, false).removeFromParent()
  const particles = Array.from({ length: 10 }, () => {
    const c = coin.clone()
    scene.add(c)
    c.visible = false
    return c
  })
  let burst = -1,
    zoom = 1,
    width,
    height,
    span
  let pixelLimit = 1.75,
    slowFrames = 0
  function frame() {
    const view = span / zoom
    camera.left = -view / 2
    camera.right = view / 2
    camera.top = (view * height) / width / 2
    camera.bottom = -camera.top
    camera.position.copy(center).add(offset)
    camera.lookAt(center)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    span = Math.max(16.45, (14.2 * width) / Math.max(height - 198, height * 0.6))
    renderer.setPixelRatio(Math.min(devicePixelRatio, pixelLimit, Math.sqrt(2000000 / (width * height))))
    renderer.setSize(width, height, false)
    frame()
    renderer.shadowMap.needsUpdate = true
  }
  function home() {
    center.set(0, 1.15, 0)
    zoom = 1
    resize()
  }
  home()
  window.addEventListener('resize', resize)
  canvas.addEventListener('webglcontextrestored', resize)

  function refresh(s) {
    for (let i = 0; i < 4; i++) {
      const key = [s.upgrades[i], s.stock[i]].join()
      const old = fixtures[i]
      if (old?.name === key) continue
      if (old) {
        old.removeFromParent()
        for (const mesh of old.children) {
          mesh.geometry.dispose()
          if (mesh.material.userData.label) {
            mesh.material.map.dispose()
            mesh.material.dispose()
          }
        }
      }
      const g = i === 3 ? counter(scene, s) : shelf(scene, i, s)
      g.name = key
      fixtures[i] = g
    }
    renderer.shadowMap.needsUpdate = true
  }

  function render(game, time, dt) {
    // Keep the HUD at native resolution even when the GPU needs a smaller scene buffer.
    slowFrames = dt > 0.06 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
    if (slowFrames >= 36 && renderer.getPixelRatio() > 1) {
      pixelLimit = Math.max(1, renderer.getPixelRatio() - 0.35)
      slowFrames = 0
      resize()
    }
    const hour = (game.s.minutes % 1440) / 60
    const day = T.MathUtils.smoothstep(hour, 5, 7) * (1 - T.MathUtils.smoothstep(hour, 17, 20))
    bulbs.color.setRGB(1, 0.82 + day * 0.1, 0.36 + day * 0.21)
    sky.color.lerpColors(cool, warm, day)
    sky.intensity = 0.89 + day * 0.91
    sun.intensity = 0.16 + day * 2.04
    light.intensity = (1 - day) * 46
    let open = false
    for (const [p, g] of characters) {
      if (p.done) {
        g.removeFromParent()
        characters.delete(p)
      }
    }
    for (const p of game.people) {
      if (!characters.has(p)) {
        const g = actor(scene, 1 + ((p.id - 1) % 5))
        g.add(packets[p.item].clone())
        characters.set(p, g)
      }
      pose(characters.get(p), p, time)
      if (Math.abs(p.z - 5.5) < 1.46 && Math.abs(p.x + 0.65) < 1.85) open = true
    }
    pose(cashier, { x: 2.84, z: 3, angle: 3.02 }, time)
    cashier.children[3].rotation.x = game.queue.length ? -0.8 + Math.sin(time * 7) * 0.3 : 0
    doors.forEach((g, i) => {
      g.position.x = T.MathUtils.damp(g.position.x, -0.65 + (i ? 1 : -1) * (open ? 1.94 : 0.7), 12, dt)
    })
    if (burst >= 0) {
      burst += dt
      particles.forEach((c, i) => {
        c.visible = burst < 1
        c.position.set(
          3 + Math.sin(i * 5) * burst,
          1.8 + burst * (7 + i * 0.12 - 8 * burst),
          1.6 + Math.cos(i * 5) * burst,
        )
        c.rotation.set(1.1 + i, burst * 10 + i, 0.5)
      })
      if (burst >= 1) burst = -1
    }
    renderer.render(scene, camera)
  }
  function project(x, y, z) {
    const p = new T.Vector3(x, y, z).project(camera)
    return [((p.x + 1) * width) / 2, ((1 - p.y) * height) / 2]
  }
  function pick(x, y) {
    ray.setFromCamera({ x: (2 * x) / width - 1, y: 1 - (2 * y) / height }, camera)
    const hit = ray.intersectObjects(fixtures, true).find((h) => !h.object.material.transparent)
    if (hit) return select(fixtures.indexOf(hit.object.parent))
    const point = ray.intersectObject(store).find((h) => !h.object.material.transparent)?.point
    if (point && point.x > 2.25 && point.z < -3) select(4)
  }
  const pointers = new Map()
  let tap = null
  const distance = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  function magnify(factor) {
    zoom = T.MathUtils.clamp(zoom * factor, 0.8, 2.65)
    frame()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    magnify(Math.exp(-e.deltaY * 0.001))
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    tap = pointers.size === 1 ? [e.clientX, e.clientY] : null
  }
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId)
    if (!prev) return
    const x = e.clientX,
      y = e.clientY
    if (tap && Math.hypot(x - tap[0], y - tap[1]) < 6) return
    tap = null
    if (pointers.size === 2) {
      const d = distance()
      pointers.set(e.pointerId, { x, y })
      if (d > 0) magnify(distance() / d)
    } else {
      const dx = ((x - prev.x) * span) / zoom / width,
        dy = ((y - prev.y) * span) / zoom / width
      const a = Math.atan2(offset.x, offset.z)
      const b = (dy * offset.length()) / offset.y
      center.x = T.MathUtils.clamp(center.x - dx * Math.cos(a) - b * Math.sin(a), -7, 7)
      center.z = T.MathUtils.clamp(center.z + dx * Math.sin(a) - b * Math.cos(a), -7, 7)
      pointers.set(e.pointerId, { x, y })
      frame()
    }
  }
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
  }
  canvas.onclick = () => {
    if (tap) pick(...tap)
    tap = null
  }
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId)
    tap = null
  }
  return {
    refresh,
    render,
    home,
    project,
    sparkle: () => {
      burst = 0
    },
  }
}
