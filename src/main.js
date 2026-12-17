import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-900.css'
import './style.css'
import { Simulation, initial, restore, saveKey, products } from './game.js'
import { createWorld } from './world.js'
import { createUI } from './ui.js'

const loader = document.querySelector('#loader')
const canvas = document.querySelector('#world')
const effects = document.querySelector('#effects')
let state = initial(),
  saved = true,
  badSave = false
try {
  const json = localStorage.getItem(saveKey)
  if (json) state = restore(json)
} catch {
  badSave = true
}

function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(state))
    saved = true
  } catch {
    if (saved) ui.notify('Storage unavailable · Playing without autosave')
    saved = false
  }
}

function float(world, x, y, z, text) {
  const [left, top] = world.project(x, y, z)
  const span = document.createElement('span')
  span.style.left = left + 'px'
  span.style.top = top + 'px'
  span.textContent = text
  effects.append(span)
  span.onanimationend = () => span.remove()
}

async function start() {
  await document.fonts.load('900 20px Nunito')
  const world = createWorld(canvas, (i) => ui.select(i))
  function changed() {
    world.refresh(state)
    ui.update()
    save()
  }
  ui = createUI(state, {
    home: world.home,
    changed,
    saved: () => saved,
    reset() {
      Object.assign(state, initial())
      save()
      location.reload()
    },
  })
  const game = new Simulation(state, (event, n, p) => {
    if (event === 'sale') {
      world.sparkle()
      float(world, 3, 2.8, 1.8, '+₱' + n + '  ·  +20 XP')
    } else if (event === 'empty') {
      float(world, p.x, 2.5, p.z, 'Sold out!')
      ui.notify(products[n].name + ' sold out · Restock in Inventory')
    } else if (event === 'level') ui.notify('Level ' + n + ' · +2 gems!')
    changed()
  })
  changed()
  if (badSave && saved) ui.notify('Could not read save · New shop started')
  world.render(game, 0, 0)
  await new Promise((resolve) => setTimeout(resolve, Math.max(80, 1200 - performance.now())))
  loader.classList.add('done')
  setTimeout(() => loader.remove(), 400)

  let last = performance.now(),
    time = 0,
    checkpoint = 0
  function frame(now) {
    requestAnimationFrame(frame)
    if (document.hidden || now - last < 31) return
    const dt = Math.min((now - last) / 1000, 0.35)
    time += dt
    last = now
    // Small simulation steps keep waypoints and reservations stable on slower phones.
    let remaining = dt
    while (remaining > 0) {
      game.update(Math.min(remaining, 0.05))
      remaining -= 0.05
    }
    ui.clock()
    if (time - checkpoint > 5) {
      save()
      checkpoint = time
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

let ui
start().catch((error) => {
  console.error(error)
  loader.querySelector('.track').remove()
  loader.querySelector('p').textContent = 'Unable to open shop. Enable WebGL 2 and reload.'
})
