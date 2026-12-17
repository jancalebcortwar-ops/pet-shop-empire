// Keep the next required action in the save, including unfinished placements.
export const steps = [
  [
    'welcome',
    'Welcome to your empty shop! Start with ₱15,000 and build your first business.',
    'welcome',
    'Let’s go',
  ],
  ['pan', 'Drag across the shop to move your camera.', 'panHelp', 'Pan'],
  ['zoom', 'Pinch with two fingers to zoom. You can also use the wheel or Zoom button.', 'zoomHelp', 'Zoom'],
  ['select:dog', 'Choose the dog food shelf in Build. You only pay once it’s placed.', 'Build', 'Build'],
  ['rotate', 'Tap Rotate to turn your display toward the aisle.', 'rotate', 'Rotate'],
  ['place:dog', 'Tap a floor tile or keep the suggested spot. Confirm a green preview.', 'place', 'Place'],
  ['select:cat', 'Add a second display for cat food.', 'Build', 'Build'],
  ['place:cat', 'Place the cat food shelf with a free tile in front.', 'place', 'Place'],
  ['select:till', 'Choose the cashier counter so customers can pay.', 'Build', 'Build'],
  ['place:till', 'Keep room for the cashier and a queue. Use Suggest for a clear spot.', 'place', 'Place'],
  ['buy:0', 'Order four bags of dog food from Shop. They go into storage.', 'Shop', 'Order'],
  ['buy:1', 'Now order four bags of cat food.', 'Shop', 'Order'],
  [
    'refill:0',
    'Tap B1. Receive the delivery, collect dog food and carry it to the shelf.',
    'Inventory',
    'Restock',
  ],
  [
    'refill:1',
    'Return to B1. Collect cat food, carry it upstairs and stock the shelf.',
    'Inventory',
    'Restock',
  ],
  ['morning', 'Preparation starts at 6 AM. Jump to opening time at 8 AM.', 'morning', 'To 8 AM'],
  [
    'open',
    'You’re ready! Open the doors. Tap Till when shoppers queue. Scan, then take payment.',
    'open',
    'Open',
  ],
]
export const guide = (s) => steps.find(([action]) => action === s.step)
export function advance(s, action) {
  if (s.step !== action) return false
  s.step = steps[steps.findIndex(([key]) => key === action) + 1]?.[0] ?? 'done'
  return true
}
export const allowed = (s, action) => s.step === 'done' || s.step === action
