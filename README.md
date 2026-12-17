# PET SHOP EMPIRE · Business Simulator V0.1

Run a neighborhood pet shop in a mobile-first, isometric Three.js game. Start at level 1 with **₱5,000**, **20 gems**, eight items on each shelf and four more of each product in the stockroom.

<img src="docs/gameplay.jpg" alt="Customers carrying products to checkout in the cutaway shop" width="320">

## Run locally

Use Node.js 24 and npm. From the repository root, run the following commands.

```sh
npm ci
npm run dev
```

Open the Vite URL with the path `/pet-shop-empire/`. For a phone on the same trusted network, use `npm run dev -- --host` and open the printed network address. Use a current browser with WebGL 2 enabled. Portrait Chrome on Android is the target. No backend, accounts, API keys or paid assets are required.

## Play

- Drag to pan. Pinch or use the mouse wheel to zoom. Tap the crosshair to center the shop.
- Customers choose a shelf, pick up a product and join the checkout line. Stock is reserved on pickup. Checkout deducts one item and awards pesos and 20 XP. Each level earns two gems.
- **Shop** orders packs of four into the stockroom for pesos or gems. **Inventory** moves supplies onto shelves. Tap a shelf to manage it directly or tap the delivery boxes for inventory.
- **Upgrades** adds shelf space, increases prices and speeds up checkout. Tap the register to upgrade it directly. Each fixture has three upgrades.
- **Missions** awards cash and gems for milestones. Tap the objective above the bottom buttons to see progress or claim rewards.
- Empty shelves cost eight satisfaction points. Sales restore two points. Higher satisfaction brings customers more frequently. If you run out of all stock and cannot afford a pack, collect the free supplier sample in Shop and restock dog food.
- The clock runs at four in-game minutes per simulation second. The shop stays open through the night. Time pauses when the page is hidden.

## Saves

The game uses browser localStorage under `pet-shop-empire:v1`. Sales and management actions save immediately. The clock saves periodically and when the page is hidden. Progress belongs to the current browser and origin. Clearing site data removes it. Shoppers and pending pickups restart on reload. There is no offline income or cloud sync.

To start over, use **Settings → Reset game → Erase progress**.

## Test and build

```sh
npm test
npm run build
npm run preview
```

The Node tests exercise checkout order, reservation conflicts, satisfaction, upgrade limits, supplies, bankruptcy recovery, XP, mission rewards, save validation and a full simulated day. Vite builds static files in `dist/`. Check the production preview at `/pet-shop-empire/`.

For a browser smoke test, tap the dog food display, upgrade it, order supplies and refill it. Watch three sales, claim the first mission and reload. Check the balance, upgrade and claimed mission persist. Try drag, pinch, recenter and the reset confirmation in a disposable browser profile.

## GitHub Pages

In **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. The workflow in `.github/workflows/pages.yml` runs tests and builds pull requests targeting `main`. Pushes to `main` and manual runs on `main` also deploy `dist/`. The expected URL after a successful deployment is [jancalebcortwar-ops.github.io/pet-shop-empire/](https://jancalebcortwar-ops.github.io/pet-shop-empire/). The repository base path is set in `vite.config.js`.

## Implementation

- `src/game.js` contains the simulation and save schema. `src/main.js` connects it to the scene, browser lifecycle and local storage.
- `src/geometry.js`, `shop.js`, `town.js` and `people.js` construct original procedural models. `world.js` manages the camera, picking, lighting, animation and coin effects.
- `src/ui.js`, `icons.js` and `style.css` provide the controls and illustrated HUD. Nunito is bundled locally through Fontsource.
- The renderer targets about 30 frames per second, caps the drawing buffer, lowers pixel density after sustained slow frames, batches static geometry, reuses character meshes and refreshes the directional shadow map when fixtures change. Customer count is capped at seven. Mobile frame rates depend on the device.
