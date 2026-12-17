import * as T from 'three'
import { group, bake, tube } from './geometry.js'
import { shop, model, extension, signage, door } from './shop.js'
import { catalog, counterOf, offset as staffTile, previewError } from './layout.js'
import { slots, displayUnits } from './game.js'
import { town } from './town.js'
import { actor, packet, pose } from './people.js'

export function createWorld(canvas, select, tile, gesture) {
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
  shop(scene)
  const doors = [door(scene, -1), door(scene, 1)]
  const fixtures = new Map()
  let signs,
    wing,
    draft,
    signKey,
    wide,
    displayMenu = false
  const grid = new T.GridHelper(11, 11, 0x31778c, 0x31778c)
  grid.material.transparent = true
  grid.material.opacity = 0.58
  grid.position.y = 0.105
  const footprint = new T.Mesh(
    new T.BoxGeometry(1, 0.055, 1),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.8 }),
  )
  const arrow = new T.Mesh(new T.ConeGeometry(0.33, 0.62, 3), footprint.material)
  arrow.rotation.x = Math.PI / 2
  const marker = group(scene)
  marker.add(footprint, arrow)
  scene.add(grid)
  const lamp = new T.PointLight(0xffbc56, 0, 6, 1.6)
  scene.add(lamp)
  let burstX = 0,
    burstZ = 0
  const guideMarker = document.querySelector('#pointer')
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
    const shift = displayMenu && width >= 850 && width / height > 1.18 ? -view * 0.178 : 0
    camera.left = -view / 2 + shift
    camera.right = view / 2 + shift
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
  function home(menu = false) {
    displayMenu = menu
    center.set(0, 1.15, 0)
    zoom = 1
    resize()
  }
  home()
  window.addEventListener('resize', resize)
  canvas.addEventListener('webglcontextrestored', resize)

  function dispose(g) {
    if (!g) return
    g.removeFromParent()
    for (const mesh of g.children) {
      mesh.geometry.dispose()
      if (mesh.material.userData.label) {
        mesh.material.map.dispose()
        mesh.material.dispose()
      } else if (mesh.material.userData.preview) mesh.material.dispose()
    }
  }
  function refresh(s) {
    const open = s.status === 'open'
    if (signKey !== s.name + open) {
      dispose(signs)
      signs = signage(scene, s.name, open)
      signKey = s.name + open
    }
    if (wide !== s.expanded) {
      dispose(wing)
      wing = extension(scene, s.expanded)
      wide = s.expanded
    }
    for (const [id, g] of fixtures) {
      if (!s.furniture.some((f) => f.id === id)) {
        dispose(g)
        fixtures.delete(id)
      }
    }
    const units = displayUnits(s)
    for (const f of s.furniture) {
      const def = catalog[f.type],
        i = def.item
      let fraction = 0
      if (def.slots) {
        const n = slots(s, f)
        fraction = units.get(f.id) / n
      }
      const key = [f.type, fraction, s.upgrades[i ?? 3]].join()
      let g = fixtures.get(f.id)
      if (g?.name !== key) {
        dispose(g)
        g = model(scene, f, s, fraction)
        g.name = key
        g.userData.id = f.id
        fixtures.set(f.id, g)
      }
      g.position.set(f.x, 0.012, f.z)
      g.rotation.y = (f.r * Math.PI) / 2
      g.visible = f.id !== s.draft?.id
    }
    const f = s.draft
    grid.visible = marker.visible = !!f
    if (draft && draft.name !== f?.type) {
      dispose(draft)
      draft = null
    }
    if (f) {
      if (!draft) {
        draft = model(scene, f, s)
        draft.name = f.type
        for (const mesh of draft.children) {
          mesh.castShadow = false
          if (!mesh.material.transparent) {
            mesh.material = new T.MeshBasicMaterial({
              transparent: true,
              opacity: 0.62,
              depthWrite: false,
              depthTest: false,
            })
            mesh.material.userData.preview = true
            mesh.renderOrder = 3
          }
        }
      }
      draft.position.set(f.x, 0.13, f.z)
      draft.rotation.y = (f.r * Math.PI) / 2
      marker.position.set(f.x, 0.14, f.z)
      marker.rotation.y = draft.rotation.y
      footprint.scale.x = catalog[f.type].small ? 1 : 3
      arrow.position.z = catalog[f.type].till ? -1 : 1
      arrow.rotation.x = (arrow.position.z * Math.PI) / 2
      const tint = previewError(s) ? 0xff3344 : 0x12cf64
      footprint.material.color.set(tint)
      for (const m of draft.children) if (m.material.userData.preview) m.material.color.set(tint)
    }
    const bulb = s.furniture.find((f) => f.type === 'lamp')
    lamp.visible = !!bulb
    if (bulb) lamp.position.set(bulb.x, 1.65, bulb.z)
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
    if (displayMenu) {
      camera.position.x = center.x + offset.x + Math.sin(time * 0.33) * 2.2
      camera.lookAt(center)
    }
    if (draft) draft.position.y = 0.18 + Math.sin(time * 4.2) * 0.05
    const hour = (game.s.minutes % 1440) / 60
    const day = T.MathUtils.smoothstep(hour, 5, 7) * (1 - T.MathUtils.smoothstep(hour, 17, 20))
    bulbs.color.setRGB(1, 0.82 + day * 0.1, 0.36 + day * 0.21)
    sky.color.lerpColors(cool, warm, day)
    sky.intensity = 0.89 + day * 0.91
    sun.intensity = 0.16 + day * 2.04
    light.intensity = (1 - day) * 46
    lamp.intensity = 2 + (1 - day) * 8
    let open = false
    for (const [p, g] of characters) {
      if (p.done || !game.people.includes(p)) {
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
    const till = counterOf(game.s)
    cashier.visible = !!till && (['open', 'closing'].includes(game.s.status) || displayMenu)
    if (cashier.visible) {
      const [x, z] = staffTile(till)
      pose(cashier, { x, z, angle: Math.PI + (till.r * Math.PI) / 2 }, time)
    }
    const focus = game.s.furniture.find((f) => game.s.step === 'refill:' + catalog[f.type].item)
    guideMarker.hidden = !focus
    if (focus) {
      const [x, y] = project(focus.x, 3, focus.z)
      guideMarker.style.left = x + 'px'
      guideMarker.style.top = y + 'px'
    }
    cashier.children[3].rotation.x = game.queue.length ? -0.8 + Math.sin(time * 7) * 0.3 : 0
    doors.forEach((g, i) => {
      g.position.x = T.MathUtils.damp(g.position.x, -0.65 + (i ? 1 : -1) * (open ? 1.94 : 0.7), 12, dt)
    })
    if (burst >= 0) {
      burst += dt
      particles.forEach((c, i) => {
        c.visible = burst < 1
        c.position.set(
          burstX + Math.sin(i * 5) * burst,
          1.8 + burst * (7 + i * 0.12 - 8 * burst),
          burstZ + Math.cos(i * 5) * burst,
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
    if (draft) {
      const point = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3())
      if (point) tile(Math.round(point.x), Math.round(point.z))
      return
    }
    const hit = ray
      .intersectObjects([...fixtures.values(), signs], true)
      .find((h) => !h.object.material.transparent)
    if (hit) select(hit.object.parent.userData.id ?? 'sign')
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
    if (Math.abs(factor - 1) > 0.002) gesture('zoom')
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
      gesture('pan')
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
    graphics: (eco) => {
      pixelLimit = eco ? 1 : 1.75
      resize()
    },
    render,
    home,
    project,
    panHelp: () => {
      center.x += 0.75
      frame()
      gesture('pan')
    },
    zoomHelp: () => magnify(1.15),
    sparkle: (x, z) => {
      burstX = x
      burstZ = z
      burst = 0
    },
  }
}
