import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  Simulation,
  initial,
  sample,
  order,
  refill,
  upgrade,
  claim,
  capacity,
  restore,
  price,
} from '../src/game.js'

function advance(game, seconds) {
  for (let i = 0; i < seconds * 20; i++) game.update(0.05)
}

test('opening shift routes shoppers through shelves, FIFO checkout and exit', () => {
  const s = initial(),
    paid = []
  assert.deepEqual([s.cash, s.gems, s.level], [5000, 20, 1])
  const game = new Simulation(s, (event, n, p) => {
    if (event === 'sale') paid.push([p.id, n])
  })
  game.spawnIn = 100
  const first = game.people[0]
  advance(game, 6)
  assert.equal(s.sales, 0)
  assert.equal(s.stock[0], 8)
  assert.equal(game.queue[0], first)
  advance(game, 28)
  assert.deepEqual(paid, [
    [1, 120],
    [2, 210],
    [3, 150],
  ])
  assert.deepEqual(s.stock, [7, 7, 7])
  assert.equal(s.cash, 5480)
  assert.equal(s.xp, 60)
  assert.equal(game.people.length, 0)
  assert.equal(s.minutes, 616)
})

test('last item is reserved once and a disappointed shopper leaves without paying', () => {
  const s = initial()
  s.stock[0] = 1
  const game = new Simulation(s)
  game.spawnIn = 100
  game.people.length = 0
  game.add(0, -2.8, -3.28)
  game.add(0, -2.8, -3.28)
  advance(game, 2)
  assert.equal(s.satisfaction, 92)
  assert.equal(s.stock[0], 1)
  advance(game, 30)
  assert.equal(s.sales, 1)
  assert.equal(s.stock[0], 0)
  assert.equal(s.satisfaction, 94)
  assert.equal(game.people.length, 0)
})

test('orders debit one currency, refills respect capacity and upgrades change sale prices', () => {
  const s = initial()
  assert.equal(refill(s, 0), 0)
  assert.ok(order(s, 0))
  assert.ok(order(s, 1, true))
  assert.deepEqual(s.reserve, [8, 8, 4])
  assert.deepEqual([s.gems, s.cash], [18, 4780])
  assert.ok(upgrade(s, 0))
  assert.equal(capacity(s, 0), 12)
  assert.equal(price(s, 0), 155)
  assert.equal(refill(s, 0), 4)
  assert.equal(s.reserve[0], 4)
  s.cash = s.gems = 0
  const snapshot = structuredClone(s)
  assert.ok(!order(s, 1))
  assert.ok(!order(s, 2, true))
  assert.ok(!upgrade(s, 3))
  assert.deepEqual(s, snapshot)
})

test('checkout tiers speed up service and cap spending at tier 4', () => {
  const s = initial()
  s.cash = 10000
  for (let i = 0; i < 3; i++) assert.ok(upgrade(s, 3))
  assert.ok(!upgrade(s, 3))
  assert.equal(s.cash, 2800)
  const game = new Simulation(s)
  const basic = new Simulation()
  advance(game, 8)
  advance(basic, 8)
  assert.equal(basic.s.sales, 0)
  assert.equal(s.sales, 1)
})

test('automatic sales award level, XP and one-time missions, progress survives JSON', () => {
  const s = initial()
  assert.ok(!claim(s, 0))
  const game = new Simulation(s)
  advance(game, 45)
  assert.ok(s.sales >= 5)
  assert.equal(s.level, 2)
  assert.equal(s.gems, 22)
  assert.equal(s.xp, s.sales * 20 - 100)
  assert.ok(claim(s, 0))
  assert.ok(!claim(s, 0))
  assert.equal(s.gems, 25)
  assert.ok(upgrade(s, 1))
  assert.ok(refill(s, 1))
  const loaded = restore(JSON.stringify(s))
  assert.deepEqual(loaded, s)
  assert.ok(!claim(loaded, 0))
})

test('invalid saves are rejected', () => {
  for (const patch of [
    { stock: [] },
    { xp: 100 },
    { upgrades: [0, 0, 0, 4] },
    { cash: -1 },
    { satisfaction: 101 },
  ])
    assert.throws(() => restore(JSON.stringify({ ...initial(), ...patch })))
  assert.throws(() => restore('{'))
})

test('a full day without intervention runs out of stock without negative values or queues growing indefinitely', () => {
  const s = initial()
  let cycle = 0
  const game = new Simulation(s, undefined, () => (cycle++ % 3) / 3)
  advance(game, 360)
  assert.equal(s.minutes, 1920)
  assert.equal(s.sales, 24)
  assert.deepEqual(s.stock, [0, 0, 0])
  assert.equal(s.satisfaction, 0)
  assert.equal(game.queue.length, 0)
  assert.ok(game.people.length <= 7)
})

test('a bankrupt empty shop can recover once without duplicating the free sample', () => {
  const s = initial()
  assert.ok(!sample(s))
  s.cash = s.gems = 0
  s.stock.fill(0)
  assert.ok(!sample(s))
  s.reserve.fill(0)
  assert.ok(sample(s))
  assert.ok(!sample(s))
  assert.equal(refill(s, 0), 2)
  assert.ok(!sample(s))
})
