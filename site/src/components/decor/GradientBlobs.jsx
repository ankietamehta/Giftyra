import {motion} from 'framer-motion';
import {usePrefersReducedMotion} from '../../hooks/usePointerCapability';

/**
 * Slow-drifting gradient blobs for the hero background.
 *
 * Deliberately low-contrast and very slow (20–30s cycles) — the movement
 * should be noticed only if you look for it. Falls back to a static render
 * when reduced motion is requested.
 */

const BLOBS = [
    {
        className: 'left-[-10%] top-[-14%] h-[26rem] w-[26rem]',
        from: '#F7A8D0',
        to: '#FBD5E7',
        duration: 26,
        drift: {x: [0, 42, -18, 0], y: [0, -30, 22, 0], scale: [1, 1.08, 0.96, 1]},
    },
    {
        className: 'right-[-12%] top-[6%] h-[30rem] w-[30rem]',
        from: '#FBD5E7',
        to: '#F9C6DE',
        duration: 32,
        drift: {x: [0, -36, 24, 0], y: [0, 34, -20, 0], scale: [1, 0.94, 1.07, 1]},
    },
    {
        className: 'left-[22%] bottom-[-22%] h-[24rem] w-[24rem]',
        from: '#FDE2EE',
        to: '#F7A8D0',
        duration: 29,
        drift: {x: [0, 30, -30, 0], y: [0, -24, 18, 0], scale: [1, 1.05, 0.97, 1]},
    },
];

export default function GradientBlobs() {
    const reduced = usePrefersReducedMotion();

    return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {BLOBS.map((blob, i) => (
                <motion.div
                    key={i}
                    className={`absolute rounded-full blur-3xl opacity-50 ${blob.className}`}
                    style={{
                        background: `radial-gradient(circle at 35% 35%, ${blob.from}, ${blob.to} 70%, transparent 72%)`,
                    }}
                    animate={reduced ? undefined : blob.drift}
                    transition={{
                        duration: blob.duration,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        times: [0, 0.33, 0.66, 1],
                    }}
                />
            ))}
        </div>
    );
}
