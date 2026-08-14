import {motion} from 'framer-motion';

import {SITE} from '../config/site';
import FloralWreath from './decor/FloralWreath';
import GradientBlobs from './decor/GradientBlobs';
import {GiftTrinket, YarnTrinket} from './decor/Trinkets';

/**
 * Landing hero: the wordmark sitting in the clear middle of a floral garland,
 * with the tagline beneath it and two keepsakes floating clear of the flowers.
 *
 * ── WHY THE GARLAND IS SIZED FROM THE TAGLINE ────────────────────────
 * The tagline is the only thing in the stack laid out in normal flow — the
 * wreath is `absolute` inside a box that takes its width from the stack, and
 * the logo block is `absolute` too. So `w-fit` shrink-wraps the stack to the
 * tagline's one line, and the garland then reads that width back as 100%.
 * Keeping the two in one box is what makes the measurement automatic: reword
 * the tagline and the garland follows it. `max-w-full` keeps it inside the
 * viewport when the line is too long to fit and has to wrap.
 * ─────────────────────────────────────────────────────────────────────
 *
 * `background` is the site-relative path handed down from the API (the
 * Products table's Background column — see useSiteSettings), or null when the
 * shop has not set one. The hero does NOT paint it: the backdrop is one fixed
 * full-page layer in App.jsx, so a second copy here would double the image
 * and leave a visible seam where the section ends. The flag is read only to
 * decide the fallback — the gradient blobs are big blurred colour washes that
 * muddy a photograph, so they render only when there is no image at all.
 *
 * The three calls to action used to live here; they are part of the navbar now.
 */

const container = {
    hidden: {},
    show: {transition: {staggerChildren: 0.09, delayChildren: 0.1}},
};

const rise = {
    hidden: {opacity: 0, y: 22},
    show: {opacity: 1, y: 0, transition: {duration: 0.6, ease: [0.22, 1, 0.36, 1]}},
};

export default function Hero({background = null}) {
    return (
        <section className="relative isolate overflow-hidden px-4 pb-6 pt-6 sm:pb-10 sm:pt-10">
            {/* Blobs only when the page has no backdrop of its own. */}
            {!background && <GradientBlobs />}

            <motion.div
                variants={container}
                initial="hidden"
                animate="show"
                className="relative mx-auto max-w-4xl text-center"
            >
                <motion.div variants={rise} className="mx-auto w-fit max-w-full">
                    {/* A wide band rather than a disc, so the hero reserves well
                        under half its width in height instead of a full square —
                        that is what pulls the product grid up the page. The
                        ratio is the wreath viewBox's, so the box and the artwork
                        inside it can never disagree. */}
                    <div className="relative aspect-[700/300] w-full">
                        <FloralWreath />
                        <YarnTrinket />
                        <GiftTrinket />

                        {/* Absolute, so the wordmark sits in the clear middle of
                            the garland without the garland having to reserve
                            room for it — and without adding to the width the
                            tagline is meant to set. */}
                        <div className="absolute inset-x-0 top-1/2 z-[2] -translate-y-1/2 px-4">
                            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.32em] text-magenta/70 sm:text-xs">
                                Handmade with care
                            </span>
                            <h1 className="font-script text-4xl leading-[0.92] text-magenta sm:text-6xl md:text-7xl">
                                {SITE.name}
                            </h1>
                        </div>
                    </div>

                    <p className="font-script text-2xl leading-tight text-magenta sm:text-4xl md:text-5xl">
                        {SITE.tagline}
                    </p>
                </motion.div>
            </motion.div>
        </section>
    );
}
