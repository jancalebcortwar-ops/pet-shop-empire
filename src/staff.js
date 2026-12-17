import { catalog, entrance, offset, directions, service, minimumCash } from './layout.js'

export const roles = [
  ['Cashier', 3, 750, 180],
  ['Second cashier', 5, 1100, 220],
  ['Stocker', 8, 1500, 250],
  ['Stock clerk', 10],
  ['Janitor', 12],
  ['Security guard', 13],
  ['Manager', 15],
]
export const shifts = [
  [480, 1260],
  [480, 900],
  [840, 1260],
]
export const tillFor = (s, lane) => s.furniture.find((f) => f.type === lane)
export function onDuty(s, e) {
  if (!e.job || !['open', 'closing'].includes(s.status)) return false
  const [start, end] = shifts[e.shift]
  return (
    s.minutes >= start &&
    (s.minutes < end || end === 1260) &&
    !(s.minutes >= e.breakAt && s.minutes < e.breakAt + 30) &&
    (e.job === 'stock' || !!tillFor(s, e.job))
  )
}
export function resetWorker(s, e) {
  if (e.box) {
    s.reserve[e.box.i] += e.box.n
    s.paidReserve[e.box.i] += e.box.paid
  }
  Object.assign(e, {
    box: null,
    stage: 'off',
    route: [],
    x: -1,
    z: 5,
    angle: Math.PI,
    walk: 0,
    timer: 0,
    moving: false,
    target: null,
  })
}
export function manage(s, id, action) {
  if (!Number.isInteger(id) || id < 0 || id > 2 || s.step !== 'done') return false
  const e = s.staff.find((a) => a.id === id)
  if (action === 'hire') {
    const [, level, fee] = roles[id]
    if (e || s.level < level || s.cash - fee < minimumCash(s)) return false
    const worker = { id, job: '', shift: 0, breakAt: 720 + id * 60 }
    resetWorker(s, worker)
    s.staff.push(worker)
    s.cash -= fee
    s.daily.hiring += fee
    return true
  }
  if (!e) return false
  if (action === 'shift') {
    e.shift = (e.shift + 1) % shifts.length
    e.breakAt = shifts[e.shift][0] + 180 + id * 30
  } else if (action === 'break') {
    const [start, end] = shifts[e.shift]
    e.breakAt = e.breakAt + 60 > end - 30 ? start + 30 : e.breakAt + 60
  } else if (action === 'fire') s.staff.splice(s.staff.indexOf(e), 1)
  else {
    if (action !== 'off' && !(id === 2 ? action === 'stock' : action === 'till' || action === 'express'))
      return false
    if (s.staff.some((a) => a.job === action)) return false
    e.job = action === 'off' ? '' : action
  }
  resetWorker(s, e)
  return true
}

function go(e, route, stage) {
  e.route = route
  e.stage = stage
  e.timer = 0
}
function walk(e, dt) {
  const [x, z] = e.route[0],
    dx = x - e.x,
    dz = z - e.z
  const distance = Math.hypot(dx, dz),
    step = Math.min(distance, dt * 2.7)
  e.moving = true
  e.angle = Math.atan2(dx, dz)
  e.walk += step * 5
  if (distance <= step) {
    e.x = x
    e.z = z
    e.route.shift()
  } else {
    e.x += (dx * step) / distance
    e.z += (dz * step) / distance
  }
}
function cashier(game, e, dt) {
  const f = tillFor(game.s, e.job)
  if (e.stage === 'off') {
    const end = offset(f)
    for (const [dx, dz] of directions) {
      const next = [end[0] + dx, end[1] + dz]
      if (!game.map.reachable.has(next.join(','))) continue
      go(e, [...game.map.path(entrance, next), end], 'checkout')
      break
    }
    return
  }
  e.angle = Math.PI + (f.r * Math.PI) / 2
  const customer = game.head(e.job)
  if (!customer || game.manual === e.job) {
    e.timer = 0
    return
  }
  e.timer += dt
  if (e.timer < (e.job === 'express' ? 0.6 : 1)) return
  e.timer = 0
  if (!game.scan(e.job, e)) game.pay(customer.method, customer.tender - customer.scanned, e.job, e)
}

function stocker(game, e, dt) {
  const s = game.s
  if (e.stage === 'shelf') {
    e.timer += dt
    if (e.timer < 1) return
    const { i, n, paid } = e.box
    s.stock[i] += n
    s.paidStock[i] += paid
    s.refills++
    e.box = null
    e.target = null
    go(e, game.map.path([e.x, e.z], entrance), 'return')
    game.emit('restocked', i)
    return
  }
  if (e.stage === 'return' || e.stage === 'off') {
    go(e, [[0, 2]], 'b1')
    e.x = 0
    e.z = 3
    return
  }
  if (e.stage === 'pickup') {
    const i = e.target
    const n = Math.min(s.reserve[i], game.space(i), 8)
    if (n <= 0 || s.box?.i === i) {
      e.stage = 'b1'
      e.target = null
      return
    }
    const paid = Math.min(n, s.paidReserve[i])
    e.box = { i, n, paid }
    s.reserve[i] -= n
    s.paidReserve[i] -= paid
    go(e, [[0, 3]], 'carry')
    game.emit('pickup')
    return
  }
  if (e.stage === 'carry') {
    const f = s.furniture.find((f) => catalog[f.type].item === e.box.i)
    e.x = -1
    e.z = 5
    go(e, game.map.path(entrance, service(f)), 'shelf')
    return
  }
  const i = s.reserve.findIndex((n, i) => n && game.space(i) > 0 && s.box?.i !== i)
  if (i >= 0) {
    e.target = i
    go(e, [[(i - 1) * 3, 0.4]], 'pickup')
  }
}

export function work(game, dt) {
  const s = game.s
  for (const e of s.staff) {
    if (!onDuty(s, e)) {
      if (e.stage !== 'off') resetWorker(s, e)
      continue
    }
    if (game.manual === e.job) continue
    if (!s.daily.paid.includes(e.id)) {
      const wage = roles[e.id][3]
      if (s.cash < wage) continue
      s.cash -= wage
      s.daily.wages += wage
      s.daily.paid.push(e.id)
      game.emit('payroll')
    }
    if (e.route.length) {
      walk(e, dt)
      continue
    }
    e.moving = false
    if (e.job === 'stock') stocker(game, e, dt)
    else cashier(game, e, dt)
  }
}
