# PET SHOP EMPIRE V0.3B · Employee hiring and automation

Start with ₱15,000, 20 gems and an empty neighborhood shop. Name it, arrange the aisles and open for customers. Your first business day begins at 6 AM.

## Play the preview

Tap a floor tile to walk. Drag to pan, pinch to zoom and use the crosshair to reset. The game keeps running during workstation tasks. Settings and other dialogs pause it.

- **Deliveries** · Order packs of four in Shop. Close the panel for the 15-second simulation countdown. Open B1 and receive arrived boxes. Pending and carried items reserve storage.
- **Stocking** · Select a product in B1, then tap Carry to walk to its shelf. Place one unit or stock the whole box. Exit to change jobs. You can return leftovers in B1.
- **Checkout** · Tap Till to walk behind the counter. Scan each unit, confirm the simulated card charge or select the exact peso change. Clear corrects a mistake. A scanned sale stays pending when you exit. Return to finish payment before ending the day.
- **Queues** · Visitors approach from the sidewalk and can leave without buying. Counter upgrades add patience time for manual service.

## Managing employees

After the tutorial, tap **Team**. Hiring is optional. Hire a worker and assign a job separately. Tap the shift and break buttons to cycle through full-day, morning or afternoon shifts and 30-minute breaks. Unassign a register to take over manually. An employee waits if you already have that register open.

| Unlock | Hire | Fee | Daily wage |
| --- | --- | ---: | ---: |
| Level 3 | Cashier | ₱750 | ₱180 |
| Level 5 | Second cashier | ₱1,100 | ₱220 |
| Level 8 | Stocker | ₱1,500 | ₱250 |

Build the express counter separately. Either cashier can run either register. Tap its marker for manual service. Express accepts up to five units. The stocker collects up to eight units per trip from received B1 stock. Receive deliveries yourself first.

The first active shift costs a full day's wage per role. Workers wait if cash is short. Breaks and reassignment do not charge again. Late shifts finish remaining visits after 9 PM. Firing or interrupting a stocker returns outstanding stock to B1.

The stock clerk, janitor, guard and manager are roadmap entries only. Upper-floor businesses, monetization and music are outside this preview. The basement is a separate 3D pickup view. Stock is pooled per product. Shoppers may still intersect on shared paths.

## Run locally

Use Node.js 24, npm and a browser with WebGL 2. From the repository root, run these commands.

```sh
npm ci
npm run dev
```

Open the printed Vite URL with the path `/pet-shop-empire/`. To try Android Chrome on the same trusted Wi-Fi network, run `npm run dev -- --host` and open the network address. Portrait orientation is recommended. All models are procedural and the font is bundled locally. No server-side account, keys or paid assets are required.

## First day

1. Choose **New Game** and enter a shop name. Use **Settings → Rename store** later to update your 3D sign.
2. Follow the guide. Drag to pan, pinch or scroll to zoom and tap the crosshair to recenter. The guided camera buttons are alternatives for one-handed play.
3. Use **Build** to place a dog food shelf, a cat food shelf and a register. Tap a floor tile and rotate the preview. Green means the spot is usable. Red shows a conflict. **Suggest** finds a free spot. Only **Place** charges you.
4. Order both foods in **Shop** and receive and carry them through **B1**. The first fixtures and stock cost ₱4,720 together. That leaves ₱10,280.
5. Skip preparation to 8 AM and tap **Open shop**. The clock pauses during the guide, placement, dialogs and hidden tabs. During play it runs at four game minutes per second at 1×. Use the speed button for 4×.
6. Watch for the inventory alert. Keep ordering and restocking throughout the day. Lunch and evening bring more visitors. Arrivals taper from 8 PM and stop at 9 PM. Customers already inside can still finish their purchases.
7. After the last shopper leaves, review the report. Choose **Renovate** to keep managing the closed store. Reopen the report to **End Day** and sleep until 6 AM. Open manually each morning.

## Design and progression

- Build or rearrange fixtures before opening and after the last customer leaves. Tap a fixture or use **Build → My furniture** to move, rotate or sell it. Moving is free. Resale returns 75% of its catalog price and excess shelf stock goes back to storage.
- Leave the entrance clear, a service tile at each display, two queue tiles facing the counter and space for the cashier behind it. The floor planner and shoppers use the same grid. Routes are rebuilt for the new layout on opening.
- Displays share inventory by product category. Checkout is limited to one counter. Sell the current model to switch. Funds for missing essential fixtures are reserved. If a stocked display is unaffordable, a free emergency sample can restart sales.
- A new shop has 24 storage slots. Each rack adds 24. Decorate with lamps, planters and a puppy bed. Level 2 unlocks pet accessories and the first upgrade tier. Level 3 unlocks taller displays and the 22-tile east wing. Level 5 unlocks express checkout.
- Each sale grants 20 XP and raises satisfaction by two points. A lost sale costs eight points. Higher satisfaction increases arrivals. Leveling grants two gems. Claim milestone rewards in **Missions**.
- **Settings → Battery saver** reduces rendering resolution and frame rate for slower devices. **Replay tutorial** runs a separate practice shop. Return through Settings or finish practice by opening the doors.

## Daily accounting

Gross profit equals sales minus cost of products sold. Net profit subtracts operating expenses, hiring fees and wages from gross profit. Rent and utilities cost ₱180 plus ₱5 per placed fixture at closing, capped at the available unreserved cash. The report shows closing satisfaction, visitors served and lost, daily XP, and a separate cash reconciliation.

Buying stock reduces cash immediately. Its peso cost enters profit only when the product sells. Peso-funded units are consumed before gem-funded or free units, which have zero peso cost. Furniture, upgrades, expansion, resale and mission rewards appear in cash movement. Renovations after closing update the current day's cash totals until you sleep.

## Saves and V0.1 migration

Progress is stored in localStorage on the current browser and origin. Orders, layout changes, tutorial steps, payments and rewards save immediately. Periodic and page-hide snapshots include the clock, shoppers, pending routes and checkout order. There is no offline income or cloud sync.

**Continue Game** requires a valid save. V0.1 players can continue with their old balance, products, fixtures, upgrades, level, missions and clock. Their shop comes back closed with the east wing available. A new daily ledger starts at the imported balance. V0.1 did not track acquisition cost, so imported inventory uses the standard peso cost. Existing over-capacity reserves are retained. The old `pet-shop-empire:v1` entry stays untouched. V0.3 also reads V0.2 saves, writes separately to `pet-shop-empire:v3` and asks before replacing a save. An unreadable save disables Continue and is not overwritten automatically.

## Verification and GitHub Pages

```sh
npm test
npm run build
npm run preview
```

The Node tests exercise placement, customer routes and queues, tutorial checkpoints, inventory, progression, operating hours, profitability, multi-day closing, migration and save restoration. For a browser smoke test, play the guide, reload during placement and again during checkout, then fast-forward to the report. Check that a replay leaves the business unchanged.

Keep **Settings → Pages → Source** set to **GitHub Actions**. The [workflow](.github/workflows/pages.yml) tests and builds pull requests targeting `main`. A push or manual run on `main` also deploys `dist/` to [GitHub Pages](https://jancalebcortwar-ops.github.io/pet-shop-empire/). The base path is configured in `vite.config.js`.
