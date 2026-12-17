// Illustrated HUD icons, with shared SVG gradients defined once in the page.
const colors = {
  sun: ['#fff36a', '#ffad05'],
  sky: ['#64ecff', '#2083f4'],
  pink: ['#ff9984', '#f43d48'],
  green: ['#bcf566', '#4dc644'],
  wood: ['#ffd986', '#df833d'],
  ocean: ['#66fbe7', '#1392bb'],
}
export const defs =
  '<svg width="0" height="0" style="position:absolute"><defs>' +
  Object.entries(colors)
    .map(
      ([id, [a, b]]) =>
        `<linearGradient id="g${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`,
    )
    .join('') +
  '</defs></svg>'
const star =
  'M32 4 Q35 4 41 20 L57 22 Q64 23 58 30 L47 41 L50 56 Q51 63 44 59 L32 52 L18 59 Q12 62 14 54 L17 41 L5 29 Q0 23 8 22 L23 20 Q29 4 32 4Z'
const icons = {
  build:
    '<path d="M7 24L32 6L57 24V54H7Z" fill="url(#gwood)" stroke="#924423"/><path d="M19 59L12 52L41 19L49 27Z" fill="url(#gsky)" stroke="#20588b"/><path d="M29 12L38 3L60 25L51 34Z" fill="url(#gsun)" stroke="#994a20"/><path d="M36 12L51 27" stroke="#fff0af"/>',
  level: `<path d="${star}" fill="url(#gsky)" stroke="white" stroke-width="5"/><path d="${star}" fill="none" stroke="#2367bc" stroke-width="2"/>`,
  star: `<path d="${star}" fill="url(#gsun)" stroke="#df8420"/>`,
  cash: `<circle cx="32" cy="33" r="28" fill="#f39514" stroke="#c17012"/><circle cx="32" cy="30" r="27" fill="url(#gsun)" stroke="#ffcc39"/><circle cx="32" cy="30" r="20" fill="#ffb212" stroke="#e68d00"/><path d="M25 45V16H34C46 16 46 33 34 33H25M18 22H47M18 27H47" fill="none" stroke-width="4" stroke="#fff8b0"/><path d="M11 18Q17 7 30 6" fill="none" stroke="#fff8c2" stroke-width="4"/>`,
  gems: `<path d="M4 24L16 8H48L60 24L32 56Z" fill="url(#gsky)" stroke="#1374bf" stroke-width="4"/><path fill="#caffff" d="M5 24L19 23L32 9L16 10Z"/><path fill="#39e6ff" d="M19 23L32 9L45 23L32 53Z"/><path fill="#1296f3" d="M45 23L59 24L32 54Z"/><path d="M5 24H59M16 10L32 53L48 10" fill="none" stroke="#bdffff" stroke-width="2"/>`,
  shop: `<rect x="9" y="20" width="46" height="36" rx="4" fill="url(#gwood)" stroke="#963f28"/><rect x="16" y="31" width="16" height="16" rx="2" fill="url(#gocean)" stroke="#99482c"/><path d="M36 55V33H49V55" fill="#934b31" stroke="#99482c"/><path d="M39 36H46V44H39" fill="#78ebff"/><path d="M5 20L13 7H51L59 20V24Q54 33 48 26Q43 32 37 26Q32 33 27 26Q21 32 16 26Q9 33 5 24Z" fill="url(#gpink)" stroke="#9a3b30"/><path d="M21 8H28L27 24Q22 31 16 24V20ZM36 8H43L48 20V24Q42 31 37 24Z" fill="#fff9d8"/><path d="M6 56H58" stroke="#86402c" stroke-width="5"/><path d="M10 54H54" stroke="#ffe5a2"/>`,
  inventory: `<path d="M9 19L32 9L55 19V46L32 59L9 46Z" fill="#b9682c" stroke="#89401e"/><path d="M9 20L32 31V58L9 46Z" fill="url(#gwood)" stroke="#994924"/><path d="M9 19L32 9L55 19L32 31Z" fill="#834325" stroke="#994924"/><path d="M9 19L3 11L24 3L32 9L41 3L61 11L55 19L32 9Z" fill="#ffbd58" stroke="#9a4b26"/><circle cx="23" cy="19" r="8" fill="url(#gpink)" stroke="#af412b"/><path d="M30 26L33 12L43 13L46 26Z" fill="url(#gocean)" stroke="#166d91"/><path d="M9 19L32 29L55 19L62 28L39 40L32 30L25 40L2 28Z" fill="url(#gwood)" stroke="#98491b"/><path d="M17 43L24 47" stroke="#fff4c4" stroke-width="4"/>`,
  upgrades: `<path d="M38 4L61 28H49V52H28V28H17Z" fill="url(#gsky)" stroke="#145ea4"/><path d="M21 16L41 39H31V58H12V39H2Z" fill="url(#ggreen)" stroke="#2c833b"/><path d="M11 35L21 23L26 29" fill="none" stroke="#e4ffa3"/><path d="M43 12L53 23" stroke="#b8ffff"/>`,
  missions: `<rect x="11" y="9" width="42" height="50" rx="6" fill="url(#gwood)" stroke="#954421"/><rect x="16" y="14" width="32" height="39" rx="3" fill="#fff7df" stroke="#bd652d"/><path d="M21 17V10H26Q32 -3 38 10H43V17Z" fill="url(#gocean)" stroke="#15597e"/><path d="M22 27H41M22 35H35M22 43H29" stroke="#9fb2c4"/><path d="${star}" transform="translate(28 25) scale(.59)" fill="url(#gsun)" stroke-width="5" stroke="#d27510"/>`,
  smile: `<circle cx="32" cy="32" r="28" fill="url(#gsun)" stroke="#e69c1e"/><path d="M21 21V28M43 21V28M19 38Q32 54 45 38" fill="none" stroke="#7c4223" stroke-width="5"/>`,
  day: `<circle cx="32" cy="32" r="17" fill="url(#gsun)" stroke="#ffab09"/><path d="M32 3V8M32 56V61M3 32H8M56 32H61M11 11L15 15M49 49L53 53M53 11L49 15M15 49L11 53" stroke="#ffab09" stroke-width="5"/>`,
  night: `<path d="M27 6A27 27 0 1 0 58 38Q25 46 27 6" fill="url(#gsun)" stroke="#e38424"/>`,
  settings: `<path d="M26 5H38L40 13L47 16L55 14L61 25L54 32V37L59 43L52 53L44 50L39 53L37 60H25L23 52L16 49L10 52L4 41L10 35V28L4 22L11 12L19 15L25 12Z" stroke="#365474" fill="#8aa8c3"/><circle cx="32" cy="32" r="11" fill="white" stroke="#365474"/>`,
  home: `<g fill="none" stroke="#345677" stroke-width="5"><circle cx="32" cy="32" r="19"/><path d="M32 4V19M32 45V60M4 32H19M45 32H60"/></g><circle cx="32" cy="32" r="6" fill="#345677"/>`,
  close: '<path d="M15 15L49 49M49 15L15 49" stroke="#486080" stroke-width="9"/>',
  arrow: '<path d="M24 16L40 32L24 48" stroke="#486080" fill="none" stroke-width="9"/>',
}
export const icon = (name) =>
  `<svg class="icon ${name}" viewBox="0 0 64 64" aria-hidden="true" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
