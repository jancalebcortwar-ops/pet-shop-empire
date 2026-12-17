import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  Simulation,
  initial,
  capacity,
  price,
  order,
  refill,
  collect,
  receive,
  claim,
  upgrade,
  checkTime,
  sample,
  report,
  morning,
  sleep,
  demand,
  begin,
  place,
  sell,
  rotate,
  cancel,
  expand,
  saveKey,
  legacyKey,
} from '../src/game.js'
import { catalog, previewError, floor, entrance, service, storage } from '../src/layout.js'
import { advance } from '../src/tutorial.js'
import { restore, migrate, readSave } from '../src/saves.js'

function run(game, seconds) {
  for (let n = 0; n < seconds * 20; n++) {
    game.update(0.05)
    if (game.customer && game.customer.wait++ >= 30) serve(game)
  }
}
function serve(game) {
  if (!game.customer) return
  while (game.scan()) {}
  const p = game.customer
  game.pay(p.method, p.tender - p.scanned)
}
function saved(s) {
  const loaded = restore(JSON.stringify(s))
  assert.deepEqual(loaded, s)
  return loaded
}
function tutorial() {
  let s = initial('Paws & Friends')
  const game = new Simulation(s)
  run(game, 60)
  assert.equal(s.minutes, 360)
  assert.equal(s.cash, 15000)
  assert.equal(s.furniture.length, 0)
  assert.ok(!game.open() && !order(s, 0) && !begin(s, 'cat'))
  assert.ok(!advance(s, 'zoom'))
  for (const action of ['welcome', 'pan', 'zoom']) assert.ok(advance(s, action))
  assert.ok(begin(s, 'dog'))
  s = saved(s)
  assert.ok(!place(s))
  rotate(s)
  assert.ok(place(s))
  assert.equal(s.cash, 13900)
  for (const type of ['cat', 'till']) {
    assert.ok(begin(s, type))
    assert.ok(place(s))
  }
  assert.ok(!order(s, 1))
  for (const i of [0, 1]) assert.ok(order(s, i))
  assert.ok(!morning(s))
  run(new Simulation(s), 16)
  receive(s)
  assert.ok(!refill(s, 1))
  for (const i of [0, 1]) assert.ok(collect(s, i) && refill(s, i) === 4)
  assert.equal(s.cash, 10280)
  assert.ok(morning(s))
  assert.equal(s.minutes, 480)
  assert.equal(s.step, 'open')
  return saved(s)
}
function trading(random = () => 0) {
  const s = tutorial()
  const game = new Simulation(s, undefined, random)
  assert.ok(game.open())
  s.spawnIn = 1000
  return game
}

test('tutorial waits for each action, supports resume and requires manual opening', () => {
  const s = tutorial()
  const game = new Simulation(s, undefined, () => 0.5)
  assert.ok(!game.add(0))
  run(game, 15)
  assert.equal(s.minutes, 480)
  assert.ok(game.open())
  assert.equal(s.step, 'done')
  assert.equal(s.sales, 0)
  assert.ok(!begin(s, 'plant'))
  assert.ok(!game.open())
  run(game, 16)
  assert.equal(game.people.length, 1)
})

test('placement checks boundaries, rotation, doors, reserved access, overlap and affordability atomically', () => {
  const s = initial()
  s.step = 'done'
  assert.ok(begin(s, 'dog'))
  const original = s.cash
  for (const [x, z] of [
    [-1, 4],
    [-5, 0],
    [4, 0],
    [0, 5],
    [1, 7],
  ]) {
    Object.assign(s.draft, { x, z })
    assert.ok(!place(s))
    assert.equal(s.cash, original)
  }
  cancel(s)
  assert.equal(s.cash, original)
  assert.ok(begin(s, 'dog') && place(s))
  assert.ok(begin(s, 'plant'))
  const balance = s.cash
  for (const z of [-4, -3]) {
    Object.assign(s.draft, { x: -3, z })
    assert.ok(!place(s))
  }
  cancel(s)
  assert.ok(begin(s, 'dog', 1))
  Object.assign(s.draft, { x: 1, z: -1 })
  rotate(s)
  assert.ok(place(s))
  assert.equal(s.cash, balance)
  assert.equal(saved(s).furniture[0].r, 1)
  assert.ok(sell(s, 1))
  assert.equal(s.cash, balance + 825)
  assert.ok(!sell(s, 1))
  s.cash = 1
  assert.ok(!begin(s, 'dog'))
})

test('checkout needs staff and queue space, no sealed aisles; path detours after a renovation', () => {
  const s = tutorial()
  s.step = 'done'
  const first = s.furniture[0],
    till = s.furniture[2]
  for (const [x, z] of [
    [2, 3],
    [2, 1],
    [2, 0],
  ])
    assert.ok(previewError(s, { type: 'plant', x, z, r: 0, id: 0 }))
  const before = floor(s).path(entrance, service(first))
  const [x, z] = before[2]
  assert.ok(begin(s, 'plant'))
  Object.assign(s.draft, { x, z })
  assert.ok(place(s))
  const after = floor(s).path(entrance, service(first))
  assert.notDeepEqual(before, after)
  assert.ok(!after.some((p) => p[0] === x && p[1] === z))
  assert.ok(
    floor(s, [till, ...[-5, -4, -3, -2, -1, 0, 1, 2, 3].map((x) => ({ type: 'plant', x, z: 3, r: 0 }))])
      .error,
  )
  const game = new Simulation(s)
  assert.ok(game.open() && game.add(0))
  assert.deepEqual(game.people[0].route.slice(3), after)
})

test('checkout is FIFO, last item cannot be sold twice and lost visits affect satisfaction', () => {
  const game = trading(),
    s = game.s
  s.stock[0] = s.paidStock[0] = 2
  for (let i = 0; i < 3; i++) game.add(0)
  run(game, 21)
  assert.deepEqual(game.queue, [1, 2])
  assert.equal(s.stock[0], 2)
  assert.equal(s.satisfaction, 92)
  assert.equal(s.daily.lost, 1)
  run(game, 35)
  assert.equal(s.sales, 2)
  assert.equal(s.stock[0], 0)
  assert.equal(s.satisfaction, 96)
  assert.equal(s.people.length, 0)
})

test('9 PM stops admission, existing visits settle and exit, and the report posts once', () => {
  const game = trading(),
    s = game.s
  game.add(0)
  game.add(1)
  run(game, 14)
  s.minutes = 1259
  run(game, 1)
  assert.equal(s.status, 'closing')
  assert.equal(s.people.length, 2)
  assert.ok(!game.add(0) && !sleep(s))
  assert.equal(s.daily.expenses, 0)
  const resumed = new Simulation(saved(s))
  run(resumed, 40)
  const next = resumed.s,
    r = report(next)
  assert.equal(next.status, 'report')
  assert.deepEqual([r.served, r.xp, r.lost, r.revenue, r.cogs, r.gross], [2, 40, 0, 270, 130, 140])
  assert.equal(r.expenses, 195)
  assert.equal(r.net, -55)
  assert.equal(r.capital, 4200)
  assert.equal(r.supplies, 520)
  assert.equal(r.change, 270 - 4200 - 520 - 195)
  const balance = next.cash
  run(resumed, 300)
  assert.equal(next.cash, balance)
  assert.ok(order(next, 0))
  assert.equal(report(next).net, -55)
  assert.ok(sleep(next))
  assert.ok(!sleep(next))
  assert.deepEqual([next.day, next.minutes, next.status, next.daily.revenue], [2, 360, 'closed', 0])
  run(resumed, 34)
  assert.equal(next.people.length, 0)
  assert.equal(next.minutes, 496)
  assert.ok(resumed.open())
})

test('trading hours and demand cover peak, evening taper and prep', () => {
  assert.equal(demand(479), 0)
  assert.ok(demand(720) > demand(540) && demand(1030) > demand(960))
  assert.ok(demand(1200) > demand(1230) && demand(1230) > demand(1259))
  assert.equal(demand(1260), 0)
  const s = tutorial()
  s.step = 'done'
  s.minutes = 360
  const game = new Simulation(s)
  assert.ok(!game.open())
  run(game, 30)
  assert.equal(s.minutes, 480)
  run(game, 200)
  assert.equal(s.status, 'report')
  assert.equal(s.sales, 0)
  assert.equal(s.daily.revenue, 0)
})

test('reload during payment or departure preserves visits, stock, XP and reward idempotence', () => {
  const game = trading()
  for (let i = 0; i < 3; i++) game.add(0)
  run(game, 21)
  assert.ok(game.queue.length)
  const resumed = new Simulation(saved(game.s))
  while (resumed.s.sales === 0 && resumed.s.minutes < 700) run(resumed, 0.05)
  assert.equal(resumed.s.sales, 1)
  assert.ok(resumed.people.some((p) => p.phase === 'leave'))
  const next = new Simulation(saved(resumed.s))
  run(next, 50)
  const s = next.s
  assert.deepEqual([s.sales, s.cash, s.xp], [3, 10640, 60])
  assert.ok(claim(s, 0))
  assert.equal(s.gems, 23)
  assert.ok(!claim(saved(s), 0))
})

test('levels unlock upgrades, larger displays, storage and additional tiles', () => {
  const game = trading(),
    s = game.s
  assert.ok(!upgrade(s, 0) && !begin(s, 'bigDog') && !expand(s))
  for (let i = 0; i < 6; i++) game.add(i % 2)
  run(game, 65)
  assert.equal(s.level, 2)
  assert.equal(s.gems, 22)
  assert.ok(upgrade(s, 0))
  assert.equal(price(s, 0), 155)
  assert.equal(capacity(s, 0), 12)
  assert.ok(!upgrade(s, 0))
  const basic = checkTime(s)
  assert.ok(upgrade(s, 3))
  assert.ok(checkTime(s) < basic)
  s.status = 'report'
  assert.ok(!begin(s, 'bigDog'))
  assert.ok(begin(s, 'rack') && place(s))
  assert.equal(storage(s), 48)
  s.level = 3
  assert.ok(expand(s) && !expand(s))
  assert.ok(begin(s, 'bigDog') && place(s))
  assert.equal(capacity(s, 0), 32)
  saved(s)
})

test('stock returns to storage on resale, cash cost excludes gem orders, sample rescues empty store', () => {
  const game = trading(),
    s = game.s
  s.status = 'report'
  assert.ok(sell(s, 1))
  assert.deepEqual([s.stock[0], s.reserve[0], s.paidReserve[0]], [0, 4, 4])
  assert.ok(begin(s, 'dog') && place(s))
  assert.ok(order(s, 0, true))
  assert.equal(s.daily.gemsSpent, 2)
  run(new Simulation(s), 16)
  receive(s)
  collect(s, 0)
  assert.equal(refill(s, 0), 8)
  assert.equal(s.paidStock[0], 4)
  assert.ok(sleep(s) && morning(s) && game.open())
  s.spawnIn = 1000
  for (let n = 0; n < 5; n++) game.add(0)
  run(game, 60)
  assert.equal(s.daily.cogs, 4 * 55)
  s.stock.fill(0)
  s.paidStock.fill(0)
  s.cash = s.gems = 0
  assert.ok(sample(s))
  assert.ok(!sample(s))
})

test('migration retains V0.1 progress and leaves original untouched, invalid saves never silently reset', () => {
  const old = {
    cash: 8721,
    gems: 2,
    level: 4,
    xp: 75,
    satisfaction: 76,
    minutes: 3441,
    stock: [12, 6, 2],
    reserve: [80, 2, 5],
    upgrades: [1, 2, 0, 2],
    sales: 45,
    refills: 7,
    improvements: 5,
    claimed: [true, true, true, true, false],
  }
  const raw = JSON.stringify(old)
  const map = new Map([[legacyKey, raw]])
  const storage = { getItem: (key) => map.get(key) ?? null }
  const result = readSave(storage)
  assert.ok(result.legacy)
  assert.equal(map.size, 1)
  const s = result.state
  for (const key in old) if (key !== 'minutes') assert.deepEqual(s[key], old[key])
  assert.deepEqual([s.day, s.minutes, s.status], [3, 561, 'closed'])
  assert.ok(!claim(s, 0))
  assert.equal(map.get(legacyKey), raw)
  map.set(saveKey, '{')
  assert.throws(() => readSave(storage))
  assert.throws(() => migrate('{}'))
  for (const patch of [
    { stock: [] },
    { cash: -1 },
    { satisfaction: 120 },
    { queue: [9] },
    { step: 'place:cat' },
    { name: '' },
    { furniture: [{ type: 'x' }] },
  ])
    assert.throws(() => restore(JSON.stringify({ ...s, ...patch })))
})

test('cancel and suggest recover blocked tutorial layouts, including after reload', () => {
  const s = initial()
  for (const action of ['welcome', 'pan', 'zoom']) advance(s, action)
  for (const type of ['dog', 'cat', 'till']) {
    assert.ok(begin(s, type))
    if (type === 'dog') rotate(s)
    Object.assign(s.draft, { x: -1, z: 5 })
    assert.ok(previewError(s))
    saved(s)
    assert.ok(!place(s))
    cancel(s)
    assert.equal(s.step, 'select:' + type)
    assert.ok(begin(s, type))
    if (type === 'dog') rotate(s)
    assert.ok(place(s))
  }
  assert.equal(s.step, 'buy:0')
})

test('last-minute shopper can pay after 9 PM, no admissions during shutdown', () => {
  const g = trading()
  assert.ok(g.add(0))
  run(g, 14)
  g.s.minutes = 1259
  run(g, 1)
  assert.equal(g.s.status, 'closing')
  assert.ok(!g.add(1))
  assert.equal(g.people.length, 1)
  run(g, 45)
  assert.equal(g.s.status, 'report')
  assert.equal(g.s.sales, 1)
  assert.equal(g.s.daily.revenue, 120)
})

test('selling a required fixture reserves its replacement funds even at day end', () => {
  const s = tutorial()
  s.step = 'done'
  s.cash = 650
  assert.ok(sell(s, 3))
  assert.ok(!order(s, 0))
  const g = new Simulation(s)
  run(g, 200)
  assert.ok(s.cash >= catalog.till.price)
  assert.ok(begin(s, 'till') && place(s))
  assert.ok(sleep(s) && morning(s) && g.open())
})

test('a busy multi-day store with a rotated counter always drains and balances', () => {
  const s = tutorial()
  s.step = 'done'
  assert.ok(begin(s, 'till', 3))
  Object.assign(s.draft, { x: -3, z: 1, r: 3 })
  assert.ok(place(s))
  let seed = 816
  const g = new Simulation(s, undefined, () => (seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let day = 1; day <= 3; day++) {
    assert.ok(g.open())
    for (let i = 0; i < 300 && s.status !== 'report'; i++) {
      run(g, 1)
      assert.ok(s.people.length <= 7)
      for (const item of [0, 1]) {
        if (s.stock[item] <= 3) {
          if (!s.reserve[item]) order(s, item)
          receive(s)
          collect(s, item)
          refill(s, item)
        }
      }
      if (i % 12 === 0) saved(s)
    }
    const d = report(s)
    assert.equal(s.status, 'report')
    assert.equal(s.people.length, 0)
    assert.ok(d.served > 6)
    assert.equal(d.change, d.revenue + d.rewards + d.resale - d.capital - d.expenses - d.supplies)
    assert.equal(d.xp, 20 * d.served)
    assert.ok(sleep(s) && morning(s))
  }
})

test('manual payment rejects duplicate scans, wrong tender and incorrect change after reload', () => {
  for (const method of ['cash', 'card']) {
    const g = trading()
    g.add(0)
    g.people[0].method = method
    for (let i = 0; i < 650; i++) g.update(0.05)
    assert.equal(g.s.sales, 0)
    assert.ok(!g.pay(method))
    assert.ok(g.scan())
    const r = new Simulation(saved(g.s))
    assert.ok(!r.scan())
    assert.ok(!r.pay(method === 'cash' ? 'card' : 'cash'))
    if (method === 'cash') assert.ok(!r.pay('cash', 1))
    assert.ok(r.pay(method, 80))
    assert.ok(!r.pay(method, 80))
    assert.equal(r.s.sales, 1)
  }
})
test('orders, boxes and partial transfers survive reload without duplication', () => {
  const s = tutorial()
  s.step = 'done'
  order(s, 0)
  run(new Simulation(s), 10)
  assert.equal(receive(s), 0)
  const t = saved(s)
  run(new Simulation(t), 6)
  assert.equal(receive(t), 1)
  assert.equal(receive(saved(t)), 0)
  assert.equal(refill(t, 0), 0)
  assert.ok(collect(t, 0))
  assert.equal(refill(t, 0, 1), 1)
  const u = saved(t)
  assert.equal(refill(u, 0), 3)
  assert.equal(refill(u, 0), 0)
  assert.equal(u.stock[0], 8)
})
test('full shop does not trigger instant replacement when one shopper leaves', () => {
  const g = trading()
  for (let i = 0; i < 7; i++) g.add(0)
  g.s.spawnIn = 0
  g.update(0.05)
  g.people.pop()
  g.update(0.05)
  assert.equal(g.people.length, 6)
  assert.ok(g.s.spawnIn > 4)
})

test('two products need distinct scans before one card payment', () => {
  const g = trading()
  g.add(0)
  Object.assign(g.people[0], { method: 'card', wants: 2 })
  for (let i = 0; i < 600; i++) g.update(0.05)
  assert.ok(g.scan())
  assert.ok(!g.pay('card'))
  const next = new Simulation(saved(g.s))
  assert.ok(next.scan())
  assert.ok(!next.scan())
  assert.ok(next.pay('card'))
  assert.equal(next.s.stock[0], 2)
  assert.equal(next.s.daily.revenue, 240)
})

test('V0.2 migration does not overwrite the old key',()=>{
 const old=tutorial()
 delete old.deliveries
 delete old.box
 old.version=2
 const text=JSON.stringify(old)
 const loaded=readSave({getItem:key=>key==='pet-shop-empire:v2'?text:null}).state
 assert.equal(loaded.version,3)
 assert.deepEqual(loaded.stock,old.stock)
 assert.deepEqual(loaded.furniture,old.furniture)
 assert.equal(loaded.step,'open')
})
