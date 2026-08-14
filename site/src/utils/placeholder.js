/**
 * Generates on-brand SVG placeholder artwork as a data URI.
 *
 * Used whenever a product has no image attached in Airtable, so the grid
 * never shows broken thumbnails or grey boxes. Everything is inline — no
 * network request, works offline.
 */

const PALETTES = [
    ['#FBD5E7', '#F7A8D0', '#E91E8C'],
    ['#FDE7EF', '#F5B9CF', '#D4227C'],
    ['#F9E3F1', '#EFAADD', '#C2126F'],
    ['#FFF0F5', '#FAC3D9', '#E91E8C'],
    ['#FCE4EC', '#F3A9C4', '#B8146A'],
];

/** Deterministic hash so a given product always gets the same artwork. */
function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = (h << 5) - h + str.charCodeAt(i);
        h |= 0;
    }
    return Math.abs(h);
}

/**
 * A ball of yarn with a loose thread — themed stand-in for a product photo.
 * @param {string} seed  Product name (or id) used to pick colours.
 * @param {string} emoji Optional emoji drawn in the corner.
 */
export function yarnPlaceholder(seed = 'giftyra', emoji = '') {
    const h = hash(String(seed));
    const [bg, mid, accent] = PALETTES[h % PALETTES.length];
    const rotate = (h % 40) - 20;

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <radialGradient id="g" cx="38%" cy="32%" r="78%">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="${mid}"/>
    </radialGradient>
  </defs>
  <rect width="400" height="400" fill="url(#g)"/>
  <g transform="translate(200 205) rotate(${rotate})" fill="none"
     stroke="${accent}" stroke-linecap="round" opacity="0.85">
    <circle r="86" stroke-width="5" opacity="0.55"/>
    <path d="M-86 -6 C -40 -60, 40 -60, 86 -6" stroke-width="4"/>
    <path d="M-86 18 C -40 -32, 40 -32, 86 18" stroke-width="4"/>
    <path d="M-70 -46 C -30 10, 30 42, 74 34" stroke-width="4"/>
    <path d="M-74 34 C -30 42, 30 10, 70 -46" stroke-width="4"/>
    <path d="M-30 -80 C -10 -20, 10 20, 34 80" stroke-width="4" opacity="0.7"/>
    <path d="M34 80 C 70 96, 104 84, 120 52" stroke-width="4"
          stroke-dasharray="1 12" opacity="0.9"/>
  </g>
  ${
      emoji
          ? `<text x="336" y="70" font-size="42" text-anchor="middle"
             dominant-baseline="middle" opacity="0.85">${emoji}</text>`
          : ''
  }
</svg>`.trim();

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Small round avatar placeholder with the user's initials. */
export function avatarPlaceholder(name = 'Giftyra') {
    const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0] || '')
        .join('')
        .toUpperCase();

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
  <defs>
    <linearGradient id="a" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F7A8D0"/>
      <stop offset="100%" stop-color="#E91E8C"/>
    </linearGradient>
  </defs>
  <circle cx="80" cy="80" r="80" fill="url(#a)"/>
  <text x="80" y="82" font-size="62" font-family="Quicksand, sans-serif"
        font-weight="700" fill="#fff" text-anchor="middle"
        dominant-baseline="central">${initials}</text>
</svg>`.trim();

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
