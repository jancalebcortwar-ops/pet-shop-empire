// Coordinates are floor tile centers. Rotation is in clockwise quarter turns
// with 0 facing toward the road.
export const catalog = {
  dog: { name: 'Dog food shelf', price: 1100, item: 0, slots: 8, level: 1, home: [-3, -4, 0] },
  cat: { name: 'Cat food shelf', price: 1100, item: 1, slots: 8, level: 1, home: [1, -4, 0] },
  till: { name: 'Cashier counter', price: 2000, till: true, level: 1, home: [2, 2, 0] },
  rack: { name: 'Storage rack', price: 850, storage: 24, level: 1, home: [-4, 0, 1] },
  plant: { name: 'Palm planter', price: 280, small: true, level: 1, home: [-4, 4, 0] },
  lamp: { name: 'Golden lamp', price: 420, small: true, level: 1, home: [3, 4, 0] },
  toys: { name: 'Pet accessories', price: 1650, item: 2, slots: 8, level: 2, home: [-4, 0, 1] },
  puppy: { name: 'Puppy bed', price: 950, small: true, level: 2, home: [-4, 3, 0] },
  bigDog: { name: 'Dog food tower', price: 2600, item: 0, slots: 16, level: 3, home: [-3, -2, 0] },
  bigCat: { name: 'Cat food tower', price: 2600, item: 1, slots: 16, level: 3, home: [1, -2, 0] },
  express: { name: 'Express counter', price: 4800, till: true, level: 5, home: [2, 2, 0] },
}
export const entrance = [-1, 5]
export const counterOf = (s) => s.furniture.find((f) => catalog[f.type].till)
export const storage = (s) => 24 + s.furniture.reduce((n, f) => n + (catalog[f.type].storage || 0), 0)
export const total = (arr) => arr.reduce((a, b) => a + b, 0)
export const renovating = (s) => s.status === 'closed' || s.status === 'report'
export const directions = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
]
export const offset = (f, n = 1) => {
  const [dx, dz] = directions[f.r]
  return [f.x + dx * n, f.z + dz * n]
}
export const service = (f) => offset(f, catalog[f.type].till ? -1 : 1)
export function footprint(f) {
  if (catalog[f.type].small) return [[f.x, f.z]]
  const [dx, dz] = directions[f.r]
  return [-1, 0, 1].map((n) => [f.x + n * dz, f.z - n * dx])
}
const key = ([x, z]) => x + ',' + z
const doorway = new Set(['-2,5', '-1,5', '0,5', '1,5', '-1,4', '0,4'])
export function floor(s, items = s.furniture) {
  const blocked = new Set(),
    maxX = s.expanded ? 5 : 3
  const within = ([x, z]) => x >= -5 && x <= maxX && z >= -5 && z <= 5
  const walkable = (p) => within(p) && !blocked.has(key(p))
  const access = []
  const tills = []
  for (const f of items) {
    const def = catalog[f.type]
    const cells = footprint(f)
    if (def.till) {
      if (tills.some((t) => t.type === f.type)) return { error: 'One register of each type' }
      tills.push(f)
      cells.push(offset(f)) // cashier needs a separate tile behind the register
    }
    for (const p of cells) {
      if (!within(p)) return { error: 'Choose a tile inside your shop' }
      if (doorway.has(key(p))) return { error: 'Keep the glass doors clear' }
      if (blocked.has(key(p))) return { error: 'Furniture overlaps' }
      blocked.add(key(p))
    }
    if (!def.small) access.push(service(f))
  }
  // Use the same walkable cells for validation, queueing and actual visits.
  function search(start, goal) {
    const cells = [start],
      parents = new Map([[key(start), null]])
    for (const p of cells) {
      if (goal && key(p) === key(goal)) break
      for (const [dx, dz] of directions) {
        const next = [p[0] + dx, p[1] + dz]
        if (!walkable(next) || parents.has(key(next))) continue
        parents.set(key(next), p)
        cells.push(next)
      }
    }
    return { parents, cells }
  }
  function path(start, end) {
    const { parents } = search(start, end)
    if (!parents.has(key(end))) throw Error('Unreachable destination')
    const result = []
    for (let p = end; parents.get(key(p)); p = parents.get(key(p))) result.push(p)
    return result.reverse()
  }
  const reachable = search(entrance).parents
  if (access.some((p) => !reachable.has(key(p)) || doorway.has(key(p))))
    return { error: 'Leave a clear aisle to every display and checkout' }
  if (new Set(access.map(key)).size !== access.length) return { error: 'Leave separate service tiles' }
  let queue = []
  const lanes = {},
    used = new Set()
  for (const till of tills) {
    const [x, z] = offset(till)
    if (!directions.some(([dx, dz]) => reachable.has(key([x + dx, z + dz]))))
      return { error: 'Leave a way behind the counter' }
    const first = service(till)
    const free = (p) =>
      walkable(p) && !used.has(key(p)) && !doorway.has(key(p)) && !access.some((a) => key(a) === key(p))
    queue = [first]
    for (let i = 2; i <= 7; i++) {
      const p = offset(till, -i)
      if (!free(p)) break
      queue.push(p)
    }
    if (queue.length < 2) return { error: 'Leave two clear tiles in front of checkout' }
    for (const p of search(first).cells) {
      if (queue.length >= 7) break
      if (free(p) && !queue.some((a) => key(a) === key(p))) queue.push(p)
    }
    if (queue.length < 7) return { error: 'Leave more queuing space' }
    lanes[till.type] = queue
    queue.forEach((p) => used.add(key(p)))
  }
  return { path, queue, walkable, lanes, reachable }
}
// Reserve just enough capital to replace any missing essential after a sale.
export function minimumCash(s) {
  return (
    (counterOf(s) ? 0 : catalog.till.price) +
    (s.furniture.some((f) => catalog[f.type].slots) ? 0 : catalog.dog.price)
  )
}
export function previewError(s, f = s.draft) {
  if (!renovating(s)) return 'Wait until the store is closed'
  if (
    !f ||
    !Number.isInteger(f.x) ||
    !Number.isInteger(f.z) ||
    !directions[f.r] ||
    !Object.hasOwn(catalog, f.type)
  )
    return 'Select a floor tile'
  const def = catalog[f.type]
  if (!f.id && s.level < def.level) return 'Requires level ' + def.level
  if (!f.id && s.cash < def.price) return 'Insufficient funds'
  if (f.id && !s.furniture.some((a) => a.id === f.id && a.type === f.type)) return 'Unknown fixture'
  const furniture = [...s.furniture.filter((a) => a.id !== f.id), f]
  if (!f.id && s.cash - def.price < minimumCash({ furniture }))
    return 'Reserve funds for a register and shelf'
  return floor(s, furniture).error
}
export function suggest(s, f) {
  const [x, z, r] = catalog[f.type].home
  const options = [{ x, z, r }]
  for (let i = 0; i < 4; i++)
    for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) options.push({ x: k, z: j, r: (r + i) % 4 })
  for (const option of options) {
    const candidate = { ...f, ...option }
    if (!previewError(s, candidate)) return candidate
  }
  return { ...f, x, z, r }
}
export const refund = (f) => Math.floor(catalog[f.type].price * 0.75)
export const wingCost = 3500
