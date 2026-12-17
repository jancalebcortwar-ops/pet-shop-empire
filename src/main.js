import { jobs } from './jobs.js'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-900.css'
import './style.css'
import './business.css'
import { Simulation, initial, saveKey, products } from './game.js'
import { furnished, readSave } from './saves.js'
import { advance } from './tutorial.js'
import { counterOf } from './layout.js'
import { createWorld } from './world.js'
import { createUI } from './ui.js'

const loader = document.querySelector('#loader'),
  sheet = document.querySelector('#sheet')
const effects = document.querySelector('#effects')
async function start() {
  await document.fonts.load('900 20px Nunito')
  const state = initial()
  const ctx = { playing: false, saved: true, practice: false, existing: false, speed: 1, eco: false }
  let work, ui, game, previous, info
  function gesture(action) {
    if (ctx.playing && !sheet.open && advance(state, action)) changed()
  }
  const world = createWorld(
    document.querySelector('canvas'),
    (id) => ui.select(id),
    (x, z) => {
      if (
        !state.draft &&
        ctx.playing &&
        state.step === 'done' &&
        !document.body.classList.contains('working')
      ) {
        if (game.manual) work.close()
        world.walk(state, [x, z])
      }
      if (state.draft && !sheet.open && ctx.playing) {
        Object.assign(state.draft, { x, z })
        changed()
      }
    },
    gesture,
  )
  function save() {
    if (!ctx.playing || ctx.practice) return
    try {
      localStorage.setItem(saveKey, JSON.stringify(state))
      ctx.saved = true
      ctx.existing = true
    } catch {
      if (ctx.saved) ui.notify('Storage unavailable · Playing without autosave')
      ctx.saved = false
    }
  }
  function changed() {
    world.refresh(state)
    ui.update()
    save()
  }
  function float(x, y, z, text) {
    const [left, top] = world.project(x, y, z)
    const span = document.createElement('span')
    span.style.left = left + 'px'
    span.style.top = top + 'px'
    span.textContent = text
    effects.append(span)
    span.onanimationend = () => span.remove()
  }
  function event(type, n, p) {
    if (type === 'waiting') ui.notify('Shopper waiting · Tap Till')
    if (type === 'left') ui.notify('Shopper ran out of patience')
    if (type === 'report') work.close()
    if (type === 'sale') {
      const { x, z } = state.furniture.find((f) => f.type === p.lane) ?? counterOf(state)
      world.sparkle(x, z)
      float(x, 2.8, z, '+₱' + n + '  ·  +20 XP')
    } else if (type === 'empty') {
      float(p.x, 2.5, p.z, 'Sold out!')
      ui.notify(products[n].name + ' sold out · Restock in Inventory')
    } else if (type === 'level') ui.notify('Level ' + n + ' · +2 gems!')
    else if (type === 'closing') ui.notify('9 PM · Finishing the last visits')
    changed()
    if (type === 'report') ui.display('Report')
  }
  function load(next, playing = true) {
    work?.close()
    sheet.close()
    effects.replaceChildren()
    ctx.playing = playing
    ctx.speed = 1
    Object.assign(state, next)
    game = new Simulation(state, event)
    world.home(!playing)
    if (playing) {
      changed()
      if (state.status === 'report' && !state.draft) {
        world.render(game, 0, 0)
        ui.display('Report')
      }
    } else world.refresh(state)
  }
  function menu() {
    save()
    if (!ctx.saved && ctx.playing) {
      ui.notify('Unable to save · Keep playing in this tab')
      sheet.close()
      return
    }
    try {
      info = readSave(localStorage)
    } catch {
      info = { error: 'Save unreadable · New Game requires confirmation' }
    }
    ctx.existing = !!(info.state || info.error)
    const demo = furnished('Pet Shop')
    demo.minutes = 630
    demo.stock = [8, 8, 8]
    load(demo, false)
    ui.menu(info)
  }
  function finish() {
    ctx.practice = false
    load(previous)
    previous = null
    ui.notify('Practice complete · Your shop is restored')
  }
  ui = createUI(state, ctx, {
    changed,
    warehouse: () => {
      sheet.close()
      work.show('B1')
    },
    checkout: (f) => work.visit(f),
    menu,
    finish,
    home: () => world.home(),
    zoomHelp: world.zoomHelp,
    panHelp: world.panHelp,
    start: (name) => load(initial(name)),
    resume: () => {
      if (!info.state) return
      load(info.state)
      if (info.legacy) ui.notify('V0.1 progress imported · Original save kept')
    },
    graphics: () => {
      ctx.eco = !ctx.eco
      world.graphics(ctx.eco)
    },
    practice: () => {
      save()
      previous = structuredClone(state)
      ctx.practice = true
      load(initial('Practice Shop'))
    },
    purchase: (f) => {
      world.sparkle(f.x, f.z)
      float(f.x, 2, f.z, f.id ? 'Moved!' : 'Placed!')
    },
    open: () => {
      if (!game.open()) return
      if (ctx.practice) return finish()
      changed()
      ui.notify('Open for business · Closing at 9 PM')
    },
  })
  work = jobs(state, world, () => game, changed, ui)
  window.addEventListener('resize', () => {
    if (sheet.open) world.render(game, 0, 0)
  })
  menu()
  world.render(game, 0, 0)
  loader.classList.add('done')
  setTimeout(() => loader.remove(), 400)
  let last = performance.now(),
    time = 0,
    checkpoint = 0
  function frame(now) {
    requestAnimationFrame(frame)
    if (document.hidden || now - last < (ctx.eco || !ctx.playing ? 48 : 31)) return
    const dt = Math.min((now - last) / 1000, 0.35)
    time += dt
    last = now
    if (sheet.open) return
    if (ctx.playing) {
      let remaining = dt * ctx.speed
      while (remaining > 0) {
        game.update(Math.min(remaining, 0.05))
        remaining -= 0.05
      }
      work.draw()
      ui.clock()
      if (time - checkpoint > 4) {
        save()
        checkpoint = time
      }
    }
    world.render(game, time, dt)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save()
    last = performance.now()
  })
  window.addEventListener('pagehide', save)
  requestAnimationFrame(frame)
}

start().catch((error) => {
  console.error(error)
  loader.querySelector('.track')?.remove()
  loader.querySelector('p').textContent = 'Unable to load shop. Enable WebGL 2 and reload.'
})
