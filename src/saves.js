import { initial, needed, capacity, closeTime, saveKey, legacyKey } from './game.js'
import { catalog, floor, counterOf } from './layout.js'
import { roles, shifts } from './staff.js'
import { guide, steps } from './tutorial.js'

const count = (n) => Number.isSafeInteger(n) && n >= 0
const validList = (arr, length, test = count) =>
  Array.isArray(arr) && arr.length === length && arr.every(test)
const bool = (n) => typeof n === 'boolean'
const point = (p) => validList(p, 2, (n) => Number.isFinite(n) && Math.abs(n) < 30)
function check(condition) {
  if (!condition) throw Error('This save could not be validated.')
}
export function validName(text) {
  return (
    typeof text === 'string' && text.trim().length > 0 && text.length <= 22 && !/[\u0000-\u001f]/.test(text)
  )
}
function fixture(f) {
  return (
    f &&
    Object.hasOwn(catalog, f.type) &&
    typeof f.type === 'string' &&
    count(f.id) &&
    Number.isSafeInteger(f.x) &&
    Number.isSafeInteger(f.z) &&
    count(f.r) &&
    f.r < 4
  )
}
export function furnished(name = 'Pet Shop') {
  const s = initial(name)
  s.step = 'done'
  s.expanded = true
  for (const [type, x, z, r] of [
    ['dog', -3, -4, 0],
    ['cat', 1, -4, 0],
    ['toys', -4, 0, 1],
    ['till', 3, 2, 0],
    ['rack', 4, -4, 1],
    ['plant', 5, 4, 0],
    ['puppy', -4, 3, 0],
    ['lamp', -5, -4, 0],
  ])
    s.furniture.push({ type, x, z, r, id: s.nextId++ })
  return s
}

const shared = ['cash', 'gems', 'level', 'xp', 'satisfaction', 'minutes', 'sales', 'refills', 'improvements']
export function migrate(json) {
  const old = JSON.parse(json),
    s = furnished()
  check(
    old &&
      !old.version &&
      shared.every((k) => count(old[k])) &&
      validList(old.stock, 3) &&
      validList(old.reserve, 3),
  )
  for (const k of [...shared, 'claimed', 'upgrades', 'stock', 'reserve']) s[k] = old[k]
  s.paidStock = [...s.stock]
  s.paidReserve = [...s.reserve]
  s.day = 1 + Math.floor(s.minutes / 1440)
  s.minutes %= 1440
  s.status = s.minutes >= closeTime || s.minutes < 360 ? 'report' : 'closed'
  s.daily.opening = s.cash
  return restore(JSON.stringify(s))
}

// A syntactically valid checkpoint must still have the fixtures and supplies
// required by its next action. Never start an unwinnable guided session.
function checkTutorial(s) {
  const step = guide(s)
  check(step && s.status === 'closed' && s.minutes === (s.step === 'open' ? 480 : 360))
  const index = steps.indexOf(step)
  const passed = (action) => index > steps.findIndex(([key]) => key === action)
  const expected = ['dog', 'cat', 'till'].filter((type) => passed('place:' + type))
  check(s.furniture.length === expected.length && expected.every((type, i) => s.furniture[i].type === type))
  for (const i of [0, 1]) {
    const stocked = passed('refill:' + i)
    check(
      s.stock[i] +
        s.reserve[i] +
        (s.box?.i === i ? s.box.n : 0) +
        4 * s.deliveries.filter((o) => o.i === i && !o.received).length ===
        (passed('buy:' + i) ? 4 : 0),
    )
  }
  check(s.cash >= 10280)
}
export function restore(json) {
  const s = JSON.parse(json)
  if (s?.version === 2) s.version = 3
  s.deliveries ??= []
  s.box ??= null
  s.staff ??= []
  s.daily.wages ??= 0
  s.daily.hiring ??= 0
  s.daily.paid ??= []
  const validId = (id) => count(id) && id < 3
  check(Array.isArray(s.daily.paid) && s.daily.paid.every(validId))
  check(Array.isArray(s.staff) && new Set(s.staff.map((e) => e.id)).size === s.staff.length)
  const jobs = new Set()
  for (const e of s.staff) {
    check(validId(e.id) && s.level >= roles[e.id][1] && validId(e.shift) && count(e.breakAt))
    const [start, end] = shifts[e.shift]
    check(e.breakAt >= start && e.breakAt + 30 <= end)
    check(e.job === '' || (e.id === 2 ? e.job === 'stock' : ['till', 'express'].includes(e.job)))
    if (e.job) {
      check(!jobs.has(e.job))
      jobs.add(e.job)
    }
    check(point([e.x, e.z]) && Array.isArray(e.route) && e.route.every(point) && Number.isFinite(e.timer))
    check(['off', 'checkout', 'b1', 'pickup', 'carry', 'shelf', 'return'].includes(e.stage))
    if (e.stage !== 'off') check(e.job && (e.id === 2 ? e.stage !== 'checkout' : e.stage === 'checkout'))
    check(!!e.box === ['carry', 'shelf'].includes(e.stage))
    if (e.stage === 'pickup') check(validId(e.target))
    if (e.box)
      check(
        e.id === 2 &&
          validId(e.box.i) &&
          count(e.box.n) &&
          count(e.box.paid) &&
          e.box.paid <= e.box.n &&
          e.target === e.box.i,
      )
  }
  check(
    Array.isArray(s.deliveries) &&
      s.deliveries.every(
        (o) =>
          count(o.i) && o.i < 3 && Number.isFinite(o.left) && o.left >= 0 && bool(o.received) && bool(o.paid),
      ),
  )
  check(
    !s.box || (count(s.box.i) && s.box.i < 3 && count(s.box.n) && count(s.box.paid) && s.box.paid <= s.box.n),
  )
  check([2, 3].includes(s?.version) && validName(s.name) && shared.every((k) => count(s[k])))
  check(
    s.level > 0 && s.xp < needed(s) && s.satisfaction <= 100 && count(s.day) && s.day > 0 && s.minutes < 1440,
  )
  check(['closed', 'open', 'closing', 'report'].includes(s.status) && bool(s.expanded))
  check(
    validList(s.claimed, initial().claimed.length, bool) &&
      validList(s.upgrades, 4, (n) => count(n) && n <= 3),
  )
  check(
    count(s.nextId) &&
      s.nextId > 0 &&
      Array.isArray(s.furniture) &&
      s.furniture.every((f) => fixture(f) && f.id > 0 && f.id < s.nextId),
  )
  check(new Set(s.furniture.map((f) => f.id)).size === s.furniture.length && !floor(s).error)
  check(['stock', 'reserve', 'paidStock', 'paidReserve'].every((k) => validList(s[k], 3)))
  check(
    s.stock.every((n, i) => n <= capacity(s, i) && s.paidStock[i] <= n && s.paidReserve[i] <= s.reserve[i]),
  )
  check(s.daily && Object.keys(initial().daily).every((k) => k === 'paid' || count(s.daily[k])))
  if (s.step !== 'done') checkTutorial(s)
  if (s.draft !== null) {
    const f = s.draft
    check(fixture(f) && (!f.id || s.furniture.some((a) => a.id === f.id && a.type === f.type)))
    check(s.step === 'done' || s.step === 'place:' + f.type || (s.step === 'rotate' && f.type === 'dog'))
  } else check(s.step !== 'rotate' && !s.step.startsWith('place:'))
  check(
    count(s.serial) &&
      Number.isFinite(s.elapsed) &&
      s.elapsed >= 0 &&
      s.elapsed < 1 &&
      Number.isFinite(s.spawnIn),
  )
  check(Array.isArray(s.people) && s.people.length <= 7 && Array.isArray(s.queue))
  if (s.status === 'closed') check(s.minutes >= 360 && s.minutes < closeTime)
  const trading = s.status === 'open' || s.status === 'closing'
  if (trading)
    check(
      counterOf(s) &&
        s.furniture.some((f) => catalog[f.type].slots) &&
        !s.draft &&
        s.minutes >= 480 &&
        (s.status === 'open' ? s.minutes < closeTime : s.minutes === closeTime),
    )
  else check(s.people.length === 0)
  check(
    s.people.every(
      (p) =>
        count(p.id) &&
        p.id <= s.serial &&
        count(p.item) &&
        p.item < 3 &&
        point([p.x, p.z]) &&
        ['face', 'walk', 'wait', 'angle'].every((k) => Number.isFinite(p[k])) &&
        ['browse', 'queue', 'leave'].includes(p.phase) &&
        Array.isArray(p.route) &&
        p.route.every(point),
    ),
  )
  const queued = s.people.filter((p) => p.phase === 'queue')
  check(
    new Set(s.people.map((p) => p.id)).size === s.people.length && new Set(s.queue).size === s.queue.length,
  )
  for (const p of queued) {
    p.lane ??= counterOf(s)?.type
    check(s.furniture.some((f) => f.type === p.lane && catalog[f.type].till))
  }
  check(s.queue.length === queued.length && queued.every((p) => s.queue.includes(p.id)))
  check(
    s.stock.every(
      (n, i) => queued.filter((p) => p.item === i).reduce((sum, p) => sum + (p.units || 1), 0) <= n,
    ),
  )
  return s
}

// V1 is never edited. Only write V2 after explicit New Game or Continue.
export function readSave(storage) {
  const current = storage.getItem(saveKey)
  if (current !== null) return { state: restore(current) }
  const v2 = storage.getItem('pet-shop-empire:v2')
  if (v2 !== null) return { state: restore(v2) }
  const old = storage.getItem(legacyKey)
  return old === null ? {} : { state: migrate(old), legacy: true }
}
