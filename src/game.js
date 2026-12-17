import {
  catalog,
  minimumCash,
  storage,
  total,
  refund,
  wingCost,
  floor,
  service,
  entrance,
  previewError,
  suggest,
  renovating,
  counterOf,
} from './layout.js'
import { allowed, advance } from './tutorial.js'
export const products = [
  { name: 'Dog food', price: 120, cost: 55, color: '#ffad45' },
  { name: 'Cat food', price: 150, cost: 75, color: '#50b8dd' },
  { name: 'Accessories', price: 210, cost: 110, color: '#ed78a2' },
]
export const names = [...products.map((p) => p.name), 'Checkout']
export const missions = [
  ['First customers', 'Complete 3 sales', 'sales', 3, 300, 3],
  ['Fully stocked', 'Restock a shelf', 'refills', 1, 200, 2],
  ['Store makeover', 'Upgrade any fixture', 'improvements', 1, 350, 4],
  ['Local favorite', 'Complete 15 sales', 'sales', 15, 500, 5],
  ['Pet shop pro', 'Reach level 5', 'level', 5, 750, 10],
]
export const saveKey = 'pet-shop-empire:v2'
export const legacyKey = 'pet-shop-empire:v1'
export const slots = (s, f) => catalog[f.type].slots + s.upgrades[catalog[f.type].item] * 4
export function capacity(s, i) {
  return s.furniture.reduce((n, f) => n + (catalog[f.type].item === i ? slots(s, f) : 0), 0)
}
// Displays share product inventory. Fill in purchase order, matching the rendered bags.
export function displayUnits(s) {
  const remaining = [...s.stock],
    units = new Map()
  for (const f of s.furniture) {
    const i = catalog[f.type].item
    if (i === undefined) continue
    const n = Math.min(remaining[i], slots(s, f))
    units.set(f.id, n)
    remaining[i] -= n
  }
  return units
}
export const price = (s, i) => products[i].price + s.upgrades[i] * 35
export const upgradeCost = (s, i) => (i === 3 ? 1200 : 900) * (s.upgrades[i] + 1)
export const needed = (s) => 50 * (s.level + 1)
export const ready = (s, i) => !s.claimed[i] && s[missions[i][2]] >= missions[i][3]
export const checkTime = (s) => (counterOf(s)?.type === 'express' ? 0.65 : 1) * (3.5 - 0.75 * s.upgrades[3])
export const startTime = 360,
  openTime = 480,
  closeTime = 1260

function daily(cash) {
  return {
    opening: cash,
    revenue: 0,
    cogs: 0,
    expenses: 0,
    supplies: 0,
    capital: 0,
    resale: 0,
    rewards: 0,
    served: 0,
    lost: 0,
    xp: 0,
    gemsSpent: 0,
  }
}
export function report(s) {
  const d = s.daily
  const gross = d.revenue - d.cogs
  return { ...d, gross, net: gross - d.expenses, change: s.cash - d.opening, satisfaction: s.satisfaction }
}
export function initial(name = 'Pet Shop') {
  return {
    version: 2,
    name,
    step: 'welcome',
    day: 1,
    minutes: startTime,
    status: 'closed',
    cash: 15000,
    gems: 20,
    level: 1,
    xp: 0,
    satisfaction: 100,
    stock: [0, 0, 0],
    reserve: [0, 0, 0],
    paidStock: [0, 0, 0],
    paidReserve: [0, 0, 0],
    upgrades: [0, 0, 0, 0],
    sales: 0,
    refills: 0,
    improvements: 0,
    claimed: missions.map(() => false),
    furniture: [],
    expanded: false,
    nextId: 1,
    draft: null,
    people: [],
    queue: [],
    serial: 0,
    spawnIn: 0,
    elapsed: 0,
    daily: daily(15000),
  }
}

export function begin(s, type, id = 0) {
  if (!Object.hasOwn(catalog, type) || !renovating(s) || s.draft || !allowed(s, 'select:' + type))
    return false
  const def = catalog[type]
  if (!id && (s.level < def.level || s.cash < def.price || (def.till && counterOf(s)))) return false
  const old = s.furniture.find((f) => f.id === id && f.type === type)
  if (id && !old) return false
  s.draft = id ? { ...old } : suggest(s, { type, id })
  advance(s, 'select:' + type)
  if (s.step === 'rotate') s.draft.r = (s.draft.r + 3) % 4
  return true
}
export function rotate(s) {
  if (!s.draft) return
  s.draft.r = (s.draft.r + 1) % 4
  advance(s, 'rotate')
}
export function cancel(s) {
  if (!s.draft) return
  if (s.step !== 'done') s.step = 'select:' + s.draft.type
  s.draft = null
}
export function place(s) {
  const f = s.draft
  if (!f || !allowed(s, 'place:' + f.type) || previewError(s)) return false
  if (f.id)
    Object.assign(
      s.furniture.find((old) => old.id === f.id),
      f,
    )
  else {
    const cost = catalog[f.type].price
    s.cash -= cost
    s.daily.capital += cost
    s.furniture.push({ ...f, id: s.nextId++ })
  }
  s.draft = null
  advance(s, 'place:' + f.type)
  return true
}
export function sellError(s, f) {
  if (!renovating(s) || s.step !== 'done' || s.draft) return 'Finish serving customers first'
  const next = { ...s, furniture: s.furniture.filter((a) => a.id !== f.id) }
  if (next.furniture.length === s.furniture.length) return 'Unknown fixture'
  const i = catalog[f.type].item
  const excess = i === undefined ? 0 : Math.max(0, s.stock[i] - capacity(next, i))
  if (total(s.reserve) + excess > storage(next) && (excess || catalog[f.type].storage))
    return 'Make room in storage first'
  // Never allow selling away the last essential if it cannot be replaced.
  if (s.cash + refund(f) < minimumCash(next)) return 'Save enough to replace this fixture first'
}
export function sell(s, id) {
  const f = s.furniture.find((a) => a.id === id)
  if (!f || sellError(s, f)) return false
  s.furniture.splice(s.furniture.indexOf(f), 1)
  const i = catalog[f.type].item
  if (i !== undefined) {
    const n = Math.max(0, s.stock[i] - capacity(s, i)),
      paid = Math.min(n, s.paidStock[i])
    s.reserve[i] += n
    s.stock[i] -= n
    s.paidReserve[i] += paid
    s.paidStock[i] -= paid
  }
  s.cash += refund(f)
  s.daily.resale += refund(f)
  return true
}
export function expand(s) {
  if (!renovating(s) || s.expanded || s.level < 3 || s.cash - minimumCash(s) < wingCost || s.draft)
    return false
  s.expanded = true
  s.cash -= wingCost
  s.daily.capital += wingCost
  return true
}

export function order(s, i, express = false) {
  if (!allowed(s, 'buy:' + i) || (s.step !== 'done' && express) || total(s.reserve) + 4 > storage(s))
    return false
  const cost = products[i].cost * 4
  if (express ? s.gems < 2 : s.cash - minimumCash(s) < cost) return false
  if (express) {
    s.gems -= 2
    s.daily.gemsSpent += 2
  } else {
    s.cash -= cost
    s.daily.supplies += cost
    s.paidReserve[i] += 4
  }
  s.reserve[i] += 4
  advance(s, 'buy:' + i)
  return true
}
export const needsSample = (s) =>
  s.step === 'done' &&
  s.furniture.some((f) => catalog[f.type].slots) &&
  total(s.stock) === 0 &&
  !products.some(
    (p, i) =>
      capacity(s, i) &&
      (s.reserve[i] || ((s.gems >= 2 || s.cash >= p.cost * 4) && total(s.reserve) + 4 <= storage(s))),
  )
export function sample(s) {
  if (!needsSample(s)) return false
  const i = products.findIndex((_, i) => capacity(s, i))
  if (i < 0) return false
  s.stock[i] = 2
  return true
}
export function refill(s, i) {
  if (!allowed(s, 'refill:' + i)) return 0
  const amount = Math.min(capacity(s, i) - s.stock[i], s.reserve[i])
  if (amount <= 0) return 0
  // Allocate peso-paid units before gem-funded stock so COGS matches cash cost.
  const paid = Math.min(amount, s.paidReserve[i])
  s.paidReserve[i] -= paid
  s.paidStock[i] += paid
  s.reserve[i] -= amount
  s.stock[i] += amount
  s.refills++
  advance(s, 'refill:' + i)
  return amount
}
export function canUpgrade(s, i) {
  return (
    s.step === 'done' &&
    s.upgrades[i] < 3 &&
    s.level >= s.upgrades[i] + 2 &&
    (i === 3 ? !!counterOf(s) : capacity(s, i) > 0) &&
    s.cash - minimumCash(s) >= upgradeCost(s, i)
  )
}
export function upgrade(s, i) {
  if (!canUpgrade(s, i)) return false
  const cost = upgradeCost(s, i)
  s.cash -= cost
  s.daily.capital += cost
  s.upgrades[i]++
  s.improvements++
  return true
}
export function claim(s, i) {
  if (!ready(s, i)) return false
  s.claimed[i] = true
  s.cash += missions[i][4]
  s.daily.rewards += missions[i][4]
  s.gems += missions[i][5]
  return true
}
export function morning(s) {
  if (!allowed(s, 'morning') || s.status !== 'closed' || s.minutes >= openTime || s.draft) return false
  s.minutes = openTime
  advance(s, 'morning')
  return true
}
export function openError(s) {
  if (!allowed(s, 'open') || s.draft) return 'Complete the guided setup first'
  if (s.status !== 'closed' || s.minutes < openTime || s.minutes >= closeTime)
    return 'Open between 8 AM and 9 PM'
  if (!counterOf(s)) return 'Build a cashier counter'
  if (!total(s.stock)) return 'Restock at least one shelf'
  return floor(s).error
}
export function sleep(s) {
  if (s.status !== 'report' || s.people.length || s.draft) return false
  s.status = 'closed'
  s.minutes = startTime
  s.day++
  s.elapsed = 0
  s.daily = daily(s.cash)
  return true
}
export function demand(minutes) {
  if (minutes < openTime || minutes >= closeTime) return 0
  if (minutes >= 1200) return (closeTime - minutes) / 60
  return (minutes >= 660 && minutes < 840) || (minutes >= 1020 && minutes < 1140) ? 1.65 : 1
}

const pavement = [
  [-1, 5.85],
  [-1, 7.12],
  [-11, 7.12],
]
const tile = (p) => [Math.round(p.x), Math.round(p.z)]
export class Simulation {
  constructor(state = initial(), emit = () => {}, random = Math.random) {
    this.s = state
    this.emit = emit
    this.random = random
    this.map = floor(state)
  }
  get people() {
    return this.s.people
  }
  get queue() {
    return this.s.queue
  }
  open() {
    const s = this.s
    if (openError(s)) return false
    // Renovations are only permitted while empty. Rebuild routes on every opening.
    this.map = floor(s)
    s.status = 'open'
    s.spawnIn = 0
    advance(s, 'open')
    return true
  }
  add(item) {
    const s = this.s
    if (s.status !== 'open' || !demand(s.minutes) || this.people.length >= 7) return false
    const visible = displayUnits(s)
    const options = s.furniture.filter((f) => {
      const i = catalog[f.type].item
      return i !== undefined && (item === undefined || i === item) && (!s.stock[i] || visible.get(f.id) > 0)
    })
    if (!options.length) return false
    const f = options[Math.floor(this.random() * options.length)]
    // Very late arrivals start on the threshold so no one enters after closing.
    const late = s.minutes >= closeTime - 8
    const approach = late ? [] : [[-1, 7.12], [-1, 5.85], entrance]
    this.people.push({
      id: ++s.serial,
      item: catalog[f.type].item,
      x: late ? -1 : 0,
      z: late ? 5 : 7.12,
      angle: Math.PI,
      walk: 0,
      wait: 0,
      phase: 'browse',
      face: (f.r * Math.PI) / 2 + Math.PI,
      route: [...approach, ...this.map.path(entrance, service(f))],
    })
    return true
  }
  leave(p) {
    p.phase = 'leave'
    p.route = [...this.map.path(tile(p), entrance), ...pavement]
  }
  pay(p) {
    const s = this.s,
      i = p.item,
      d = s.daily
    const amount = price(s, i)
    if (s.paidStock[i]) {
      s.paidStock[i]--
      d.cogs += products[i].cost
    }
    s.stock[i]--
    s.sales++
    s.cash += amount
    s.xp += 20
    d.revenue += amount
    d.served++
    d.xp += 20
    s.satisfaction = Math.min(100, s.satisfaction + 2)
    this.queue.shift()
    this.leave(p)
    // Publish only after the entire transaction, including the exit route, is savable.
    if (s.xp >= needed(s)) {
      s.xp -= needed(s)
      s.level++
      s.gems += 2
      this.emit('level', s.level)
    }
    this.emit('sale', amount, p)
  }
  follow(p, dt) {
    p.moving = false
    const target = p.route[0]
    if (target) {
      const dx = target[0] - p.x,
        dz = target[1] - p.z
      const dist = Math.hypot(dx, dz)
      const step = Math.min(dist, dt * 2.05)
      if (dist > 0) {
        p.x += (dx * step) / dist
        p.z += (dz * step) / dist
        p.angle = Math.atan2(dx, dz)
        p.walk += step * 5
        p.moving = true
      }
      if (step === dist) {
        p.x = target[0]
        p.z = target[1]
        p.route.shift()
      }
      return
    }
    const s = this.s
    if (p.phase === 'browse') {
      p.angle = p.face
      p.wait += dt
      if (p.wait < 1.6) return
      p.wait = 0
      const held = this.people.filter((a) => a.item === p.item && a.phase === 'queue').length
      if (s.stock[p.item] <= held) {
        s.satisfaction = Math.max(0, s.satisfaction - 8)
        s.daily.lost++
        this.leave(p)
        this.emit('empty', p.item, p)
      } else {
        p.phase = 'queue'
        this.queue.push(p.id)
      }
    } else if (p.phase === 'queue') {
      const index = this.queue.indexOf(p.id)
      const spot = this.map.queue[index]
      if (spot[0] !== p.x || spot[1] !== p.z) {
        p.route = this.map.path(tile(p), spot)
        return
      }
      p.angle = (counterOf(s).r * Math.PI) / 2
      if (index === 0) {
        p.wait += dt
        if (p.wait >= checkTime(s)) this.pay(p)
      }
    } else p.done = true
  }
  update(dt) {
    const s = this.s
    if (s.step !== 'done' || s.draft || s.status === 'report') return
    if (s.status !== 'closing') {
      s.elapsed += dt * 4
      const mins = Math.floor(s.elapsed)
      s.elapsed -= mins
      s.minutes = Math.min(closeTime, s.minutes + mins)
      if (s.minutes === closeTime) {
        s.status = 'closing'
        this.emit('closing')
      }
    }
    if (s.status === 'open') {
      s.spawnIn -= dt * demand(s.minutes)
      if (s.spawnIn <= 0 && this.add()) {
        s.spawnIn = 4 + (100 - s.satisfaction) * 0.04 + this.random() * 1.6
      }
    }
    for (const p of this.people) this.follow(p, dt)
    s.people = this.people.filter((p) => !p.done)
    if (s.status === 'closing' && !this.people.length) {
      // Rent and utilities are capped at available cash so the shop can recover.
      const expense = Math.min(Math.max(0, s.cash - minimumCash(s)), 180 + 5 * s.furniture.length)
      s.cash -= expense
      s.daily.expenses = expense
      s.status = 'report'
      this.emit('report')
    }
  }
}
