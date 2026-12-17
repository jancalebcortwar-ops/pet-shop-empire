import { manage } from './staff.js'
import {
  products,
  missions,
  ready,
  needed,
  order,
  refill,
  claim,
  sample,
  upgrade,
  begin,
  rotate,
  cancel,
  place,
  sell,
  expand,
  morning,
  sleep,
  openError,
  needsSample,
  openTime,
} from './game.js'
import { catalog, previewError, suggest } from './layout.js'
import { advance, guide, steps } from './tutorial.js'
import { validName } from './saves.js'
import { icon, defs } from './icons.js'
import { panel, button, meter, money } from './panels.js'
const $ = (selector) => document.querySelector(selector)
const tiles = ['Build', 'Shop', 'Inventory', 'Upgrades', 'Missions']

export function createUI(s, ctx, actions) {
  const sheet = $('#sheet'),
    toast = $('#toast')
  let screen = '',
    timer,
    chosen = ''
  document.body.insertAdjacentHTML('beforeend', defs)
  $('.options').insertAdjacentHTML('afterbegin', icon('settings'))
  $('#hud').innerHTML = `<div class="row top">
      <div id="rank"><div>${icon('level')}<b id="level"></b></div><span id="xp"></span></div>
      <button class="balance" data-action="Shop" aria-label="Cash and supply shop">${icon('cash')}<b id="cash"></b><i>+</i></button>
      <button class="balance" data-action="Gems" aria-label="Gem rewards">${icon('gems')}<b id="gems"></b><i>+</i></button>
    </div>
    <div class="row secondary">
      <div class="chip" id="clock"></div>
      <button class="chip" data-action="Stats" aria-label="Customer satisfaction">${icon('smile')}<b id="rating"></b></button>
      <button class="round" data-action="Settings" aria-label="Settings">${icon('settings')}</button>
    </div>
    <button class="round" id="home" data-action="home" aria-label="Center camera">${icon('home')}</button>
    <div id="hours"></div><button id="team" class="chip" data-action="Team">Team</button>`
  $('#dock').innerHTML = `<div id="guide"></div><div id="tools"></div>
    <button class="objective" data-action="Missions"></button>
    <div class="row tiles">${tiles.map((t) => button(t, icon(t.toLowerCase()) + t + '<i></i>')).join('')}</div>`

  function notify(text) {
    clearTimeout(timer)
    toast.textContent = text
    toast.classList.add('show')
    timer = setTimeout(() => toast.classList.remove('show'), 2200)
  }
  function menu(info) {
    sheet.close()
    document.body.classList.add('menu')
    $('.continue').disabled = !info.state
    $('#saveInfo').textContent =
      info.error ||
      (!info.state
        ? 'No saved shop yet'
        : (info.legacy ? 'V0.1 save found · ' : '') + info.state.name + ' · Day ' + info.state.day)
  }
  function highlight(root, action) {
    if (!action) return
    root.querySelector('[data-action="' + action + '"]')?.classList.add('glow')
  }
  let minute = -1,
    hoursKey
  function clock(force = false) {
    if (minute === s.minutes && !force) return
    minute = s.minutes
    const h = Math.floor(minute / 60)
    $('#clock').innerHTML = `${icon(h >= 6 && h < 19 ? 'day' : 'night')}Day ${s.day} <span></span>
      ${String(h).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
    const prep = s.status === 'closed' && minute < openTime
    const [a, text] = {
      closed: prep ? ['morning', '6–8 AM · Skip prep'] : ['open', 'Open shop'],
      open: ['Report', 'Open · Report'],
      closing: ['Report', 'Closing…'],
      report: ['Report', 'Report · Sleep'],
    }[s.status]
    const paused = !!guide(s) || s.draft || s.status === 'report'
    const key = [a, s.status, ctx.speed, s.step, !!s.draft].join()
    if (hoursKey === key) return
    hoursKey = key
    $('#hours').innerHTML =
      button(a, text, !!s.draft, 'status ' + s.status) +
      (!paused ? button('speed', ctx.speed + '×', false, 'speed') : '')
    if (s.step === a) highlight($('#hours'), a)
  }
  function update() {
    document.body.classList.remove('menu')
    $('#level').textContent = s.level
    $('#cash').classList.toggle('compact', s.cash >= 10000)
    $('#cash').textContent =
      s.cash < 100000 ? money(s.cash) : '₱' + Intl.NumberFormat('en', { notation: 'compact' }).format(s.cash)
    $('#gems').textContent = s.gems
    $('#xp').innerHTML = meter(s.xp, needed(s)) + `${s.xp}/${needed(s)} XP`
    $('#rating').textContent = s.satisfaction + '%'
    const claimable = missions.findIndex((_, i) => ready(s, i))
    const m = claimable >= 0 ? claimable : s.claimed.indexOf(false)
    const task = guide(s)
    const goal = $('.objective')
    goal.hidden = !!task || !!s.draft || (m < 0 && !needsSample(s))
    if (m >= 0) {
      const [title, , key, n] = missions[m]
      goal.innerHTML =
        icon('star') + title + `<b>${claimable >= 0 ? 'Claim!' : s[key] + ' / ' + n}</b>` + icon('arrow')
      goal.classList.toggle('available', claimable >= 0)
    }
    if (needsSample(s)) goal.innerHTML = icon('inventory') + 'Free stock available' + icon('arrow')
    goal.dataset.action = needsSample(s) ? 'Shop' : 'Missions'
    $('.tiles [data-action="Missions"]').classList.toggle('alert', claimable >= 0)
    $('.tiles [data-action="Inventory"]').classList.toggle(
      'alert',
      s.stock.some((n, i) => n <= 2 && s.furniture.some((f) => catalog[f.type].item === i)),
    )
    $('.tiles').hidden = !!s.draft
    $('#tools').hidden = !s.draft
    $('#guide').hidden = !task
    $('#dock')
      .querySelectorAll('.glow')
      .forEach((el) => el.classList.remove('glow'))
    if (s.draft) {
      const f = s.draft,
        error = previewError(s, f)
      $('#tools').innerHTML =
        `<div class="hint ${error ? 'bad' : ''}">${error || catalog[f.type].name + (f.id ? ' · Move' : ' · ' + money(catalog[f.type].price))}</div>
        <div class="actions">${button('cancel', 'Cancel', false, 'plain')}${button('suggest', 'Suggest', false, 'blue')}${button('rotate', 'Rotate', false, 'blue')}${button('place', 'Place', !!error || s.step === 'rotate')}</div>`
    }
    if (task) {
      const [, tip, a, label] = task
      const showAction = !s.draft && !tiles.includes(a) && !['morning', 'open'].includes(a)
      $('#guide').innerHTML =
        `<div><small>${ctx.practice ? 'PRACTICE' : 'FIRST DAY'} · ${steps.indexOf(task) + 1} / ${steps.length}</small>${tip}</div>${showAction ? button(a, label) : ''}`
      highlight($('#dock'), a)
    }
    clock(true)
  }
  function display(name, refresh = false) {
    screen = name
    const { title, body } = panel(name, s, ctx)
    const pos = refresh ? sheet.scrollTop : 0
    sheet.innerHTML = `<div class="heading"><h2>${title}</h2><button data-action="close" aria-label="Close">${icon('close')}</button></div>${body}`
    if ($('#name')) $('#name').value = name === 'Rename' ? s.name : ''
    if (!sheet.open) sheet.showModal()
    sheet.scrollTop = pos
    if (ctx.playing && guide(s)) highlight(sheet, s.step)
  }
  function select(id) {
    if (!ctx.playing || sheet.open) return
    if (id === 'sign') {
      if (s.step === 'open' || (s.status === 'closed' && s.minutes >= openTime)) return handle('open')
      return handle(s.status === 'closed' ? 'morning' : 'Report')
    }
    if (guide(s)) return handle(guide(s)[2])
    const f = s.furniture.find((a) => a.id === id)
    if (f && catalog[f.type].till && ['open', 'closing'].includes(s.status)) return actions.checkout(f)
    display('fixture:' + id)
  }
  function feedback(message) {
    if (!sheet.open) return notify(message)
    const el = document.createElement('div')
    el.className = 'feedback'
    el.textContent = message
    sheet.querySelector('.heading').append(el)
    setTimeout(() => el.remove(), 1700)
  }
  function handle(value) {
    const [action, num] = value.split(':'),
      i = Number(num)
    const task = ctx.playing && guide(s)
    if (action === 'Team' && s.step === 'done') return display('Team')
    if (action === 'staff') {
      if (!manage(s, i, value.split(':')[2])) return feedback('Assignment unavailable')
      actions.changed()
      return display('Team', true)
    }
    if (action === 'close') return sheet.close()
    if (action === 'Settings' || action === 'New' || action === 'Rename' || action === 'Replay')
      return display(action)
    if (action === 'Continue') return actions.resume()
    if (action === 'menu') return actions.menu()
    if (action === 'practice') return actions.practice()
    if (action === 'finish') return actions.finish()
    if (action === 'graphics') {
      actions.graphics()
      return display('Settings')
    }
    if (action === 'create' || action === 'rename') {
      chosen = $('#name').value.trim()
      if (!validName(chosen)) {
        $('#nameError').textContent = 'Enter a name with 1–22 characters.'
        return
      }
      if (action === 'create') return ctx.existing ? display('Overwrite') : actions.start(chosen)
      s.name = chosen
      sheet.close()
      actions.changed()
      return notify('Sign updated')
    }
    if (action === 'replace') return actions.start(chosen)
    if (action === 'home') return actions.home()
    if (action === 'panHelp' || action === 'zoomHelp') return actions[action]()
    if (action === 'speed') {
      ctx.speed = ctx.speed === 1 ? 4 : 1
      return clock(true)
    }
    if (action === 'cancel') {
      cancel(s)
      return actions.changed()
    }
    if (action === 'suggest' && s.draft) {
      s.draft = suggest(s, s.draft)
      actions.home()
      return actions.changed()
    }
    if (action === 'rotate') {
      rotate(s)
      return actions.changed()
    }
    if (action === 'place') {
      const f = s.draft
      if (place(s)) {
        actions.changed()
        actions.purchase(f)
      }
      return
    }
    if (task && value !== task[2] && value !== s.step)
      return notify('Follow the highlighted step to continue')
    let message = ''
    switch (action) {
      case 'welcome':
        advance(s, 'welcome')
        return actions.changed()
      case 'select':
      case 'move': {
        const f = s.furniture.find((a) => a.id === i)
        if (begin(s, action === 'move' ? f.type : num, action === 'move' ? i : 0)) {
          sheet.close()
          actions.home()
          actions.changed()
        } else feedback('Cannot place this fixture yet')
        return
      }
      case 'sell':
        if (sell(s, i)) {
          sheet.close()
          message = 'Furniture sold'
        }
        break
      case 'expand':
        if (expand(s)) {
          sheet.close()
          message = 'East wing unlocked · 22 new tiles'
        }
        break
      case 'morning':
        if (morning(s)) return actions.changed()
        return
      case 'open':
        if (openError(s)) return notify(openError(s))
        return actions.open()
      case 'sleep':
        if (sleep(s)) {
          sheet.close()
          ctx.speed = 1
          message = 'Good morning · Day ' + s.day
        }
        break
      case 'sample':
        if (sample(s)) message = '2 free samples on display'
        break
      case 'buy':
      case 'gem':
        if (order(s, i, action === 'gem')) message = '+4 ' + products[i].name.toLowerCase() + ' ordered · 15s'
        break
      case 'refill':
        return actions.warehouse()
      case 'upgrade':
        if (upgrade(s, i)) message = 'Upgrade complete!'
        break
      case 'claim':
        if (claim(s, i)) message = '+' + money(missions[i][4]) + ' · +' + missions[i][5] + ' gems'
        break
      default:
        return display(value)
    }
    if (!message) return feedback('Keep funds for a register and display')
    actions.changed()
    if (task) {
      if (guide(s)?.[2] === screen) display(screen)
      else sheet.close()
    } else if (sheet.open) display(screen, true)
    feedback(message)
  }
  document.addEventListener('click', (e) => {
    if (e.target === sheet) {
      const r = sheet.getBoundingClientRect()
      if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom)
        sheet.close()
    }
    const value = e.target.closest('button')?.dataset.action
    if (value) handle(value)
  })
  return { update, clock, notify, menu, select, display }
}
