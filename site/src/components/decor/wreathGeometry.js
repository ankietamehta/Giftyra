/**
 * Geometry for the hero garland — the maths only, no JSX.
 *
 * The frame the flowers travel is a rounded RECTANGLE rather than a circle, so
 * it spends its size across the page instead of down it, which is what keeps
 * the product grid high up. A rectangle cannot be spun the way a circle can — a
 * quarter turn would stand it on its end and walk it through the wordmark — so
 * nothing here rotates. Each flower travels along the outline instead, which
 * leaves the silhouette perfectly still and reads as a garland being drawn past
 * the logo.
 */

/* The garland is laid out to the width of the tagline beneath it and never
   wider — see Hero.jsx, which is where that measurement actually comes from. So
   the viewBox is not a size, it is the proportion: VIEW_W against VIEW_H
   decides how much height the band takes once it has been squeezed to the
   tagline's width. Height is what the wordmark needs in the middle plus a band
   of flowers above and below it, so narrowing the garland further is a change
   to VIEW_W and the two rect widths alone. */
export const VIEW_W = 700;
export const VIEW_H = 300;

/* The outline each band of flowers travels, and how long one lap takes. The
   inner band runs the other way round and over a different period, so the two
   never lock into step — that difference is the parallax. */
export const BANDS = {
    outer: {rect: {x: 46, y: 46, w: 608, h: 208, r: 90}, period: 58},
    inner: {rect: {x: 90, y: 72, w: 520, h: 156, r: 64}, period: 75, reverse: true},
};

/* Palette ramps, deepest first. The pale ones are drawn behind the bold. */
export const PETAL_TINTS = {
    bold: ['#C2126F', '#FF4D94'],
    brand: ['#E91E8C', '#F7A8D0'],
    soft: ['#FF4D94', '#FDE4EE'],
    pale: ['#F7A8D0', '#FDE4EE'],
    cream: ['#FFB6D5', '#FFFDFE'],
    lilac: ['#B268D8', '#F3E1FA'],
};

/** Two decimals — SVG path data does not need more, and this halves its size. */
export const n2 = (v) => Number(v).toFixed(2);

/** Formats a flat list of numbers as `x,y x,y …` for path data. */
export const pt = (...v) => v.map(n2).join(',');

/**
 * The point at fraction `t` of the way round a rounded rectangle, measured by
 * arc length — so stepping t at a constant rate is a constant speed, corners
 * included. Clockwise, starting where the top edge leaves the top-left corner.
 */
export function rectPoint({x, y, w, h, r}, t) {
    const sx = w - 2 * r;
    const sy = h - 2 * r;
    const arc = (Math.PI / 2) * r;
    const corner = (cx, cy, from, along) => {
        const a = from + (along / arc) * (Math.PI / 2);
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };

    let d = ((((t % 1) + 1) % 1) * (2 * sx + 2 * sy + 4 * arc));
    if (d < sx) return [x + r + d, y];
    d -= sx;
    if (d < arc) return corner(x + w - r, y + r, -Math.PI / 2, d);
    d -= arc;
    if (d < sy) return [x + w, y + r + d];
    d -= sy;
    if (d < arc) return corner(x + w - r, y + h - r, 0, d);
    d -= arc;
    if (d < sx) return [x + w - r - d, y + h];
    d -= sx;
    if (d < arc) return corner(x + r, y + h - r, Math.PI / 2, d);
    d -= arc;
    if (d < sy) return [x, y + h - r - d];
    d -= sy;
    return corner(x + r, y + r, Math.PI, d);
}

/* How finely one lap is sampled. Sampling beats offset-path here: the result is
   a bare translate, so it needs nothing beyond a pair of keyframe arrays, and
   the samples are evenly spaced by arc length, which keeps the pace even where
   a naive per-edge tween would gallop through the corners. */
export const TRAVEL_STEPS = 96;

/**
 * One lap of a band as framer-motion keyframe arrays: `{x, y}`, each
 * TRAVEL_STEPS + 1 long, to be handed straight to `animate` on a `motion.g`.
 *
 * `start` is the fraction of the lap the flower begins at. The extension spread
 * its flowers with a negative `animation-delay`; framer-motion has no
 * equivalent, so the sample window is ROTATED to begin at that fraction
 * instead. The motion is identical and no delay is involved, which also means
 * every flower is already in its own place on the very first frame rather than
 * bunched at the start point.
 *
 * The samples are evenly spaced in arc length *and* in time, so the default
 * even keyframe distribution is exactly right — no `times` array needed.
 */
export function travelKeyframes(band, start = 0) {
    const x = [];
    const y = [];
    for (let s = 0; s <= TRAVEL_STEPS; s++) {
        const f = start + s / TRAVEL_STEPS;
        const [px, py] = rectPoint(band.rect, band.reverse ? 1 - f : f);
        x.push(Number(px.toFixed(2)));
        y.push(Number(py.toFixed(2)));
    }
    return {x, y};
}

/**
 * Deterministic jitter — a hash of the index, not Math.random, so the garland
 * is identical on every render instead of reshuffling under React.
 */
export function jitter(i, salt) {
    const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
    return x - Math.floor(x);
}

/**
 * One petal outline repeated around the origin as a single path: a bloom costs
 * one node rather than one per petal, which counts when thirty of them are
 * travelling at once. `seg` is [command, ...points] with the petal pointing
 * along +x; the points are rotated into each slot here. Overlaps fill solid
 * under the default non-zero rule.
 */
export function ringPath(count, seg, phase = 0) {
    let d = '';
    for (let i = 0; i < count; i++) {
        const a = ((i / count) * 360 + phase) * (Math.PI / 180);
        const cs = Math.cos(a);
        const sn = Math.sin(a);
        for (const [cmd, ...points] of seg) {
            d += cmd + points.map(([px, py]) => pt(px * cs - py * sn, px * sn + py * cs)).join(' ');
        }
        d += 'Z';
    }
    return d;
}
