import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation, begin, place, collect, report, sleep, morning } from '../src/game.js'
import { manage } from '../src/staff.js'
import { furnished, restore } from '../src/saves.js'

function shop(level = 8) {
  const s = furnished()
  s.level = level
  s.stock = [6, 6, 6]
  s.minutes = 480
  return s
}
function start(s) {
  const g = new Simulation(s)
  assert.ok(g.open())
  s.spawnIn = 9999
  return g
}
function tick(g, n) {
  for (let j = 0; j < n * 20; j++) g.update(0.05)
}
function employ(s, id, job) {
  assert.ok(manage(s, id, 'hire'))
  assert.ok(manage(s, id, job))
}
const resume = (s) => new Simulation(restore(JSON.stringify(s)))

test('roles unlock individually without hiring or charging automatically', () => {
  for (const [id, level] of [3, 5, 8].entries()) {
    const s = shop(level - 1)
    assert.ok(!manage(s, id, 'hire'))
    s.level++
    assert.deepEqual(s.staff, [])
    assert.ok(manage(s, id, 'hire'))
    assert.ok(!manage(s, id, 'hire'))
    assert.equal(s.staff[0].job, '')
    tick(start(s), 3)
    assert.equal(s.daily.wages, 0)
  }
})
test('separate express queue, five-unit cutoff and exclusive assignments', () => {
  const s = shop(4)
  assert.ok(!begin(s, 'express'))
  s.level = 5
  assert.ok(begin(s, 'express') && place(s))
  employ(s, 0, 'till')
  assert.ok(manage(s, 1, 'hire'))
  assert.ok(!manage(s, 1, 'till'))
  assert.ok(manage(s, 1, 'express'))
  const g = start(s)
  g.add(0)
  g.add(1)
  Object.assign(g.people[0], { wants: 6, speed: 2.5 })
  Object.assign(g.people[1], { wants: 5, speed: 2 })
  tick(g, 22)
  assert.equal(g.people[0].lane, 'till')
  assert.equal(g.people[1].lane, 'express')
  tick(g, 40)
  assert.equal(s.sales, 2)
  assert.deepEqual(s.stock, [0, 1, 6])
  assert.equal(s.daily.wages, 400)
})
test('cashier walks, completes payment once across reload and finishes at closing', () => {
  const s = shop()
  employ(s, 0, 'till')
  const g = start(s)
  g.add(0)
  tick(g, 1)
  assert.ok(s.staff[0].moving)
  for (let j = 0; j < 800 && !g.customer?.scanned; j++) g.update(0.05)
  assert.ok(g.customer.scanned)
  assert.ok(!g.pay(g.customer.method, g.customer.tender - g.customer.scanned))
  s.minutes = 1259
  const r = resume(s)
  tick(r, 40)
  assert.equal(r.s.status, 'report')
  assert.equal(r.s.sales, 1)
  const d = report(r.s)
  assert.equal(d.wages, 180)
  assert.equal(d.net, d.gross - d.expenses - 180 - 750)
  assert.equal(d.change, d.revenue - 180 - 750 - d.expenses)
  assert.ok(sleep(r.s) && morning(r.s) && r.open())
  tick(r, 1)
  assert.equal(r.s.daily.wages, 180)
})
test('stocker retrieves paid stock, reserves work, resumes carrying and returns unfinished stock on firing', () => {
  const s = shop()
  s.reserve = [2, 2, 2]
  s.paidReserve = [2, 2, 2]
  employ(s, 2, 'stock')
  const g = start(s)
  for (let j = 0; j < 200 && !s.staff[0].box; j++) g.update(0.05)
  assert.equal(s.staff[0].box.n, 2)
  assert.ok(!collect(s, 0))
  assert.ok(collect(s, 1))
  const r = resume(s)
  tick(r, 20)
  assert.deepEqual(r.s.stock, [8, 6, 8])
  assert.deepEqual(r.s.paidStock, [2, 0, 2])
  assert.ok(manage(s, 2, 'fire'))
  assert.equal(s.reserve[0], 2)
  assert.equal(s.paidReserve[0], 2)
})
test('break and reassignment do not double bill; player retains a claimed register', () => {
  const s = shop()
  employ(s, 0, 'till')
  const g = start(s)
  tick(g, 5)
  s.minutes = s.staff[0].breakAt
  tick(g, 1)
  assert.equal(s.staff[0].stage, 'off')
  g.manual = 'till'
  s.minutes += 30
  g.add(0)
  tick(g, 30)
  assert.equal(s.sales, 0)
  assert.ok(g.scan())
  g.manual = null
  tick(g, 5)
  assert.equal(s.sales, 1)
  assert.ok(manage(s, 0, 'shift'))
  tick(g, 2)
  assert.equal(s.daily.wages, 180)
})

test('pre-staff save keeps a partially scanned manual sale and starts without wages', () => {
  const s = shop()
  const g = start(s)
  g.add(0)
  tick(g, 30)
  assert.ok(g.scan())
  delete s.staff
  delete s.daily.wages
  delete s.daily.hiring
  delete s.daily.paid
  delete g.customer.lane
  const r = resume(s)
  assert.deepEqual(r.s.staff, [])
  assert.equal(r.s.daily.wages, 0)
  const { method, tender, scanned } = r.customer
  assert.ok(r.pay(method, tender - scanned))
  assert.ok(!r.pay(method, tender - scanned))
})
test('afternoon worker waits for shift and funds, then clocks out for break', () => {
  const s = shop()
  employ(s, 0, 'till')
  assert.ok(manage(s, 0, 'shift') && manage(s, 0, 'shift'))
  const g = start(s)
  tick(g, 2)
  assert.equal(s.daily.wages, 0)
  s.minutes = 840
  s.cash = 179
  tick(g, 2)
  assert.equal(s.staff[0].stage, 'off')
  s.cash++
  tick(g, 2)
  assert.equal(s.cash, 0)
  assert.equal(s.daily.wages, 180)
  s.minutes = s.staff[0].breakAt
  tick(g, 1)
  assert.equal(s.staff[0].stage, 'off')
})
