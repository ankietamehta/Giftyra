import {motion} from 'framer-motion';

import {usePrefersReducedMotion} from '../../hooks/usePointerCapability';
import {n2, pt} from './wreathGeometry';

/**
 * Two keepsakes drifting clear of the garland: a ball of yarn off the upper
 * left, a gift box off the lower right.
 *
 * Both sit fully OUTSIDE the flower rectangle with room to spare — the
 * left/right offsets below are wider than each trinket is, which is what puts
 * them past the garland's edge rather than over a corner of it — and at
 * deliberately different heights, so the pair reads as floating rather than as
 * a matched set bracketing the logo.
 *
 * Each is its own small SVG rather than more shapes inside the wreath: the
 * wreath's viewBox is sized to the garland and has only enough margin for the
 * flowers, so anything at a distance from it has to live outside that box.
 * They are still positioned and sized as a percentage of the garland, so they
 * keep their distance from it at any screen width.
 *
 * `r` in both shapes is the nominal radius/half-width, in each trinket's own
 * viewBox units.
 */

/**
 * Wound yarn: a few flat coils clipped to the ball, plus one loose strand
 * escaping at the bottom. The coils are ellipses at spread angles — enough to
 * read as wound thread at this size without drawing actual thread.
 */
export function YarnBall({r}) {
    const coils = [-26, 8, 42, 74].map((deg, k) => (
        <ellipse
            key={k}
            rx={n2(r * (0.93 - k * 0.06))}
            ry={n2(r * (0.34 + k * 0.05))}
            transform={`rotate(${deg})`}
            fill="none"
            stroke="#8E43B0"
            strokeWidth={n2(r * 0.07)}
            opacity="0.35"
        />
    ));

    return (
        <>
            {/* The loose end, drawn first so the ball covers where it leaves. */}
            <path
                d={
                    `M${pt(-r * 0.2, r * 0.82)}` +
                    `C${pt(-r * 1.0, r * 1.34, -r * 1.62, r * 0.6, -r * 1.2, r * 0.14)}`
                }
                fill="none"
                stroke="#C98BE4"
                strokeWidth={n2(r * 0.11)}
                strokeLinecap="round"
                opacity="0.8"
            />
            <circle r={n2(r)} fill="url(#gy-yarn)" />
            <clipPath id="gy-yarn-clip">
                <circle r={n2(r)} />
            </clipPath>
            <g clipPath="url(#gy-yarn-clip)">{coils}</g>
            {/* A soft rim rather than an outline — it lifts the ball off the
                cream without drawing a hard edge round it. */}
            <circle
                r={n2(r * 0.97)}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={n2(r * 0.07)}
                opacity="0.35"
            />
        </>
    );
}

/**
 * Gift box: body, lid, ribbon crossing both, and a two-loop bow. `r` is the
 * half-width; the whole thing stands about 2.1r tall including the bow.
 */
export function GiftBox({r}) {
    const ribbon = '#FFF6FA';

    return (
        <>
            <rect
                x={n2(-r * 0.86)}
                y={n2(-r * 0.22)}
                width={n2(r * 1.72)}
                height={n2(r * 1.26)}
                rx={n2(r * 0.14)}
                fill="url(#gy-gift)"
            />
            <rect
                x={n2(-r * 0.13)}
                y={n2(-r * 0.22)}
                width={n2(r * 0.26)}
                height={n2(r * 1.26)}
                fill={ribbon}
                opacity="0.9"
            />
            <rect
                x={n2(-r)}
                y={n2(-r * 0.58)}
                width={n2(r * 2)}
                height={n2(r * 0.42)}
                rx={n2(r * 0.11)}
                fill="url(#gy-gift-lid)"
            />
            <rect
                x={n2(-r * 0.13)}
                y={n2(-r * 0.58)}
                width={n2(r * 0.26)}
                height={n2(r * 0.42)}
                fill={ribbon}
                opacity="0.9"
            />
            {/* Bow: a loop either side of a small knot, tipped away from each
                other so the pair reads as tied rather than as two circles. */}
            <ellipse
                cx={n2(-r * 0.34)}
                cy={n2(-r * 0.78)}
                rx={n2(r * 0.32)}
                ry={n2(r * 0.2)}
                transform={`rotate(-28 ${n2(-r * 0.34)} ${n2(-r * 0.78)})`}
                fill="#C98BE4"
            />
            <ellipse
                cx={n2(r * 0.34)}
                cy={n2(-r * 0.78)}
                rx={n2(r * 0.32)}
                ry={n2(r * 0.2)}
                transform={`rotate(28 ${n2(r * 0.34)} ${n2(-r * 0.78)})`}
                fill="#C98BE4"
            />
            <circle cy={n2(-r * 0.66)} r={n2(r * 0.13)} fill="#B268D8" />
        </>
    );
}

/* They bob on their own clocks — different periods and opposite tilts, so they
   never drift in unison and read as two loose objects rather than one
   animation applied twice. */
const FLOAT_A = {y: [4, -7, 4], rotate: [-5, 4, -5]};
const FLOAT_B = {y: [-5, 6, -5], rotate: [4, -3, 4]};

/* The trinkets need clear space either side of the garland to stand off it.
   Once the screen is narrow enough that the garland fills it, there is nowhere
   left for them to float that is not on top of the flowers, so they step out
   rather than crowd in. */
const BASE = 'pointer-events-none absolute z-[1] hidden min-[781px]:block';
const SVG = 'block h-auto w-full overflow-visible';

/**
 * The yarn ball, in a box just big enough for its own artwork so the
 * percentage width means what it looks like it means. The gradient lives in
 * here rather than in the wreath's defs, since this is not part of that SVG.
 */
export function YarnTrinket() {
    const reduced = usePrefersReducedMotion();

    return (
        <motion.div
            className={`${BASE} left-[-20%] top-[-7%] w-[12%]`}
            aria-hidden="true"
            animate={reduced ? undefined : FLOAT_A}
            transition={{duration: 7.4, repeat: Infinity, ease: 'easeInOut'}}
        >
            <svg viewBox="-44 -29 73 67" className={SVG}>
                <defs>
                    {/* Lit from the upper left, the same as the gift box, so
                        the pair sits in one light without matching colour. */}
                    <radialGradient id="gy-yarn" cx="34%" cy="28%" r="80%">
                        <stop offset="0%" stopColor="#EBD1F8" />
                        <stop offset="100%" stopColor="#A855C9" />
                    </radialGradient>
                </defs>
                <YarnBall r={24} />
            </svg>
        </motion.div>
    );
}

/** The gift box, off the garland's lower right. */
export function GiftTrinket() {
    const reduced = usePrefersReducedMotion();

    return (
        <motion.div
            className={`${BASE} bottom-[-5%] right-[-18%] w-[10.5%]`}
            aria-hidden="true"
            animate={reduced ? undefined : FLOAT_B}
            transition={{duration: 9.3, repeat: Infinity, ease: 'easeInOut'}}
        >
            <svg viewBox="-27 -29 54 58" className={SVG}>
                <defs>
                    <linearGradient id="gy-gift" x1="0" y1="0" x2="0.4" y2="1">
                        <stop offset="0%" stopColor="#FFA8CE" />
                        <stop offset="100%" stopColor="#F0609F" />
                    </linearGradient>
                    <linearGradient id="gy-gift-lid" x1="0" y1="0" x2="0.3" y2="1">
                        <stop offset="0%" stopColor="#FFC4DE" />
                        <stop offset="100%" stopColor="#F87CB2" />
                    </linearGradient>
                </defs>
                <GiftBox r={23} />
            </svg>
        </motion.div>
    );
}
