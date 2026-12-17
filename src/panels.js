import { roles, shifts, tillFor, onDuty } from './staff.js'
import { icon } from './icons.js'
import {
  products,
  occupied,
  names,
  missions,
  needed,
  ready,
  report,
  checkTime,
  capacity,
  price,
  upgradeCost,
  canUpgrade,
  needsSample,
  sellError,
} from './game.js'
import { catalog, counterOf, minimumCash, storage, refund, renovating, wingCost } from './layout.js'
import { guide } from './tutorial.js'
export const money = (value) => (value < 0 ? '−' : '') + '₱' + Math.abs(value).toLocaleString('en-US')
export const button = (action, text, disabled = false, style = '') =>
  `<button data-action="${action}" class="${style}" ${disabled ? 'disabled' : ''}>${text}</button>`
export const meter = (n, max) =>
  `<div class="track"><i style="width:${max ? Math.min(n / max, 1) * 100 : 0}%"></i></div>`
const badge = (i) =>
  `<span class="badge" style="background:${products[i]?.color || '#19b7a9'}">${['D', 'C', 'A', '₱'][i]}</span>`
const wide = (a, t, c = 'blue', d = false) => button(a, t, d, 'wide ' + c)
const row = (a, b) => `<div class="line"><span>${a}</span><b>${b}</b></div>`
const tip = (t) => `<p>${t}</p>`
const card = (t, b) => `<article><h3>${t}</h3>${b}</article>`
function improve(s, i) {
  const l = s.upgrades[i],
    cost = upgradeCost(s, i),
    owned = i === 3 ? counterOf(s) : capacity(s, i)
  if (!owned) return wide('Build', 'Build first', 'plain')
  const desc =
    i === 3
      ? `Queue patience · +${Math.round((3.5 - checkTime(s)) * 15)}s`
      : `${capacity(s, i)} slots · ${money(price(s, i))} per sale`
  return (
    tip(desc) +
    (l < 3
      ? `<div class="actions"><span>${i === 3 ? 'More patience' : '+4 per shelf, +₱35'}</span>
    ${button('upgrade:' + i, s.level < l + 2 ? 'Level ' + (l + 2) : 'Upgrade ' + money(cost), !canUpgrade(s, i))}</div>`
      : tip('Fully upgraded'))
  )
}
function stock(s, i) {
  const n = s.stock[i],
    max = capacity(s, i),
    r = s.reserve[i]
  if (!max) return tip('In storage · ' + r) + wide('Build', 'Add a display', 'plain')
  return (
    tip(`On shelf <b>${n}/${max}</b> · In storage <b>${r}</b>`) +
    meter(n, max) +
    `<div class="actions">${button('refill:' + i, n === max ? 'Shelf full' : !r ? 'Visit B1' : 'Restock +' + Math.min(max - n, r), n === max)}${button('Shop', 'Order', false, 'plain')}</div>`
  )
}
function supply(s, i) {
  const cost = products[i].cost * 4,
    full = occupied(s) + 4 > storage(s)
  return `<div class="actions">${button('buy:' + i, '+4 for ' + money(cost), full || s.cash < cost)}
    ${button('gem:' + i, '+4 for ' + icon('gems') + ' 2', s.step !== 'done' || full || s.gems < 2, 'blue')}</div>`
}
function catalogPanel(s) {
  const locked = !renovating(s)
  const intro = locked
    ? 'Renovate after the last customer leaves.'
    : 'Tap a tile to preview. The arrow faces the customer. Pay only after placement.'
  let body = tip(guide(s)?.[1] || intro)
  if (!guide(s) && minimumCash(s))
    body += tip('Reserved to replace missing fixtures · ' + money(minimumCash(s)))
  if (!guide(s))
    body += `<div class="actions">${button('Owned', 'My furniture · ' + s.furniture.length, false, 'plain')}${button('Expand', s.expanded ? 'Expanded' : 'Expand • Lv 3', s.expanded, 'blue')}</div>`
  for (const [type, d] of Object.entries(catalog)) {
    if (guide(s) && s.step !== 'select:' + type) continue
    const info = d.slots
      ? d.slots + 4 * s.upgrades[d.item] + ' slots · ' + products[d.item].name
      : d.till
        ? '1 cashier · ' + (type === 'express' ? '5 items max' : 'standard speed')
        : d.storage
          ? '+' + d.storage + ' storage slots'
          : type === 'lamp'
            ? '1 tile · warm light'
            : '1 tile · decoration'
    const reason =
      s.level < d.level
        ? 'Level ' + d.level
        : d.till && tillFor(s, type)
          ? 'Owned'
          : locked
            ? 'Closed only'
            : ''
    const art = d.slots
      ? badge(d.item)
      : d.till
        ? icon('cash')
        : icon(d.storage ? 'inventory' : type === 'lamp' ? 'day' : 'smile')
    body += `<article class="listing"><div><h3>${art} ${d.name}</h3><p>${info}</p></div>
      ${wide('select:' + type, reason || money(d.price), '', !!reason || s.cash < d.price)}
      ${reason ? '<small>' + money(d.price) + '</small>' : ''}</article>`
  }
  return body
}
function reportPanel(s) {
  const d = report(s)
  return (
    `<section class="profit"><small>DAY ${s.day} · NET PROFIT</small><strong>${money(d.net)}</strong>
    <div>${d.served} served &nbsp; · &nbsp; ${d.lost} lost &nbsp; · &nbsp; ${d.satisfaction}% happy</div></section>` +
    card(
      'Trading',
      row('Sales', money(d.revenue)) +
        row('Cost of goods sold', money(d.cogs)) +
        row('Gross profit', money(d.gross)) +
        row('Rent & utilities', money(d.expenses)) +
        row('Wages', money(d.wages)) +
        row('Hiring fees', money(d.hiring)) +
        row('XP earned', '+' + d.xp),
    ) +
    card(
      'Cash movement',
      row('Starting balance', money(d.opening)) +
        row('Sales', money(d.revenue)) +
        row('Supplies', money(-d.supplies)) +
        row('Furniture, upgrades & expansion', money(-d.capital)) +
        row('Rent & utilities', money(-d.expenses)) +
        row('Payroll & hiring', money(-d.wages - d.hiring)) +
        row('Resale & mission rewards', money(d.resale + d.rewards)) +
        row('Net cash change', money(d.change)) +
        row('Current cash', money(s.cash)) +
        row('Gems spent', d.gemsSpent),
    ) +
    tip(
      'Profit counts the cost of items sold. Supply purchases and renovation spending are shown separately in cash movement.',
    ) +
    (s.status === 'report'
      ? '<div class="actions end-day">' +
        button('close', 'Renovate', false, 'plain') +
        button('sleep', 'End Day · 6 AM') +
        '</div>'
      : tip('Rent and utilities are charged after closing.'))
  )
}

export function panel(name, s, ctx) {
  let body = '',
    title = name
  const id = Number(name.split(':')[1])
  if (name === 'New' || name === 'Rename') {
    title = name === 'New' ? 'Name your shop' : 'Rename your shop'
    body =
      tip(
        name === 'New'
          ? 'Start at 6 AM with ₱15,000 and an empty shop.'
          : 'Your sign will update right away.',
      ) +
      '<label>Store name<input id="name" type="text" maxlength="22" autocomplete="off" placeholder="Happy Paws" /></label><p id="nameError"></p>' +
      (name === 'New' && ctx.existing
        ? tip('Your saved game will be replaced only after confirmation.')
        : '') +
      wide(name === 'New' ? 'create' : 'rename', name === 'New' ? 'Start building' : 'Save name', '')
  } else if (name === 'Overwrite') {
    title = 'Replace saved game?'
    body =
      tip(
        'Starting a new game replaces your current business and progress on this device. This cannot be undone.',
      ) +
      `<div class="actions">${button('close', 'Cancel', false, 'plain')}${button('replace', 'Replace save', false, 'red')}</div>`
  } else if (name === 'Team') {
    title = 'Employees'
    const clock = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
    body =
      tip(
        'Assign each hire to start work. Pay is charged on the first working shift each day. Tap shifts and breaks to change them.',
      ) +
      row('Available cash', money(s.cash)) +
      roles
        .map(([label, level, fee, wage], id) => {
          const e = s.staff.find((a) => a.id === id)
          const control = (a, t, disabled = false, style = 'blue') =>
            wide('staff:' + id + ':' + a, t, style, disabled)
          const heading = label + '<small>Lv ' + level + '</small>'
          if (!fee) return card(heading, tip('Future role'))
          let content = tip(money(fee) + ' hire · ' + money(wage) + ' / day')
          if (!e)
            return card(
              heading,
              content +
                control(
                  'hire',
                  s.level < level ? 'Level ' + level : 'Hire',
                  s.level < level || s.cash - fee < minimumCash(s),
                ),
            )
          const status = !e.job
            ? 'Unassigned'
            : !onDuty(s, e)
              ? 'Off duty / break'
              : !s.daily.paid.includes(id) && s.cash < wage
                ? 'Waiting for wages'
                : 'On duty'
          content += row(e.job || 'Standby', status)
          for (const job of id === 2 ? ['stock'] : ['till', 'express']) {
            const unavailable = job !== 'stock' && !tillFor(s, job)
            const taken = s.staff.some((a) => a !== e && a.job === job)
            content += control(
              e.job === job ? 'off' : job,
              e.job === job
                ? 'Unassign ' + job
                : unavailable
                  ? 'Build ' + job
                  : taken
                    ? 'Assigned elsewhere'
                    : 'Assign ' + job,
              e.job !== job && (taken || unavailable),
              e.job === job ? 'plain' : 'blue',
            )
          }
          return card(
            heading,
            content +
              control('shift', 'Shift ' + shifts[e.shift].map(clock).join(' – '), false, 'plain') +
              control('break', 'Break ' + clock(e.breakAt) + ' · 30 min', false, 'plain') +
              control('fire', 'Fire ' + label, false, 'red'),
          )
        })
        .join('')
  } else if (name === 'Settings') {
    body =
      card(
        'Build Your Own Business',
        tip(
          'Drag to pan. Pinch or scroll to zoom. Tap furniture to manage it. Place new fixtures before opening or after closing.',
        ) +
          tip(
            ctx.practice
              ? 'Tutorial practice · Your business is paused and safe.'
              : ctx.saved
                ? 'Automatic saving on this device.'
                : 'Storage unavailable. Keep this tab open.',
          ),
      ) + wide('graphics', 'Battery saver · ' + (ctx.eco ? 'On' : 'Off'), 'plain')
    if (ctx.playing && !ctx.practice)
      body +=
        wide('Rename', 'Rename store') +
        wide('Replay', 'Replay tutorial', 'plain') +
        wide('menu', 'Save & main menu', '') +
        wide('New', 'Reset with a new game', 'red')
    else if (ctx.practice) body += wide('finish', 'Return to my store', '')
    else body += wide('close', 'Back to menu', '')
  } else if (name === 'Replay') {
    title = 'Replay tutorial'
    body =
      tip(
        'Practice in a separate empty shop. Your business, clock and customers stay paused. Return at any time from Settings.',
      ) + wide('practice', 'Start practice', '')
  } else if (name === 'Build') body = catalogPanel(s)
  else if (name === 'Owned') {
    title = 'My furniture'
    body =
      s.furniture
        .map((f) => wide('fixture:' + f.id, catalog[f.type].name + ' · #' + f.id, 'plain'))
        .join('') || tip('Your floor is empty.')
    body += wide('Build', 'Furniture catalog')
  } else if (name === 'Expand') {
    title = 'East wing'
    body = card(
      '22 new floor tiles',
      tip('At level 3, unlock the two marked columns and a signature paw rug. Renovate while closed.') +
        wide(
          'expand',
          'Expand · ' + money(wingCost),
          '',
          !renovating(s) || s.expanded || s.level < 3 || s.cash < wingCost,
        ),
    )
  } else if (name.startsWith('fixture:') || name.startsWith('Sell:')) {
    const f = s.furniture.find((a) => a.id === id),
      d = catalog[f.type],
      i = d.till ? 3 : d.item
    if (name.startsWith('Sell:')) {
      title = 'Sell ' + d.name + '?'
      body =
        tip('Excess shelf stock returns to storage. Category upgrades stay unlocked.') +
        wide('sell:' + id, 'Sell for ' + money(refund(f)), 'red')
    } else {
      title = d.name
      if (i < 3) body += card('Inventory', stock(s, i))
      if (i !== undefined) body += card('Category upgrade · Tier ' + (s.upgrades[i] + 1), improve(s, i))
      if (d.storage) body += tip(occupied(s) + ' / ' + storage(s) + ' storage slots used')
      const error = sellError(s, f)
      body +=
        `<div class="actions">${button('move:' + id, 'Move / rotate', !renovating(s), 'blue')}${button('Sell:' + id, 'Sell ' + money(refund(f)), !!error, 'plain')}</div>` +
        (error ? tip(error) : '')
    }
  } else if (['Shop', 'Inventory', 'Upgrades'].includes(name)) {
    const help = {
      Shop: money(s.cash) + ' · ' + s.gems + ' gems. Delivery takes 15 active seconds. Receive in B1.',
      Inventory: 'Keep shelves stocked to keep customers happy.',
      Upgrades: 'Upgrade all displays of a category together. New tiers unlock at levels 2, 3 and 4.',
    }
    body = tip(guide(s)?.[1] || help[name])
    if (name !== 'Upgrades') body += row('Storage', occupied(s) + ' / ' + storage(s))
    if (needsSample(s) && name !== 'Upgrades') body += wide('sample', 'Free supplier sample · 2 units', '')
    for (const [i, text] of names.entries()) {
      if (name !== 'Upgrades' && i === 3) continue
      if (guide(s) && s.step !== (name === 'Shop' ? 'buy:' : 'refill:') + i) continue
      const tag =
        name === 'Shop'
          ? 'Stored · ' + s.reserve[i]
          : name === 'Upgrades'
            ? 'Tier ' + (s.upgrades[i] + 1)
            : money(price(s, i))
      body += card(
        badge(i) + text + '<small>' + tag + '</small>',
        name === 'Shop' ? supply(s, i) : name === 'Inventory' ? stock(s, i) : improve(s, i),
      )
    }
    if (name === 'Shop' && occupied(s) + 4 > storage(s))
      body += tip('Storage full. Restock from Inventory or build a storage rack.')
    if (name === 'Shop' && !guide(s)) body += wide('Inventory', 'Open inventory')
    if (name === 'Upgrades') body += wide('Expand', 'East wing · Level 3')
  } else if (name === 'Missions') {
    body = missions
      .map(([label, desc, key, n, cash, gems], i) =>
        card(
          icon('star') + label + '<small>' + Math.min(s[key], n) + ' / ' + n + '</small>',
          tip(desc) +
            meter(s[key], n) +
            `<div class="actions"><span>${icon('cash')}${money(cash)} ${icon('gems')}${gems}</span>${button('claim:' + i, s.claimed[i] ? 'Claimed' : 'Claim', !ready(s, i))}</div>`,
        ),
      )
      .join('')
  } else if (name === 'Gems') {
    body =
      card(
        icon('gems') + s.gems + ' gems',
        tip('Earn gems from missions and leveling up. Spend them on supplies in Shop.'),
      ) + wide('Missions', 'Missions')
  } else if (name === 'Stats') {
    title = 'Customer satisfaction'
    body =
      card(
        icon('smile') + s.satisfaction + '% happy',
        meter(s.satisfaction, 100) +
          tip('Each sale adds 2 points. An empty shelf costs 8 points. Happier customers visit more often.') +
          row('Total sales', s.sales) +
          row('Next level', s.xp + ' / ' + needed(s) + ' XP'),
      ) + wide('Report', 'Today’s report')
  } else if (name === 'Report') {
    title = s.status === 'report' ? 'Day complete' : 'Today’s business'
    body = reportPanel(s)
  }
  return { title, body }
}
