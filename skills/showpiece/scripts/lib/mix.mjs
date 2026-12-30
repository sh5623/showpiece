// Only named roles cross concepts. The surrounding CSS, DOM and state stay with the base.
const STYLE = /<style\s+id=["']showpiece-theme["']\s*>([\s\S]*?)<\/style>/gi;
const FONTS = ['heading', 'body'];
const COLORS = ['bg', 'ink', 'surface', 'accent', 'on-accent'];
const ROLES = [...FONTS, ...COLORS];
const FAMILY = /^(?:[\p{L}\p{N}_ -]+|"[\p{L}\p{N}_ -]+"|'[\p{L}\p{N}_ -]+')(?:\s*,\s*(?:[\p{L}\p{N}_ -]+|"[\p{L}\p{N}_ -]+"|'[\p{L}\p{N}_ -]+'))*$/u;
const COLOR = /^(?:#(?:[\da-f]{3}|[\da-f]{6})|(?:oklch|rgb|hsl)\([\d.+% -]+\))$/i;

export function readTheme(html) {
  const matches = [...html.matchAll(STYLE)];
  if (!matches.length) return null; // older concepts still support text-only requests
  const body = matches[0][1].trim().match(/^:root\s*\{([^{}]*)\}$/);
  if (matches.length !== 1 || !body) throw new Error('use one showpiece-theme style with one :root block');
  const theme = {};
  for (const decl of body[1].split(';').map((s) => s.trim()).filter(Boolean)) {
    const [, key, value] = decl.match(/^--sp-([a-z-]+)\s*:\s*(.+)$/) ?? [];
    if (!ROLES.includes(key) || Object.hasOwn(theme, key)) throw new Error('unknown or duplicate showpiece-theme role: ' + decl);
    const rule = FONTS.includes(key) ? FAMILY : COLOR;
    if (!rule.test(value) || value.length > 220) throw new Error('invalid literal for --sp-' + key);
    theme[key] = value;
  }
  for (const key of ROLES) {
    if (!theme[key]) throw new Error('missing --sp-' + key);
    if (!new RegExp('var\\(\\s*--sp-' + key + '\\s*[,)]').test(html)) throw new Error('unused --sp-' + key);
  }
  return theme;
}

// This same function is serialized into the board for "Save HTML" and used by mix.mjs.
export function mixedSource(html, type, palette) {
  const values = { ...palette, heading: type.heading, body: type.body };
  return html.replace(/(<style\s+id=["']showpiece-theme["']\s*>\s*:root\s*\{)([^{}]*)(\}\s*<\/style>)/i,
    (_, start, block, end) => start + block.replace(/(--sp-([a-z-]+)\s*:\s*)[^;}]+/g, (decl, prefix, key) => prefix + values[key]) + end);
}

// The frame has an opaque origin. Only the parent can select an index into these baked-in
// presets. It cannot supply CSS, execute code or query the document.
function receiver(presets) {
  const root = document.documentElement;
  const send = (data) => parent.postMessage(data, '*');
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) send({ kind: 'sp-close' });
  });
  let latest;
  window.addEventListener('message', (event) => {
    const m = event.data;
    if (event.source !== parent || m?.kind !== 'sp-change') return;
    if (![m.type, m.palette].every((i) => Number.isInteger(i) && presets[i])) return;
    const { heading, body } = presets[m.type];
    const values = { ...presets[m.palette], heading, body };
    for (const [role, value] of Object.entries(values)) {
      root.style.setProperty('--sp-' + role, value);
    }
    latest = m.seq;
    requestAnimationFrame(() => {
      if (latest !== m.seq) return;
      const applied = Object.entries(values).every(([role, value]) =>
        getComputedStyle(root).getPropertyValue('--sp-' + role).trim() === value &&
        CSS.supports(['heading', 'body'].includes(role) ? 'font-family' : 'color', value));
      send({ kind: 'sp-preview', seq: m.seq, applied, overflow: root.scrollWidth > root.clientWidth + 1 });
    });
  });
  send({ kind: 'sp-ready' });
}

export function bridge(presets) {
  return '<script>(' + receiver.toString() + ')(' + JSON.stringify(presets).replace(/</g, '\\u003c') + ')</script>';
}
