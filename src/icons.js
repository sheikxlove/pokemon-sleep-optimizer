// ============================================================================
// src/icons.js
// Self-Contained Inline SVG Icon Library (Lucide Icons)
// Maps Game Metrics & UI Effects Directly to Crisp Inline SVGs
// ============================================================================

export const LUCIDE_ICONS = {
  // 1. Strength / Direct Damage
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>',
  sparkles: '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path><path d="M5 3v4"></path><path d="M19 17v4"></path><path d="M3 5h4"></path><path d="M17 19h4"></path>',
  sparkle: '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path>',

  // 2. Berries / Berry Output / Berry Burst
  cherry: '<path d="M2 17a5 5 0 0 0 10 0c0-2.76-2.5-5-5-3-2.5-2-5 .24-5 3Z"></path><path d="M12 17a5 5 0 0 0 10 0c0-2.76-2.5-5-5-3-2.5-2-5 .24-5 3Z"></path><path d="M7 14c3.22-2.91 4.29-8.75 5-12 1.66 2.38 4.94 9 5 12"></path><path d="M22 9c-4.29 0-7.14-2.33-10-7 5.71 0 10 4.67 10 7Z"></path>',
  circleDot: '<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="1"></circle>',

  // 3. Ingredients / Magnet
  utensilsCrossed: '<path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8Z"></path><path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7"></path><path d="m2.1 21.8 6.4-6.3"></path><path d="m19 5-7 7"></path>',
  carrot: '<path d="M2.27 21.7s9.87-3.5 12.73-6.36a4.5 4.5 0 0 0-6.36-6.37C5.77 11.84 2.27 21.7 2.27 21.7z"></path><path d="M8.64 14l-2.05-2.04"></path><path d="M15.34 15l-2.05-2.05"></path><path d="M22 2s-1.33 2.67-2.67 4c-1.33 1.33-4 2.67-4 2.67"></path><path d="M15.33 2s1.34 2.67 2.67 4c1.33 1.33 4 2.67 4 2.67"></path>',

  // 4. Cooking Pot / Pot Expansion
  cookingPot: '<path d="M2 12h20"></path><path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"></path><path d="m4 8 16-4"></path><path d="m8.86 6.78-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8"></path>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path>',
  flameKindling: '<path d="M12 2c1 3 2.5 3.5 3.5 4.5A5 5 0 0 1 17 10a5 5 0 1 1-10 0c0-.3 0-.6.1-.9a2 2 0 0 1 1.9-1.6c1 0 1.5.5 1.5 1.5"></path><path d="m4 22 16-6"></path><path d="m20 22-16-6"></path>',

  // 5. Energy / Recovery (Self & Team)
  heartPulse: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"></path>',
  activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.48 12H2"></path>',

  // 6. Zone Multipliers / Berry Zone / All Specialty
  orbit: '<circle cx="12" cy="12" r="3"></circle><circle cx="19" cy="5" r="2"></circle><circle cx="5" cy="19" r="2"></circle><path d="M10.4 21.9a10 10 0 0 0 9.94-8.4"></path><path d="M13.6 2.1a10 10 0 0 0-9.94 8.4"></path>',
  radio: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"></path><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"></path><circle cx="12" cy="12" r="2"></circle><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"></path><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"></path>',

  // 7. Dream Shards
  gem: '<path d="M6 3h12l4 6-10 13L2 9Z"></path><path d="M11 3 8 9l4 13 4-13-3-6"></path><path d="M2 9h20"></path>',
  coins: '<circle cx="8" cy="8" r="6"></circle><path d="M18.09 10.37A6 6 0 1 1 10.34 18"></path><path d="M7 6h1v4"></path><path d="m16.71 13.88.7.71-2.82 2.82"></path>',

  // UI Navigation & Control Icons
  search: '<circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>',
  bookOpen: '<path d="M12 7v14"></path><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"></path>',
  scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"></path><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"></path><path d="M7 21h10"></path><path d="M12 3v18"></path><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"></path>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
  plus: '<path d="M5 12h14"></path><path d="M12 5v14"></path>',
  check: '<polyline points="20 6 9 17 4 12"></polyline>',
  x: '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>',
  clock: '<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>',
  package: '<path d="m7.5 4.27 9 5.15"></path><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><path d="m3.3 7 8.7 5 8.7-5"></path><path d="M12 22V12"></path>',
  refreshCw: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path><path d="M8 16H3v5"></path>',
  filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>',
  alertTriangle: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',

  // Replacements for generic text emojis (chart / star / island)
  barChart: '<path d="M3 3v18h18"></path><path d="M18 17V9"></path><path d="M13 17V5"></path><path d="M8 17v-3"></path>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>',
  mapPin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle>',
  soup: '<path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z"></path><path d="M7 21h10"></path><path d="M19.5 12 22 6"></path><path d="M16.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.73 1.62"></path><path d="M11.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62"></path><path d="M6.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.74 1.62"></path>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path>',
  cake: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"></path><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"></path><path d="M2 21h20"></path><path d="M7 8v3"></path><path d="M12 8v3"></path><path d="M17 8v3"></path><path d="M7 4h.01"></path><path d="M12 4h.01"></path><path d="M17 4h.01"></path>',

  // Mealtime & Clear SVGs (Zero-Emoji Policy)
  sunrise: '<path d="M12 2v6"></path><path d="m4.93 10.93 1.41 1.41"></path><path d="m19.07 10.93-1.41 1.41"></path><path d="M2 18h20"></path><path d="M20 22H2"></path><path d="M8 18a4 4 0 0 1 8 0"></path>',
  sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>',
  trash2: '<path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line>',
  xCircle: '<circle cx="12" cy="12" r="10"></circle><path d="m15 9-6 6"></path><path d="m9 9 6 6"></path>',

  // Event Planner & Management SVGs
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline>'
};

// Aliases mapping game concepts & legacy emoji/placeholder names to Lucide icons
export const ICON_MAP = {
  // 1. Strength / Direct Damage
  strength: 'zap',
  direct_damage: 'sparkles',
  zap: 'zap',
  sparkles: 'sparkles',
  sparkle: 'sparkle',

  // 2. Berries / Berry Output / Berry Burst
  berries: 'cherry',
  berry: 'cherry',
  berry_output: 'cherry',
  berry_burst: 'cherry',
  cherry: 'cherry',
  circle_dot: 'circleDot',
  circledot: 'circleDot',

  // 3. Ingredients / Magnet
  ingredients: 'utensilsCrossed',
  ingredient: 'utensilsCrossed',
  ingredient_magnet: 'utensilsCrossed',
  magnet: 'utensilsCrossed',
  utensils_crossed: 'utensilsCrossed',
  utensilscrossed: 'utensilsCrossed',
  carrot: 'carrot',

  // 4. Cooking Pot / Pot Expansion
  cooking_pot: 'cookingPot',
  cookingpot: 'cookingPot',
  pot: 'cookingPot',
  pot_expansion: 'cookingPot',
  flame: 'flame',
  flame_kindling: 'flameKindling',

  // 5. Energy / Recovery (Self & Team)
  energy: 'heartPulse',
  energy_recovery: 'heartPulse',
  heart_pulse: 'heartPulse',
  heartpulse: 'heartPulse',
  activity: 'activity',

  // 6. Zone Multipliers / Berry Zone / All Specialty
  zone: 'orbit',
  zone_multiplier: 'orbit',
  berry_zone: 'orbit',
  orbit: 'orbit',
  radio: 'radio',
  all: 'orbit',
  all_specialty: 'orbit',

  // 7. Tasty Chance / Critical Cooking
  tasty_chance: 'sparkle',
  tasty: 'sparkle',
  crit_rate: 'sparkle',
  crit: 'sparkle',

  // 8. Dream Shards
  dream_shards: 'gem',
  dreamshards: 'gem',
  shards: 'gem',
  gem: 'gem',
  coins: 'coins',

  // UI Icons
  search: 'search',
  pokedex: 'bookOpen',
  book_open: 'bookOpen',
  bookopen: 'bookOpen',
  comparison: 'scale',
  scale: 'scale',
  team: 'users',
  users: 'users',
  plus: 'plus',
  check: 'check',
  x: 'x',
  clock: 'clock',
  inventory: 'package',
  package: 'package',
  refresh: 'refreshCw',
  refresh_cw: 'refreshCw',
  refreshcw: 'refreshCw',
  filter: 'filter',
  warning: 'alertTriangle',
  alert: 'alertTriangle',

  // Generic emoji replacements
  bar_chart: 'barChart',
  barchart: 'barChart',
  chart: 'barChart',
  stats: 'barChart',
  star: 'star',
  aura: 'star',
  map_pin: 'mapPin',
  mappin: 'mapPin',
  island: 'mapPin',
  curry: 'soup',
  soup: 'soup',
  salad: 'leaf',
  leaf: 'leaf',
  dessert: 'cake',
  cake: 'cake',
  breakfast: 'sunrise',
  lunch: 'sun',
  dinner: 'moon',
  sunrise: 'sunrise',
  sun: 'sun',
  moon: 'moon',
  trash: 'trash2',
  trash2: 'trash2',
  x_circle: 'xCircle',
  xcircle: 'xCircle',
  calendar: 'calendar',
  sliders: 'sliders',
  settings: 'settings',
  bookmark: 'bookmark',
  save: 'save'
};

/**
 * Render a self-contained inline SVG icon with standard Lucide attributes
 * @param {string} name - Icon name or mapped concept (e.g. 'zap', 'strength', 'cooking_pot', 'berries')
 * @param {object} [options] - Rendering options
 * @param {number} [options.size=16] - Icon width and height in px
 * @param {string} [options.className=''] - Extra CSS classes
 * @param {string} [options.color='currentColor'] - SVG stroke color
 * @param {number} [options.strokeWidth=2] - SVG stroke width
 * @param {boolean} [options.ariaHidden=true] - aria-hidden attribute
 * @param {string} [options.title=''] - Optional title tooltip
 * @param {string} [options.label=''] - If provided, wraps icon + label in an inline-flex container
 * @returns {string} HTML string containing the SVG or wrapped element
 */
export function renderIcon(name, options = {}) {
  const {
    size = 16,
    className = '',
    color = 'currentColor',
    strokeWidth = 2,
    ariaHidden = true,
    title = '',
    label = ''
  } = options;

  const resolvedKey = ICON_MAP[name] || name;
  const iconDef = LUCIDE_ICONS[resolvedKey] || LUCIDE_ICONS[name] || LUCIDE_ICONS.zap;

  const defaultClasses = 'w-4 h-4 inline-block align-middle';
  const finalClass = className ? `${defaultClasses} ${className}` : defaultClasses;

  const titleAttr = title ? `<title>${title}</title>` : '';
  const ariaAttr = ariaHidden ? 'aria-hidden="true"' : '';

  const svgHtml = `<svg class="lucide-icon ${finalClass}" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" ${ariaAttr}>${titleAttr}${iconDef}</svg>`;

  if (label) {
    return `<span class="inline-flex items-center gap-1.5 align-middle">${svgHtml}<span>${label}</span></span>`;
  }
  return svgHtml;
}

/**
 * Render a metric label with a Lucide icon in a unified inline-flex container
 * @param {string} metricKey - Metric name (e.g., 'strength', 'energy', 'tasty_chance', etc.)
 * @param {string} text - Metric text or value
 * @param {object} [options] - Additional renderIcon options
 * @returns {string} HTML string
 */
export function renderMetricWithIcon(metricKey, text, options = {}) {
  const iconHtml = renderIcon(metricKey, options);
  return `<span class="inline-flex items-center gap-1.5 align-middle">${iconHtml}<span>${text}</span></span>`;
}

export const SPECIALTY_ICON_META = {
  Berries: { src: 'assets/icons/Berry Icon.webp', cls: 'spec-berry', alt: 'Berries' },
  Ingredients: { src: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing', alt: 'Ingredients' },
  Skills: { src: 'assets/icons/Skill Icon.webp', cls: 'spec-skill', alt: 'Skills' },
  All: { src: 'assets/icons/All Speciality Icon.webp', cls: 'spec-all', alt: 'All Specialty' }
};

/**
 * Render a unified circular colored Specialty icon badge using the official WebP specialty icons.
 * @param {string} specialty - 'Berries' | 'Ingredients' | 'Skills' | 'All' (also accepts 'Berry'/'Ingredient'/'Skill'/'AllSpec')
 * @param {object} [options] - { size: 'xs'|'sm'|'md'|'lg', className: '' }
 * @returns {string} HTML <img> string
 */
export function renderSpecialtyIcon(specialty, options = {}) {
  const raw = String(specialty || '').trim().toLowerCase();
  let key = null;
  if (raw.startsWith('berr')) key = 'Berries';
  else if (raw.startsWith('ing')) key = 'Ingredients';
  else if (raw.startsWith('skill')) key = 'Skills';
  else if (raw === 'all' || raw === 'allspec' || raw === 'all-spec' || raw === 'all specialty') key = 'All';
  if (!key) return '';
  const meta = SPECIALTY_ICON_META[key];
  const sizeCls = options.size ? `spec-size-${options.size}` : '';
  const extraCls = options.className ? ` ${options.className}` : '';
  return `<img src="${meta.src}" class="spec-badge-icon ${meta.cls}${sizeCls ? ' ' + sizeCls : ''}${extraCls}" alt="${meta.alt}" loading="lazy" onerror="this.style.display='none'" />`;
}

// Global browser registration
if (typeof window !== 'undefined') {
  window.renderIcon = renderIcon;
  window.renderMetricWithIcon = renderMetricWithIcon;
  window.renderSpecialtyIcon = renderSpecialtyIcon;
  window.SPECIALTY_ICON_META = SPECIALTY_ICON_META;
  window.LUCIDE_ICONS = LUCIDE_ICONS;
  window.ICON_MAP = ICON_MAP;
}

