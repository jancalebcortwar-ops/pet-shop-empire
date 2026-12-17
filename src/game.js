export const products = [
  { name: 'Dog food', price: 120, cost: 55, spot: [-2.8, -3.28], color: '#ffad45' },
  { name: 'Cat food', price: 150, cost: 75, spot: [0.55, -3.28], color: '#50b8dd' },
  { name: 'Accessories', price: 210, cost: 110, spot: [-3.48, -0.45], color: '#ed78a2' },
]
export const names = [...products.map((p) => p.name), 'Checkout']
export const missions = [
  ['First customers', 'Complete 3 sales', 'sales', 3, 300, 3],
  ['Fully stocked', 'Restock a shelf', 'refills', 1, 200, 2],
  ['Store makeover', 'Upgrade any fixture', 'improvements', 1, 350, 4],
  ['Local favorite', 'Complete 15 sales', 'sales', 15, 500, 5],
  ['Pet shop pro', 'Reach level 5', 'level', 5, 750, 10],
]
export const saveKey = 'pet-shop-empire:v1'
export const capacity = (s, i) => 8 + s.upgrades[i] * 4
export const price = (s, i) => products[i].price + s.upgrades[i] * 35
export const upgradeCost = (s, i) => (i === 3 ? 1200 : 900) * (s.upgrades[i] + 1)
export const needed = (s) => 50 * (s.level + 1)
export const ready = (s, i) => !s.claimed[i] && s[missions[i][2]] >= missions[i][3]

export function initial() {
  return {
    cash: 5000,
    gems: 20,
    level: 1,
    xp: 0,
    satisfaction: 100,
    minutes: 480,
    stock: [8, 8, 8],
    reserve: [4, 4, 4],
    upgrades: [0, 0, 0, 0],
    sales: 0,
    refills: 0,
    improvements: 0,
    claimed: missions.map(() => false),
  }
}

export function restore(json) {
  const s = JSON.parse(json)
  const valid = (value, sample) =>
    Array.isArray(sample)
      ? Array.isArray(value) && sample.length === value.length && sample.every((x, i) => valid(value[i], x))
      : typeof sample === 'boolean'
        ? typeof value === 'boolean'
        : Number.isSafeInteger(value) && value >= 0
  if (
    !s ||
    !Object.entries(initial()).every(([key, sample]) => valid(s[key], sample)) ||
    !s.level ||
    s.xp >= needed(s) ||
    s.satisfaction > 100 ||
    s.upgrades.some((n) => n > 3) ||
    s.stock.some((n, i) => n > capacity(s, i))
  )
    throw Error('Invalid save')
  return s
}

export function order(s, i, express = false) {
  const cost = products[i].cost * 4
  if (express ? s.gems < 2 : s.cash < cost) return false
  if (express) s.gems -= 2
  else s.cash -= cost
  s.reserve[i] += 4
  return true
}

// Leave a path to recovery if the final sale proceeds go into a fixture.
export function needsSample(s) {
  return (
    s.cash < products[0].cost * 4 &&
    s.gems < 2 &&
    s.stock.every((n) => n === 0) &&
    s.reserve.every((n) => n === 0)
  )
}
export function sample(s) {
  if (!needsSample(s)) return false
  s.reserve[0] += 2
  return true
}

export function refill(s, i) {
  const amount = Math.min(capacity(s, i) - s.stock[i], s.reserve[i])
  if (amount <= 0) return 0
  s.reserve[i] -= amount
  s.stock[i] += amount
  s.refills++
  return amount
}

export function upgrade(s, i) {
  const cost = upgradeCost(s, i)
  if (s.upgrades[i] >= 3 || s.cash < cost) return false
  s.cash -= cost
  s.upgrades[i]++
  s.improvements++
  return true
}

export function claim(s, i) {
  if (!ready(s, i)) return false
  s.claimed[i] = true
  s.cash += missions[i][4]
  s.gems += missions[i][5]
  return true
}

const entrance = [-1.18, 5.6]
const departure = [
  [0.85, 2.4],
  [-0.1, 4.55],
  [-0.14, 6.45],
  [-11, 7.16],
]
function route(person, phase, ...points) {
  person.phase = phase
  person.route = points
}

export class Simulation {
  constructor(state = initial(), emit = () => {}, random = Math.random) {
    this.s = state
    this.emit = emit
    this.random = random
    this.people = []
    this.queue = []
    this.serial = 0
    this.spawnIn = 4
    this.elapsed = 0
    this.add(0, -2, -1.5)
    this.add(2, -1.18, 3.8)
    this.add(1, 3, 7.17)
  }

  add(item, x = 10, z = 7.17) {
    const p = { id: ++this.serial, item, x, z, angle: Math.PI, walk: 0, wait: 0 }
    route(
      p,
      'browse',
      ...(z > 5.6 ? [[-1.18, 7.17], entrance] : []),
      ...(z > 2 ? [[-1.18, 2.3]] : []),
      products[item].spot,
    )
    this.people.push(p)
  }

  pay(p) {
    const s = this.s
    const amount = price(s, p.item)
    s.stock[p.item]--
    s.sales++
    s.cash += amount
    s.xp += 20
    s.satisfaction = Math.min(100, s.satisfaction + 2)
    if (s.xp >= needed(s)) {
      s.xp -= needed(s)
      s.level++
      s.gems += 2
      this.emit('level', s.level)
    }
    this.queue.shift()
    route(p, 'leave', ...departure)
    this.emit('sale', amount, p)
  }

  update(dt) {
    this.elapsed += dt * 4
    const mins = Math.floor(this.elapsed)
    this.elapsed -= mins
    this.s.minutes += mins
    this.spawnIn -= dt
    if (this.spawnIn <= 0 && this.people.length < 7) {
      this.add(Math.floor(this.random() * products.length))
      this.spawnIn = 3.6 + (100 - this.s.satisfaction) * 0.04 + this.random() * 1.6
    }
    for (const p of this.people) {
      const queued = p.phase === 'queue'
      const position = this.queue.indexOf(p)
      const target = queued ? [3, 0.62 - position * 0.96] : p.route[0]
      p.moving = false
      if (target) {
        const dx = target[0] - p.x,
          dz = target[1] - p.z
        const dist = Math.hypot(dx, dz)
        const step = Math.min(dist, dt * 2.05)
        if (dist > 0.001) {
          p.x += (dx * step) / dist
          p.z += (dz * step) / dist
          p.angle = Math.atan2(dx, dz)
          p.walk += step * 5
          p.moving = true
          continue
        }
        if (!queued) {
          p.route.shift()
          continue
        }
      }
      if (p.phase === 'browse') {
        p.angle = p.item === 2 ? -Math.PI / 2 : Math.PI
        p.wait += dt
        if (p.wait < 1.6) continue
        p.wait = 0
        // Reserve an item on pickup. Only transfer stock and cash at checkout.
        const held = this.people.filter(
          (other) => other.item === p.item && ['carry', 'queue'].includes(other.phase),
        ).length
        if (this.s.stock[p.item] <= held) {
          this.s.satisfaction = Math.max(0, this.s.satisfaction - 8)
          this.emit('empty', p.item, p)
          route(p, 'leave', [-1.2, 3], ...departure.slice(1))
        } else {
          route(p, 'carry', [1.75, -1.1])
        }
      } else if (p.phase === 'carry') {
        this.queue.push(p)
        p.phase = 'queue'
      } else if (queued) {
        p.angle = 0
        if (position === 0) {
          p.wait += dt
          if (p.wait >= 3.5 - 0.75 * this.s.upgrades[3]) this.pay(p)
        }
      } else p.done = true
    }
    this.people = this.people.filter((p) => !p.done)
  }
}
