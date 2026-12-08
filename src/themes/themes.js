/* ============================================================
   THEMES (4) — in carousel order. Each real theme is a full set
   of color tokens (see src/themes/tokens.css for what each one
   is for). Ideally is the original look and the default.
   glow: 'neon' (Ideally), 'soft' (airy shadows) or 'flat'
   (no glow at all, like VS Code); --glow / --glow-bright are the
   colors the neon glows are drawn in, --today-ink is today's
   date (it can't rely on a glow in a flat theme).
   fx: 'sakura' grows roots around the side panel and sends a gust
   of petals across the screen whenever the tab changes (sakura.css).
   fx: 'scroll' dresses the app as a hanging scroll and paints an ink
   stroke on a tab change; Projects opens behind a sage dragon
   (scroll.css, scroll.js). favicon: 'seal' — a red seal stamp.
   fx: 'cyber' adds a neon grid, cut corners, HUD brackets and scanlines,
   and a "sandevistan" afterimage dash on a tab change (cyber.css, cyber.js).
   Placeholders ({ placeholder: true }) are "???" cards: they can
   be centered in the carousel, but leave the theme as it is.
============================================================ */
const IDEALLY = {
  '--accent': '#B14CF8', '--accent-dim': '#7C3AED', '--accent-bright': '#C084FC',
  '--accent-pale': '#D8B4FE', '--accent-tint': '#E9D5FF', '--accent-iris': '#A855F7',
  '--ink': '#E9E7F4', '--ink-bright': '#F4ECFF', '--ink-soft': '#C9C6DA', '--muted': '#8B89A0',
  '--dim': '#5E5B7A', '--dim-2': '#4A4963', '--dim-3': '#3C3B52',
  '--bg-deep': '#0A0A10', '--bg': '#0B0B11', '--bg-side': '#0D0D15', '--surface-weekend': '#0F0F17',
  '--surface': '#111119', '--surface2': '#171723', '--hover': '#171622', '--hover2': '#221F33',
  '--line': '#26253A', '--scrollbar': '#2C2B42', '--overlay': '#05050A',
  '--danger': '#FB7185', '--brand-eye': '#0E0617', '--brand-pupil': '#08020E',
  '--glow': '#B14CF8', '--glow-bright': '#C084FC', '--today-ink': '#F4ECFF',
  '--shadow-md': '0 8px 22px rgba(0,0,0,.5)', '--shadow-lg': '0 22px 48px rgba(0,0,0,.65)'
};

/* warm whites, ochre, soft cloud-like shadows; the dim behind pop-ups is a pale veil */
const ETHEREAL_WHITE = {
  '--accent': '#C08A2E', '--accent-dim': '#A0701F', '--accent-bright': '#D4A24C',
  '--accent-pale': '#8A5E16', '--accent-tint': '#F3DDB0', '--accent-iris': '#C9963E',
  '--ink': '#2E2A24', '--ink-bright': '#1F1B16', '--ink-soft': '#5A5247', '--muted': '#8F8473',
  '--dim': '#B3A894', '--dim-2': '#C7BDAB', '--dim-3': '#D5CCBC',
  '--bg-deep': '#EEE8DC', '--bg': '#F7F3EA', '--bg-side': '#FBF8F2', '--surface-weekend': '#F2EDE2',
  '--surface': '#FDFBF6', '--surface2': '#FFFFFF', '--hover': '#F2EBDD', '--hover2': '#EADFCB',
  '--line': '#E3D9C8', '--scrollbar': '#D8CCB6', '--overlay': '#EFE9DD',
  '--danger': '#D9485F', '--brand-eye': '#FFFDF8', '--brand-pupil': '#3A2C1A',
  '--glow': '#E6C58A', '--glow-bright': '#EFD7A6', '--today-ink': '#A0701F',
  '--shadow-md': '0 8px 24px rgba(120,95,55,.13)', '--shadow-lg': '0 22px 50px rgba(120,95,55,.18)'
};

/* VS Code Dark+: neutral greys, blue accent, flat */
const POLARIZED_DARK = {
  '--accent': '#0078D4', '--accent-dim': '#0E639C', '--accent-bright': '#3794FF',
  '--accent-pale': '#75BEFF', '--accent-tint': '#9CDCFE', '--accent-iris': '#569CD6',
  '--ink': '#CCCCCC', '--ink-bright': '#E7E7E7', '--ink-soft': '#B4B4B4', '--muted': '#858585',
  '--dim': '#6A6A6A', '--dim-2': '#5A5A5A', '--dim-3': '#4A4A4A',
  '--bg-deep': '#181818', '--bg': '#1E1E1E', '--bg-side': '#181818', '--surface-weekend': '#1A1A1A',
  '--surface': '#1F1F1F', '--surface2': '#252526', '--hover': '#2A2D2E', '--hover2': '#37373D',
  '--line': '#303030', '--scrollbar': '#424242', '--overlay': '#000000',
  '--danger': '#F14C4C', '--brand-eye': '#1E1E1E', '--brand-pupil': '#0B0B0B',
  '--glow': 'transparent', '--glow-bright': 'transparent', '--today-ink': '#3794FF',
  '--shadow-md': '0 4px 12px rgba(0,0,0,.45)', '--shadow-lg': '0 10px 28px rgba(0,0,0,.55)'
};

/* cherry blossom: pastel paper background, rose petals and deep plum ink,
   a plum bark for the roots, and the petals that gust across the screen */
const SAKURA = {
  '--accent': '#E4698E', '--accent-dim': '#C9496F', '--accent-bright': '#F287A9',
  '--accent-pale': '#B23E63', '--accent-tint': '#FFD9E4', '--accent-iris': '#E4698E',
  '--ink': '#4A2C3A', '--ink-bright': '#3A1F2C', '--ink-soft': '#6E4658', '--muted': '#9C7386',
  '--dim': '#C6A2B1', '--dim-2': '#D6B8C4', '--dim-3': '#E3CDD6',
  '--bg-deep': '#F3E3E9', '--bg': '#FDF5F8', '--bg-side': '#FFF7FA', '--surface-weekend': '#FBEDF3',
  '--surface': '#FFFCFD', '--surface2': '#FFFFFF', '--hover': '#FBE7EF', '--hover2': '#F6D6E2',
  '--line': '#F2D3DE', '--scrollbar': '#EABBCB', '--overlay': '#F7E6EE',
  '--danger': '#D93F5C', '--brand-eye': '#FFF8FB', '--brand-pupil': '#2E1420',
  '--glow': '#F4A8BF', '--glow-bright': '#F7C6D6', '--today-ink': '#C9496F',
  '--root': '#7A3F52', '--root-dark': '#53263A', '--petal': '#F7A8C0', '--petal-pale': '#FFD6E2',
  '--shadow-md': '0 8px 24px rgba(150,80,105,.14)', '--shadow-lg': '0 22px 50px rgba(150,80,105,.20)'
};

/* a Chinese hanging scroll: papyrus paper, black calligraphy ink, cinnabar-red seal;
   flat — marks are painted and stamped, nothing glows (scroll.css adds the paper,
   brush frames, rollers and seal; scroll.js the ink stroke and the sage dragon) */
const CHINESE_SCROLL = {
  '--accent': '#B3261E', '--accent-dim': '#8E1B15', '--accent-bright': '#C2352B',
  '--accent-pale': '#8E1B15', '--accent-tint': '#F0CDBE', '--accent-iris': '#B3261E',
  '--ink': '#231E18', '--ink-bright': '#120F0B', '--ink-soft': '#463C30', '--muted': '#7C6C57',
  '--dim': '#A7957A', '--dim-2': '#BCAA8D', '--dim-3': '#CDBD9F',
  '--bg-deep': '#E4D3AE', '--bg': '#EDDFC0', '--bg-side': '#F1E5CA', '--surface-weekend': '#EADAB8',
  '--surface': '#F4EAD2', '--surface2': '#F8F0DD', '--hover': '#E9D9B6', '--hover2': '#E0CCA3',
  '--line': '#CDB78E', '--scrollbar': '#BFA67A', '--overlay': '#D9C69E',
  '--danger': '#9C1C1C', '--brand-eye': '#F4EAD2', '--brand-pupil': '#120F0B',
  '--glow': 'transparent', '--glow-bright': 'transparent', '--today-ink': '#B3261E',
  '--seal': '#B3261E', '--sage': '#8FA382', '--sage-dark': '#4F6146', '--wood': '#5A3920', '--wood-dark': '#2E1B0E',
  '--shadow-md': '0 6px 18px rgba(70,45,15,.16)', '--shadow-lg': '0 18px 42px rgba(70,45,15,.24)'
};

/* a neon city at night: near-black blue, acid yellow as the accent, cyan lines
   and magenta warnings; strong neon (cyber.css adds the grid, cut corners, HUD
   brackets, scanlines and the display font; cyber.js the sandevistan) */
const CYBERPUNK = {
  '--accent': '#FCE205', '--accent-dim': '#C9B400', '--accent-bright': '#FFF35C',
  '--accent-pale': '#FFF7A1', '--accent-tint': '#FFFBD1', '--accent-iris': '#00F0FF',
  '--ink': '#DDEEF2', '--ink-bright': '#F4FDFF', '--ink-soft': '#ADC6CC', '--muted': '#6C8890',
  '--dim': '#4A6068', '--dim-2': '#3A4C54', '--dim-3': '#2C3B42',
  '--bg-deep': '#04060A', '--bg': '#06080D', '--bg-side': '#080B11', '--surface-weekend': '#0A0E15',
  '--surface': '#0C1118', '--surface2': '#111823', '--hover': '#121B26', '--hover2': '#1A2736',
  '--line': '#173039', '--scrollbar': '#1F434C', '--overlay': '#010306',
  '--danger': '#FF2A6D', '--brand-eye': '#05070A', '--brand-pupil': '#04060A',
  '--glow': '#FCE205', '--glow-bright': '#FFF35C', '--today-ink': '#00F0FF',
  '--shadow-md': '0 8px 22px rgba(0,0,0,.6)', '--shadow-lg': '0 22px 48px rgba(0,0,0,.75)'
};

export const THEMES = [
  { id: 'ideally', name: 'Ideally', glow: 'neon', tokens: IDEALLY },
  { id: 'ethereal-white', name: 'Ethereal White', glow: 'soft', light: true, tokens: ETHEREAL_WHITE },
  { id: 'polarized-dark', name: 'Polarized Dark', glow: 'flat', tokens: POLARIZED_DARK },
  { id: 'sakura', name: 'Sakura', glow: 'soft', light: true, fx: 'sakura', tokens: SAKURA },
  { id: 'chinese-scroll', name: 'Chinese Scroll', glow: 'flat', light: true, fx: 'scroll', favicon: 'seal', tokens: CHINESE_SCROLL },
  { id: 'cyberpunk', name: 'Cyberpunk', glow: 'neon', fx: 'cyber', tokens: CYBERPUNK }
];
export const DEFAULT_THEME = 'ideally';
export const themeById = id => THEMES.find(t => t.id === id && !t.placeholder) || null;
