import { catalog, storage, counterOf } from './layout.js'
import { capacity, products, collect, refill, receive, occupied } from './game.js'
export function jobs(s, world, getGame, changed, ui) {
  const markers = document.createElement('div')
  document.body.append(markers)
  markers.className = 'markers'
  let signature = ''
  const bar = document.createElement('div'),
    panel = document.createElement('div')
  bar.id = 'jobs'
  panel.id = 'station'
  document.body.append(bar, panel)
  let mode = '',
    change = 0,
    customerId,
    ctx,
    cache = '',
    pins = ''
  const b = (key, text, disabled = false) =>
    `<button data-job="${key}" ${disabled ? 'disabled' : ''}>${text}</button>`
  function beep(freq) {
    if (!window.AudioContext) return
    ctx ??= new AudioContext()
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.value = 0.06
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.12)
  }
  function close() {
    mode = ''
    if (getGame()) getGame().manual = null
    world.exit()
    document.body.classList.remove('working')
    panel.hidden = true
  }
  function show(name) {
    mode = name
    panel.hidden = false
    document.body.classList.add('working')
    if (name === 'B1') world.basement()
    draw()
  }
  function visit(f) {
    if (!f) return
    close()
    const def = catalog[f.type]
    if (def.till) {
      if (s.staff.some((e) => e.job === f.type && e.stage !== 'off'))
        return ui.notify('Staffed · Unassign in Team to take over')
      getGame().manual = f.type
    }
    if (!world.visit(s, f, () => show(def.till ? 'POS' : String(def.item)))) {
      close()
      ui.notify('No route · recenter and retry')
    } else ui.notify('Walking to ' + def.name)
  }
  function draw() {
    const game = getGame(),
      p = game.customer
    if (customerId !== p?.id) {
      customerId = p?.id
      change = 0
    }
    markers.hidden = !!mode || !!s.draft || s.step !== 'done'
    if (!markers.hidden) {
      const list = s.furniture.filter((f) => catalog[f.type].slots || catalog[f.type].till)
      const key = [list.map((f) => f.id), ...s.stock, ...list.map((f) => game.line(f.type).length)].join()
      if (key !== signature) {
        signature = key
        markers.innerHTML = list
          .map((f) => {
            const d = catalog[f.type],
              n = d.till ? game.line(f.type).length : s.stock[d.item]
            const color = d.till ? (n ? 'red' : 'green') : !n ? 'red' : n < 3 ? 'orange' : 'green'
            return (
              '<button class="' +
              color +
              '" data-job="visit:' +
              f.id +
              '">' +
              (d.till ? (f.type === 'express' ? 'Fast ' : 'Till ') : '') +
              n +
              '</button>'
            )
          })
          .join('')
      }
      list.forEach((f, i) => {
        const [x, y] = world.project(f.x, catalog[f.type].till ? 2.35 : 3.3, f.z)
        markers.children[i].style.transform =
          'translate(' + Math.round(x - 17) + 'px,' + Math.round(y - 20) + 'px)'
      })
    }
    const pending = s.deliveries.filter((o) => !o.received)
    const ready = pending.filter((o) => !o.left)
    const time = pending.length ? Math.ceil(Math.min(...pending.map((o) => o.left))) : 0
    const status = ready.length ? 'Receive ' + ready.length : time ? time + 's' : 'B1'
    bar.hidden = !!s.draft || (!s.step.startsWith('refill:') && s.step !== 'done') || !!mode
    const strip =
      b('B1', status) +
      (counterOf(s) ? b('till', 'Till · ' + game.queue.length) : '') +
      (s.box ? b('take:' + s.box.i, 'Carry ' + s.box.n) : '')
    if (strip !== pins) {
      bar.innerHTML = strip
      pins = strip
    }
    bar.classList.toggle('waiting', !!p)
    if (!mode) return
    let html = ''
    if (mode === 'POS') {
      html = '<strong>Checkout · ' + game.line(game.manual).length + ' waiting</strong>'
      if (!p) html += ' Waiting for a shopper…'
      else {
        html += ' · ' + products[p.item].name + '<br>'
        if ((p.scans || 0) < (p.units || 1))
          html +=
            b('scan', 'Scan barcode · ' + (p.scans || 0) + '/' + (p.units || 1) + ' · ₱' + (p.scanned || 0)) +
            ' <span id="patience"></span>'
        else if (p.method === 'card') html += b('card', 'Confirm card · ₱' + p.scanned)
        else {
          const due = p.tender - p.scanned
          html +=
            `Total ₱${p.scanned} · Paid ₱${p.tender}<br>Change ₱${change} / ₱${due}<br>` +
            [50, 20, 10, 5, 1].map((n) => b('coin:' + n, '₱' + n)).join('') +
            '<br>' +
            b('clear', 'Clear') +
            b('cash', 'Give change', change !== due)
        }
      }
    } else if (mode === 'B1') {
      html = `<strong>Basement · ${occupied(s)} / ${storage(s)} reserved</strong><br>`
      if (pending.length)
        html += b('receive', ready.length ? 'Receive boxes' : 'Delivery in ' + time + 's', !ready.length)
      if (s.box)
        html +=
          b('take:' + s.box.i, 'Carry ' + products[s.box.i].name + ' to shelf') + b('return', 'Put back')
      else
        html += products
          .map((v, i) =>
            b(
              'collect:' + i,
              v.name + ' · ' + s.reserve[i],
              !s.reserve[i] || s.stock[i] >= capacity(s, i) || !['done', 'refill:' + i].includes(s.step),
            ),
          )
          .join('')
    } else {
      const i = Number(mode)
      html = `<strong>${products[i].name} · ${s.stock[i]}/${capacity(s, i)}</strong><br>`
      if (s.box?.i === i) html += b('one', 'Place one') + b('all', 'Stock all · ' + s.box.n)
      else html += b('B1', 'Collect from B1')
    }
    html += b('exit', 'Exit')
    if (cache !== html) {
      panel.innerHTML = html
      cache = html
    }
    const patience = panel.querySelector('#patience')
    if (patience) patience.textContent = Math.ceil(p.patience ?? 100) + 's'
  }
  function handle(value) {
    const [a, n] = value.split(':'),
      i = Number(n),
      game = getGame()
    if (a === 'visit') return visit(s.furniture.find((f) => f.id === i))
    if (a === 'exit') {
      close()
      return
    }
    if (a === 'B1') return show('B1')
    if (a === 'till') {
      const game = getGame()
      const available = s.furniture.filter(
        (f) => catalog[f.type].till && !s.staff.some((e) => e.job === f.type && e.stage !== 'off'),
      )
      return visit(available.find((f) => game.head(f.type)) ?? available[0] ?? counterOf(s))
    }
    if (a === 'take') return visit(s.furniture.find((f) => catalog[f.type].item === i))
    if (a === 'collect' && !collect(s, i)) ui.notify('Stocker already assigned')
    if (a === 'return' && s.box) {
      s.reserve[s.box.i] += s.box.n
      s.paidReserve[s.box.i] += s.box.paid
      s.box = null
    }
    if (a === 'receive') receive(s)
    if (a === 'coin') change += i
    if (a === 'clear') change = 0
    if (a === 'scan' && game.scan()) beep(1150)
    if (['cash', 'card'].includes(a) && game.pay(a, change)) {
      beep(720)
      ui.notify('Payment approved')
    }
    if (a === 'one' || a === 'all') {
      if (refill(s, Number(mode), a === 'one' ? 1 : Infinity)) beep(580)
      if (!s.box) close()
    }
    changed()
    draw()
  }
  document.addEventListener('click', (e) => {
    if (e.target.dataset.job) handle(e.target.dataset.job)
  })
  close()
  return { draw, visit, close, show }
}
