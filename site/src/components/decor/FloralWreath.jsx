import {motion} from 'framer-motion';

import {usePrefersReducedMotion} from '../../hooks/usePointerCapability';
import {KIND_SCALE, bloom, Blossom5} from './Blossoms';
import {
    BANDS,
    PETAL_TINTS,
    VIEW_H,
    VIEW_W,
    jitter,
    n2,
    rectPoint,
    travelKeyframes,
} from './wreathGeometry';

/**
 * A wide garland of flowers framing the wordmark.
 *
 * Two rounded-rectangle bands of stitching, each carrying a ring of flowers
 * that travel round the outline. The outline itself never moves — only the
 * flowers on it do — so the silhouette stays perfectly still behind the logo
 * while the garland reads as being drawn past it.
 *
 * The inner band runs anticlockwise over a longer lap than the outer, so the
 * two never lock into step; that difference is the parallax.
 *
 * ── REDUCED MOTION ───────────────────────────────────────────────────
 * Every flower carries its starting slot as a plain `transform` attribute and
 * only gets a framer-motion animation on top of it when motion is welcome.
 * With `prefers-reduced-motion: reduce` the animations are simply never
 * attached, so the garland lays out exactly as it does mid-flight — still a
 * garland, just a still one.
 * ─────────────────────────────────────────────────────────────────────
 */

/**
 * Embroidery: two fine dashes offset against each other read as hand stitching
 * rather than a printed dotted rule.
 */
export function Stitching({rect, bold}) {
    const box = {x: rect.x, y: rect.y, width: rect.w, height: rect.h, rx: rect.r, fill: 'none'};

    return (
        <>
            <rect
                {...box}
                stroke="#F7A8D0"
                strokeWidth={bold ? '1.2' : '1'}
                strokeDasharray={bold ? '11 9' : '8 7'}
                strokeLinecap="round"
                opacity={bold ? '0.55' : '0.4'}
            />
            {bold ? (
                <rect
                    {...box}
                    stroke="#FDE4EE"
                    strokeWidth="1.8"
                    strokeDasharray="5 15"
                    strokeDashoffset="7"
                    strokeLinecap="round"
                    opacity="0.5"
                />
            ) : null}
        </>
    );
}

/**
 * One band of flowers. `count` slots spread evenly by arc length around the
 * band's outline; each flower starts at its own slot and travels a full lap, so
 * the spacing holds all the way round.
 */
export function Band({band, count, scale, kinds, tints, salt, pulseEvery, backing, reduced}) {
    const items = [];

    for (let i = 0; i < count; i++) {
        const f = i / count;
        const [x, y] = rectPoint(band.rect, band.reverse ? 1 - f : f);

        const kind = kinds[i % kinds.length];
        const tint = tints[i % tints.length];
        const size = scale * (0.84 + jitter(i, salt + 3) * 0.34) * KIND_SCALE[kind];

        // Near upright, tipped either way, so the band does not look like a
        // rubber stamp repeated along the outline. Stemmed shapes stay closer
        // to vertical — a bud lying on its side reads as a mistake.
        const stemmed = kind === 'tulip' || kind === 'bud' || kind === 'sprig';
        const tilt = (jitter(i, salt) - 0.5) * (stemmed ? 20 : 52);

        // Only some flowers breathe, and each on its own clock. The delay is
        // positive rather than the stylesheet's negative offset — framer-motion
        // has no way to start an animation partway through, and all it costs is
        // that the breathing fades in over the first few seconds instead of
        // being underway on frame one.
        const breathes = !reduced && i % pulseEvery === 0;
        const pulse = i % 2 === 1;

        const body = (
            <>
                {backing && KIND_SCALE[kind] >= 1.3 ? (
                    <g transform={`translate(${n2(size * 0.5)} ${n2(size * 0.38)})`} opacity="0.65">
                        <Blossom5 r={size * 1.05} tint="pale" />
                    </g>
                ) : null}
                {bloom(kind, size, tint)}
            </>
        );

        items.push(
            <motion.g
                key={i}
                /* The starting point. The animation's own transform overrides
                   this the moment it runs — the attribute is here so the
                   garland still lays out when motion is switched off. */
                transform={`translate(${n2(x)} ${n2(y)})`}
                {...(reduced
                    ? {}
                    : {
                          animate: travelKeyframes(band, f),
                          transition: {
                              duration: band.period,
                              repeat: Infinity,
                              ease: 'linear',
                          },
                      })}
            >
                <g transform={`rotate(${tilt.toFixed(1)})`}>
                    {breathes ? (
                        /* framer-motion gives an animated SVG group
                           transform-box:fill-box and a 50% 50% origin of its
                           own accord, so the flower breathes about its own
                           middle rather than the wreath's. */
                        <motion.g
                            animate={pulse ? {scale: [1, 1.12, 1]} : {rotate: [-5, 5, -5]}}
                            transition={{
                                duration: pulse ? 4.2 : 5.6,
                                repeat: Infinity,
                                ease: 'easeInOut',
                                delay: jitter(i, salt + 7) * 6,
                            }}
                        >
                            {body}
                        </motion.g>
                    ) : (
                        body
                    )}
                </g>
            </motion.g>,
        );
    }

    return <>{items}</>;
}

export default function FloralWreath() {
    const reduced = usePrefersReducedMotion();

    return (
        <svg
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            aria-hidden="true"
        >
            <defs>
                {Object.entries(PETAL_TINTS).map(([name, [base, tip]]) => (
                    /* Object-bounding-box units, so this one definition works
                       for every petal at every angle: the box rotates with the
                       shape, keeping the deep stop at the base. */
                    <radialGradient key={name} id={`gy-petal-${name}`} cx="8%" cy="50%" r="108%">
                        <stop offset="0%" stopColor={base} />
                        <stop offset="100%" stopColor={tip} />
                    </radialGradient>
                ))}
                {Object.entries(PETAL_TINTS).map(([name, [base, tip]]) => (
                    /* The same ramps run centre-out, for the blooms drawn as a
                       single path: deep in the heart, pale at the tips. */
                    <radialGradient
                        key={`c-${name}`}
                        id={`gy-radial-${name}`}
                        cx="50%"
                        cy="50%"
                        r="54%"
                    >
                        <stop offset="0%" stopColor={base} />
                        <stop offset="100%" stopColor={tip} />
                    </radialGradient>
                ))}
                <radialGradient id="gy-leaf" cx="10%" cy="50%" r="105%">
                    <stop offset="0%" stopColor="#F7A8D0" />
                    <stop offset="100%" stopColor="#FDE4EE" />
                </radialGradient>
                <radialGradient id="gy-gold" cx="40%" cy="36%" r="72%">
                    <stop offset="0%" stopColor="#FFE9A8" />
                    <stop offset="100%" stopColor="#EFA636" />
                </radialGradient>
            </defs>

            {/* Inner band first, so its paler flowers sit behind the bold outer
                ones where the two overlap. */}
            <Stitching rect={BANDS.inner.rect} />
            <Band
                band={BANDS.inner}
                count={13}
                scale={8}
                kinds={['daisy', 'sakura', 'four', 'sprig', 'lily', 'bud', 'tulip']}
                tints={['pale', 'soft', 'cream', 'pale', 'lilac', 'soft']}
                salt={5}
                pulseEvery={4}
                reduced={reduced}
            />

            <Stitching rect={BANDS.outer.rect} bold />
            <Band
                band={BANDS.outer}
                count={17}
                scale={11}
                kinds={['five', 'daisy', 'lily', 'four', 'sakura', 'bud', 'rose', 'sprig', 'tulip']}
                tints={['brand', 'bold', 'soft', 'cream', 'lilac']}
                salt={1}
                pulseEvery={3}
                backing
                reduced={reduced}
            />
        </svg>
    );
}
