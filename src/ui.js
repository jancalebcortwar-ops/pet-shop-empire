import {
  needsSample,
  sample,
  products,
  names,
  missions,
  claim,
  ready,
  upgradeCost,
  upgrade,
  price,
  needed,
  capacity,
  order,
  refill,
} from './game.js'
import { icon, defs } from './icons.js'

const $ = (selector) => document.querySelector(selector)
const money = (value) => '₱' + value.toLocaleString('en-US')
const panels = ['Shop', 'Inventory', 'Upgrades', 'Missions']
const button = (action, text, disabled = false, style = '') =>
  `<button data-action="${action}" class="${style}" ${disabled ? 'disabled' : ''}>${text}</button>`
const meter = (n, max) => `<div class="track"><i style="width:${Math.min(n / max, 1) * 100}%"></i></div>`
const badge = (i) =>
  `<span class="badge" style="background:${products[i]?.color || '#19b7a9'}">${['D', 'C', 'A', '₱'][i]}</span>`

export function createUI(s, actions) {
  const sheet = $('#sheet'),
    toast = $('#toast')
  let screen = '',
    timer
  $('#hud').innerHTML =
    defs +
    `
    <div class="row top">
      <div id="rank"><div>${icon('level')}<b id="level"></b></div><span id="xp"></span></div>
      <button class="balance" data-action="Shop" aria-label="Cash and supply shop">${icon('cash')}<b id="cash"></b><i>+</i></button>
      <button class="balance" data-action="Gems" aria-label="Gem rewards">${icon('gems')}<b id="gems"></b><i>+</i></button>
    </div>
    <div class="row secondary">
      <div class="chip" id="clock"></div>
      <button class="chip" data-action="Stats" aria-label="Customer satisfaction">${icon('smile')}<b id="rating"></b></button>
      <button class="round" data-action="Settings" aria-label="Settings">${icon('settings')}</button>
    </div>
    <button class="round" id="home" data-action="home" aria-label="Center camera">${icon('home')}</button>`
  $('#dock').innerHTML = `<button class="objective" data-action="Missions"></button>
    <div class="row tiles">${panels.map((title) => button(title, icon(title.toLowerCase()) + title + '<i></i>')).join('')}</div>`

  function notify(text) {
    clearTimeout(timer)
    toast.textContent = text
    toast.classList.add('show')
    timer = setTimeout(() => toast.classList.remove('show'), 2450)
  }
  let minute = -1
  function clock() {
    if (minute === s.minutes) return
    minute = s.minutes
    const h = Math.floor(minute / 60) % 24
    $('#clock').innerHTML =
      `${icon(h >= 6 && h < 19 ? 'day' : 'night')}Day ${1 + Math.floor(minute / 1440)} <span></span>
    ${String(h).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
  }

  function update() {
    $('#level').textContent = s.level
    $('#cash').classList.toggle('compact', s.cash >= 10000)
    $('#cash').textContent =
      s.cash < 100000 ? money(s.cash) : '₱' + Intl.NumberFormat('en', { notation: 'compact' }).format(s.cash)
    $('#gems').textContent = s.gems
    $('#xp').innerHTML = meter(s.xp, needed(s)) + `${s.xp}/${needed(s)} XP`
    $('#rating').textContent = s.satisfaction + '%'
    const claimable = missions.findIndex((_, i) => ready(s, i))
    const m = claimable >= 0 ? claimable : s.claimed.indexOf(false)
    const goal = $('.objective')
    goal.hidden = m < 0
    if (m >= 0) {
      const [title, , key, n] = missions[m]
      goal.innerHTML =
        icon('star') + title + `<b>${claimable >= 0 ? 'Claim!' : s[key] + ' / ' + n}</b>` + icon('arrow')
      goal.classList.toggle('available', claimable >= 0)
    }
    if (needsSample(s)) {
      goal.hidden = false
      goal.innerHTML = icon('inventory') + 'Free stock available' + icon('arrow')
    }
    goal.dataset.action = needsSample(s) ? 'Shop' : 'Missions'
    $('.tiles [data-action="Missions"]').classList.toggle('alert', claimable >= 0)
    $('.tiles [data-action="Inventory"]').classList.toggle(
      'alert',
      s.stock.some((n) => n <= 2),
    )
    clock()
    if (sheet.open) display(screen, true)
  }

  function supply(i) {
    const cost = products[i].cost * 4
    return `<div class="actions">
      ${button('buy:' + i, '+4 for ' + money(cost), s.cash < cost)}
      ${button('gem:' + i, '+4 for ' + icon('gems') + ' 2', s.gems < 2, 'blue')}
      </div>`
  }
  function stock(i) {
    const n = s.stock[i],
      max = capacity(s, i),
      r = s.reserve[i]
    return `<p>On shelf <b>${n}/${max}</b> · In stockroom <b>${r}</b></p>${meter(n, max)}
    <div class="actions">${button('refill:' + i, n === max ? 'Shelf full' : r === 0 ? 'No supplies' : 'Restock +' + Math.min(max - n, r), !r || n === max)}
    ${button('Shop', 'Order', false, 'plain')}</div>`
  }
  function improve(i) {
    const l = s.upgrades[i],
      cost = upgradeCost(s, i)
    const desc =
      i === 3
        ? `Checkout time · ${3.5 - 0.75 * l}s`
        : `${capacity(s, i)} slots · ${money(price(s, i))} per sale`
    return `<p>${desc}</p>${
      l < 3
        ? `<div class="actions"><span>${i === 3 ? '0.75s faster' : '+4 slots, +₱35'}</span>
    ${button('upgrade:' + i, 'Upgrade ' + money(cost), s.cash < cost)}</div>`
        : '<p>Fully upgraded</p>'
    }`
  }

  function display(name, refresh = false) {
    screen = name
    let body = '',
      title = name
    const idx = Number(name.split(':')[1])
    if (panels.includes(name) && name !== 'Missions') {
      const help = {
        Shop:
          money(s.cash) + ' · ' + s.gems + ' gems. Order supplies here, then refill shelves in Inventory.',
        Inventory: 'Keep shelves full so customers can find their favorite products.',
        Upgrades: 'Improve your fixtures to earn more per sale or speed up the queue.',
      }
      body =
        '<p>' +
        help[name] +
        '</p>' +
        names
          .slice(0, name === 'Upgrades' ? 4 : 3)
          .map(
            (text, i) =>
              `<article><h3>${badge(i)}${text}<small>${name === 'Shop' ? 'In reserve · ' + s.reserve[i] : name === 'Upgrades' ? 'Tier ' + (s.upgrades[i] + 1) : money(price(s, i))}</small></h3>
        ${name === 'Shop' ? supply(i) : name === 'Inventory' ? stock(i) : improve(i)}</article>`,
          )
          .join('')
      if (name === 'Shop' && needsSample(s))
        body = button('sample', 'Free supplier sample · 2 dog food', false, 'wide') + body
      if (name === 'Shop') body += button('Inventory', 'Open inventory', false, 'wide blue')
    } else if (name === 'Missions') {
      body = missions
        .map(
          ([label, desc, key, n, cash, gems], i) =>
            `<article><h3>${icon('star')}${label}<small>${Math.min(s[key], n)} / ${n}</small></h3>
        <p>${desc}</p>${meter(s[key], n)}
        <div class="actions"><span>${icon('cash')}${money(cash)} ${icon('gems')}${gems}</span>
        ${button('claim:' + i, s.claimed[i] ? 'Claimed' : 'Claim', !ready(s, i))}</div></article>`,
        )
        .join('')
    } else if (name === 'Gems') {
      title = 'Gems'
      body = `<article><h3>${icon('gems')}${s.gems} gems</h3><p>Complete missions for gems. Each level also earns you 2 gems. Spend them on supplies in the shop.</p></article>
        <div class="actions">${button('Missions', 'Missions')}${button('Shop', 'Shop', false, 'blue')}</div>`
    } else if (name === 'Stats') {
      title = 'Customer satisfaction'
      body = `<article><h3>${icon('smile')}${s.satisfaction}% happy</h3>${meter(s.satisfaction, 100)}
        <p>Each sale adds 2 points. An empty shelf costs 8 points. Happier customers visit more often.</p>
        <p>Sales to date · ${s.sales}</p></article>${button('Inventory', 'Manage stock', false, 'wide')}`
    } else if (name === 'Settings') {
      body = `<article><h3>Pet Shop Empire</h3><p>Business Simulator · V0.1</p>
        <p>Tap shelves and the register to manage them. Drag to pan and pinch or scroll to zoom.</p>
        <p>Customers shop automatically. Order supplies in Shop, then use Inventory to refill displays.</p>
        <p>${actions.saved() ? 'Progress saves automatically on this device.' : 'Storage unavailable. Progress may be lost.'}</p></article>
        ${button('Reset', 'Reset game', false, 'wide red')}`
    } else if (name === 'Reset') {
      title = 'Reset game?'
      body = `<p>This erases your cash, inventory, upgrades and progress on this device. This cannot be undone.</p>
        <div class="actions">${button('close', 'Cancel', false, 'plain')}${button('reset', 'Erase progress', false, 'red')}</div>`
    } else if (name.startsWith('fixture:')) {
      title = names[idx]
      body =
        (idx !== 3 ? `<article><h3>Inventory</h3>${stock(idx)}</article>` : '') +
        `<article><h3>Fixture upgrade <small>Tier ${s.upgrades[idx] + 1}</small></h3>${improve(idx)}</article>`
    }
    const pos = refresh ? sheet.scrollTop : 0
    const active = refresh ? document.activeElement?.dataset.action : null
    sheet.innerHTML = `<div class="heading"><h2>${title}</h2><button data-action="close" aria-label="Close">${icon('close')}</button></div>${body}`
    if (!sheet.open) sheet.showModal()
    sheet.scrollTop = pos
    if (active) sheet.querySelector('[data-action="' + active + '"]')?.focus({ preventScroll: true })
  }
  document.addEventListener('click', (e) => {
    if (e.target === sheet) {
      const rect = sheet.getBoundingClientRect()
      if (e.clientY < rect.top || e.clientX < rect.left || e.clientX > rect.right || e.clientY > rect.bottom)
        sheet.close()
    }
    const value = e.target.closest('button')?.dataset.action
    if (!value) return
    const [action, num] = value.split(':')
    const i = Number(num)
    let message = ''
    switch (action) {
      case 'home':
        return actions.home()
      case 'close':
        return sheet.close()
      case 'reset':
        return actions.reset()
      case 'sample':
        if (sample(s)) message = '2 dog food added · Restock in Inventory'
        break
      case 'buy':
      case 'gem':
        if (order(s, i, action === 'gem')) message = '+4 ' + products[i].name.toLowerCase() + ' in stockroom'
        break
      case 'refill': {
        const n = refill(s, i)
        if (n) message = 'Restocked ' + n + ' items'
        break
      }
      case 'upgrade':
        if (upgrade(s, i)) message = names[i] + ' upgraded!'
        break
      case 'claim':
        if (claim(s, i)) message = '+' + money(missions[i][4]) + ' · +' + missions[i][5] + ' gems'
        break
      default:
        return display(value)
    }
    if (message) {
      actions.changed()
      // A modal sits above all other elements, including the toast.
      if (sheet.open) {
        const feedback = document.createElement('div')
        feedback.className = 'feedback'
        feedback.textContent = message
        sheet.querySelector('.heading').append(feedback)
        setTimeout(() => feedback.remove(), 1600)
      }
    }
  })
  update()
  return { update, clock, notify, select: (i) => display(i === 4 ? 'Inventory' : 'fixture:' + i) }
}
