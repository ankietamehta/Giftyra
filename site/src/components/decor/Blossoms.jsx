import {n2, pt, ringPath} from './wreathGeometry';

/**
 * The nine flower silhouettes the garland is mixed from — lily, rose, daisy,
 * cherry blossom, tulip, a five- and a four-petal rosette, a closed bud and a
 * leaf sprig — plus the two pieces they share (a bloom centre and a spray of
 * stamens).
 *
 * Every shape is drawn around its own origin at radius `r`, so a flower can be
 * dropped anywhere on the outline and tilted without its transform origin
 * having to be worked out. Petals take their fill from a gradient defined once
 * in FloralWreath's <defs>, in object-bounding-box units — the box rotates with
 * the shape, so one definition serves every flower at every size and angle.
 *
 * `tint` names a ramp in PETAL_TINTS. Nothing here animates; the movement all
 * lives on the groups above these shapes.
 */

/** Darker heart with a few stamen dots, shared by both blossom shapes. */
export function BloomCentre({r}) {
    const dots = [];
    for (let d = 0; d < 4; d++) {
        const a = (d / 4) * Math.PI * 2 + 0.7;
        dots.push(
            <circle
                key={d}
                cx={n2(Math.cos(a) * r * 0.24)}
                cy={n2(Math.sin(a) * r * 0.24)}
                r={n2(r * 0.08)}
                fill="#FFF6FA"
            />,
        );
    }

    return (
        <>
            <circle r={n2(r * 0.3)} fill="#A50E5E" opacity="0.5" />
            {dots}
        </>
    );
}

/**
 * Filaments and anthers as two paths rather than a node per stamen: the thin
 * pale pass draws the whole filament, the thick round-capped pass covers only
 * its last sliver, which is what reads as the anther head.
 */
export function Stamens({r, count, reach = 0.6, phase = 30}) {
    let stalks = '';
    let heads = '';

    for (let i = 0; i < count; i++) {
        const a = ((i / count) * 360 + phase) * (Math.PI / 180);
        const cs = Math.cos(a);
        const sn = Math.sin(a);
        stalks += `M0,0L${pt(cs * r * reach, sn * r * reach)}`;
        heads +=
            `M${pt(cs * r * (reach - 0.06), sn * r * (reach - 0.06))}` +
            `L${pt(cs * r * reach, sn * r * reach)}`;
    }

    return (
        <>
            <path
                d={stalks}
                fill="none"
                stroke="#FFF6FA"
                strokeWidth={n2(r * 0.05)}
                strokeLinecap="round"
                opacity="0.85"
            />
            <path
                d={heads}
                fill="none"
                stroke="#F0A93A"
                strokeWidth={n2(r * 0.15)}
                strokeLinecap="round"
            />
        </>
    );
}

/** Five rounded petals, overlapping enough to close the middle. */
export function Blossom5({r, tint}) {
    const petals = [];
    for (let p = 0; p < 5; p++) {
        petals.push(
            <ellipse
                key={p}
                cx={n2(r * 0.64)}
                cy="0"
                rx={n2(r * 0.62)}
                ry={n2(r * 0.46)}
                transform={`rotate(${((p / 5) * 360).toFixed(1)})`}
                fill={`url(#gy-petal-${tint})`}
            />,
        );
    }

    return (
        <>
            {petals}
            <BloomCentre r={r} />
        </>
    );
}

/** Four teardrop petals — smaller, and a touch more pointed than the five. */
export function Blossom4({r, tint}) {
    const d =
        `M0 0 C ${n2(r * 0.46)} ${n2(-r * 0.52)}, ` +
        `${n2(r * 1.02)} ${n2(-r * 0.3)}, ${n2(r * 1.02)} 0 ` +
        `C ${n2(r * 1.02)} ${n2(r * 0.3)}, ` +
        `${n2(r * 0.46)} ${n2(r * 0.52)}, 0 0 Z`;

    const petals = [];
    for (let p = 0; p < 4; p++) {
        petals.push(
            <path
                key={p}
                d={d}
                transform={`rotate(${(p / 4) * 360})`}
                fill={`url(#gy-petal-${tint})`}
            />,
        );
    }

    return (
        <>
            {petals}
            <BloomCentre r={r * 0.8} />
        </>
    );
}

/** A closed bud on a short stem. */
export function Bud({r, tint}) {
    return (
        <>
            <path
                d={`M0 ${n2(r * 1.05)} L0 ${n2(r * 0.1)}`}
                stroke="#F7A8D0"
                strokeWidth={n2(r * 0.16)}
                strokeLinecap="round"
                opacity="0.75"
            />
            <ellipse
                cx={n2(-r * 0.17)}
                cy={n2(-r * 0.14)}
                rx={n2(r * 0.4)}
                ry={n2(r * 0.6)}
                transform={`rotate(-13 ${n2(-r * 0.17)} ${n2(-r * 0.14)})`}
                fill={`url(#gy-petal-${tint})`}
            />
            <ellipse
                cx={n2(r * 0.17)}
                cy={n2(-r * 0.14)}
                rx={n2(r * 0.4)}
                ry={n2(r * 0.6)}
                transform={`rotate(13 ${n2(r * 0.17)} ${n2(-r * 0.14)})`}
                fill={`url(#gy-petal-${tint})`}
            />
        </>
    );
}

/** A stem with three small leaves, alternating sides. */
export function Sprig({r}) {
    const leaves = [0.62, 0.02, -0.58].map((t, k) => {
        const side = k % 2 ? -1 : 1;
        const cx = side * r * 0.38;
        const cy = t * r;
        return (
            <ellipse
                key={k}
                cx={n2(cx)}
                cy={n2(cy)}
                rx={n2(r * 0.42)}
                ry={n2(r * 0.17)}
                transform={`rotate(${side * 26} ${n2(cx)} ${n2(cy)})`}
                fill="url(#gy-leaf)"
                opacity="0.92"
            />
        );
    });

    return (
        <>
            <path
                d={`M0 ${n2(r * 1.05)} Q ${n2(r * 0.14)} 0, 0 ${n2(-r * 1.05)}`}
                fill="none"
                stroke="#F7A8D0"
                strokeWidth={n2(r * 0.13)}
                strokeLinecap="round"
                opacity="0.8"
            />
            {leaves}
        </>
    );
}

/**
 * Lily — six long tepals, pointed rather than rounded, over a spray of stamens.
 * The one flower here drawn open-faced instead of as a rosette.
 */
export function Lily({r, tint}) {
    const tepal = [
        ['M', [r * 0.08, 0]],
        ['C', [r * 0.34, -r * 0.3], [r * 0.8, -r * 0.27], [r * 1.15, 0]],
        ['C', [r * 0.8, r * 0.27], [r * 0.34, r * 0.3], [r * 0.08, 0]],
    ];

    return (
        <>
            <path d={ringPath(6, tepal)} fill={`url(#gy-radial-${tint})`} />
            {/* A shorter set in the gaps gives the throat some depth without a
                second gradient. */}
            <path
                d={ringPath(6, tepal, 30)}
                transform="scale(0.72)"
                fill={`url(#gy-radial-${tint})`}
                opacity="0.55"
            />
            <Stamens r={r} count={6} reach={0.58} />
            <circle r={n2(r * 0.12)} fill="#A50E5E" opacity="0.45" />
        </>
    );
}

/**
 * Daisy — ten slim petals round a butter-yellow eye. The only warm note in the
 * garland, which is what keeps the pinks from reading as one flat wash.
 */
export function Daisy({r, tint}) {
    const petal = [
        ['M', [r * 0.2, 0]],
        ['C', [r * 0.36, -r * 0.2], [r * 0.82, -r * 0.19], [r, 0]],
        ['C', [r * 0.82, r * 0.19], [r * 0.36, r * 0.2], [r * 0.2, 0]],
    ];

    return (
        <>
            <path d={ringPath(10, petal)} fill={`url(#gy-radial-${tint})`} />
            <circle r={n2(r * 0.27)} fill="url(#gy-gold)" />
            <circle
                r={n2(r * 0.27)}
                fill="none"
                stroke="#E8A32B"
                strokeWidth={n2(r * 0.06)}
                opacity="0.45"
            />
        </>
    );
}

/**
 * Cherry blossom — five petals, each notched at the tip. The notch is the whole
 * silhouette; without it this is just another rosette.
 */
export function Sakura({r, tint}) {
    const petal = [
        ['M', [r * 0.12, 0]],
        ['C', [r * 0.3, -r * 0.38], [r * 0.85, -r * 0.48], [r, -r * 0.2]],
        ['C', [r * 0.94, -r * 0.08], [r * 0.88, -r * 0.04], [r * 0.8, 0]],
        ['C', [r * 0.88, r * 0.04], [r * 0.94, r * 0.08], [r, r * 0.2]],
        ['C', [r * 0.85, r * 0.48], [r * 0.3, r * 0.38], [r * 0.12, 0]],
    ];

    return (
        <>
            <path d={ringPath(5, petal)} fill={`url(#gy-radial-${tint})`} />
            <Stamens r={r} count={5} reach={0.42} phase={18} />
        </>
    );
}

/**
 * Rose — two offset rings of broad petals over a spiral heart. The spiral is
 * sampled rather than arced, so it tightens smoothly into the middle.
 */
export function Rose({r, tint}) {
    const petal = [
        ['M', [r * 0.1, 0]],
        ['C', [r * 0.3, -r * 0.46], [r * 0.86, -r * 0.42], [r, 0]],
        ['C', [r * 0.86, r * 0.42], [r * 0.3, r * 0.46], [r * 0.1, 0]],
    ];

    let spiral = '';
    for (let s = 0; s <= 26; s++) {
        const a = (s / 26) * Math.PI * 3.4;
        const rr = r * (0.36 * (1 - s / 26) + 0.02);
        spiral += (s ? 'L' : 'M') + pt(Math.cos(a) * rr, Math.sin(a) * rr);
    }

    return (
        <>
            <path d={ringPath(6, petal)} fill={`url(#gy-radial-${tint})`} />
            <path
                d={ringPath(5, petal, 34)}
                transform="scale(0.62)"
                fill={`url(#gy-radial-${tint})`}
            />
            <path
                d={spiral}
                fill="none"
                stroke="#A50E5E"
                strokeWidth={n2(r * 0.07)}
                strokeLinecap="round"
                opacity="0.4"
            />
        </>
    );
}

/**
 * Tulip — a closed cup on a stem, which breaks up a garland that would
 * otherwise be all face-on circles. Drawn upright: the cup sits above the
 * origin, the stem and leaves hang below it.
 */
export function Tulip({r, tint}) {
    const cup =
        `M${pt(0, r * 0.72)}` +
        `C${pt(-r * 0.56, r * 0.52, -r * 0.62, r * 0.02, -r * 0.52, -r * 0.3)}` +
        `C${pt(-r * 0.5, -r * 0.68, -r * 0.22, -r * 0.6, -r * 0.17, -r * 0.26)}` +
        `C${pt(-r * 0.11, -r * 0.78, r * 0.11, -r * 0.78, r * 0.17, -r * 0.26)}` +
        `C${pt(r * 0.22, -r * 0.6, r * 0.5, -r * 0.68, r * 0.52, -r * 0.3)}` +
        `C${pt(r * 0.62, r * 0.02, r * 0.56, r * 0.52, 0, r * 0.72)}Z`;

    const leaves =
        `M${pt(0, r * 1.02)}Q${pt(-r * 0.66, r * 0.84, -r * 0.54, r * 1.3)}` +
        `Q${pt(-r * 0.28, r * 1.02, 0, r * 1.02)}Z` +
        `M${pt(0, r * 0.92)}Q${pt(r * 0.62, r * 0.74, r * 0.52, r * 1.18)}` +
        `Q${pt(r * 0.26, r * 0.9, 0, r * 0.92)}Z`;

    return (
        <>
            <path
                d={`M${pt(0, r * 1.32)}L${pt(0, r * 0.55)}`}
                fill="none"
                stroke="#EFA8CB"
                strokeWidth={n2(r * 0.11)}
                strokeLinecap="round"
                opacity="0.85"
            />
            <path d={leaves} fill="url(#gy-leaf)" opacity="0.9" />
            <path d={cup} fill={`url(#gy-radial-${tint})`} />
        </>
    );
}

/**
 * Sizes relative to the band's base scale, so the mix keeps its proportions
 * whichever band it lands on. The ones at 1.3 and above are the feature
 * flowers — big enough to carry a pale bloom behind them.
 */
export const KIND_SCALE = {
    lily: 1.44,
    five: 1.5,
    rose: 1.36,
    daisy: 1.2,
    sakura: 1.26,
    tulip: 0.94,
    four: 1,
    bud: 0.82,
    sprig: 0.96,
};

/** Picks a silhouette by name. `sprig` is the fallback — it carries no tint. */
export function bloom(kind, size, tint) {
    if (kind === 'lily') return <Lily r={size} tint={tint} />;
    if (kind === 'daisy') return <Daisy r={size} tint={tint} />;
    if (kind === 'sakura') return <Sakura r={size} tint={tint} />;
    if (kind === 'rose') return <Rose r={size} tint={tint} />;
    if (kind === 'tulip') return <Tulip r={size} tint={tint} />;
    if (kind === 'five') return <Blossom5 r={size} tint={tint} />;
    if (kind === 'four') return <Blossom4 r={size * 0.78} tint={tint} />;
    if (kind === 'bud') return <Bud r={size * 0.6} tint={tint} />;
    return <Sprig r={size * 0.8} />;
}
