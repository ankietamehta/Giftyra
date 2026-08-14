import {useCallback, useRef, useState} from 'react';
import {motion, useMotionTemplate, useMotionValue, useSpring, useTransform} from 'framer-motion';
import {formatPrice} from '../config/site';
import {useHasFinePointer, usePrefersReducedMotion} from '../hooks/usePointerCapability';
import {yarnPlaceholder} from '../utils/placeholder';
import Stars from './Stars';

/**
 * Product tile with a 3D parallax tilt.
 *
 * The tilt maps the pointer's position within the card to rotateX/rotateY,
 * capped at MAX_TILT degrees. Both axes run through springs, so releasing the
 * card lets it settle back to flat with a little give rather than snapping.
 * The image sits on its own translateZ layer, which is what sells the depth.
 *
 * ── WHY THE TILT USED TO DO NOTHING ──────────────────────────────────
 * The perspective was set as `style={{perspective: 900}}` on a `motion`
 * element. Framer Motion treats `perspective` as a TRANSFORM value, so it
 * rendered `transform: perspective(900px) …` — and the perspective()
 * function only affects the transform of the element it is written on. It
 * does NOT establish a perspective for that element's children, which is
 * what the CSS `perspective` PROPERTY does. So the card really was
 * rotating, but with no vanishing point it projected orthographically and
 * looked completely flat.
 *
 * The fix is a plain (non-motion) wrapper carrying the real CSS property,
 * with `transform-style: preserve-3d` on the card inside it.
 * ─────────────────────────────────────────────────────────────────────
 *
 * Tilt is skipped entirely on touch devices and under reduced-motion.
 *
 * ── HOVER IMAGE SWAP ─────────────────────────────────────────────────
 * When a product has more than one attachment, the second image is stacked
 * over the first and cross-faded in on hover or keyboard focus. It is only
 * put into the DOM on the FIRST hover, so a grid of products costs one
 * request each on load rather than two; and the fade only starts once that
 * image reports `onLoad`, so an uncached second image reveals the finished
 * picture instead of fading to a blank box and popping in.
 * ─────────────────────────────────────────────────────────────────────
 */

const MAX_TILT = 10; // degrees on each axis
const PERSPECTIVE = 900; // px — the vanishing point distance
const SPRING = {stiffness: 260, damping: 22, mass: 0.6};

export default function ProductCard({product, index = 0, onOpen, onAdd}) {
    const ref = useRef(null);
    const imageRef = useRef(null);
    const canTilt = useHasFinePointer();
    const reduced = usePrefersReducedMotion();
    const tiltEnabled = canTilt && !reduced;

    // `armed` = the second image has been mounted (first hover happened).
    // `loaded` = it has finished downloading and is safe to fade to.
    const [hovered, setHovered] = useState(false);
    const [armed, setArmed] = useState(false);
    const [loaded, setLoaded] = useState(false);

    // Normalised pointer position within the card: -0.5 … 0.5 on both axes.
    const px = useMotionValue(0);
    const py = useMotionValue(0);

    const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [MAX_TILT, -MAX_TILT]), SPRING);
    const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-MAX_TILT, MAX_TILT]), SPRING);

    // Glare follows the pointer across the surface.
    const glareX = useTransform(px, [-0.5, 0.5], ['0%', '100%']);
    const glareY = useTransform(py, [-0.5, 0.5], ['0%', '100%']);
    const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.45), transparent 55%)`;

    const handleMove = (e) => {
        if (!tiltEnabled || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        // Clamp so a pointer that slips a pixel outside can't over-rotate.
        px.set(Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5)));
        py.set(Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5)));
    };

    /** Opens the detail view, handing over the image the zoom flies from.
        The live node, not a rect: the modal re-measures it on close so the
        image still lands correctly if the grid scrolled meanwhile. */
    const open = () => onOpen(product, imageRef.current);

    const {
        name,
        image,
        images,
        category,
        featured,
        maker,
        price,
        compareAtPrice,
        discountPercent,
        inStock,
        stock,
        stockStatus,
        rating,
    } = product;

    // Hover effects need a real hover-capable pointer: on touch there is no
    // hover state to enter or leave, so a swapped card would be stuck showing
    // whichever image a tap happened to trigger.
    const hoverFx = canTilt && !reduced;
    const front = image || yarnPlaceholder(name);
    const back = images?.[1] || '';
    const swapEnabled = Boolean(back) && hoverFx;
    const showBack = swapEnabled && hovered && loaded;

    /**
     * Zoom and cross-fade are written as inline style rather than Tailwind
     * classes, and this is load-bearing:
     *   • framer-motion writes an inline `transform` for translateZ, and
     *     inline style always beats a class — so `group-hover:scale-[1.06]`
     *     could never apply while the tilt was on;
     *   • an arbitrary `[transition:…]` class carrying two comma-separated
     *     timings is silently dropped by Tailwind's class extractor, which
     *     leaves the element with no transition at all.
     * Composing the transform ourselves sidesteps both.
     */
    const imageStyle = (visible) => ({
        transform: `${tiltEnabled ? 'translateZ(42px) ' : ''}scale(${hoverFx && hovered ? 1.06 : 1})`,
        opacity: visible ? 1 : 0,
        transition: 'transform 500ms ease-out, opacity 400ms ease',
    });

    /**
     * Ref callback for the second image.
     *
     * `onLoad` alone is not enough: if the file is already in the HTTP cache
     * it can finish before React attaches the handler, the event is never
     * dispatched, `loaded` stays false forever and the swap silently never
     * fires. The ref runs on mount with `src` already set, so `complete`
     * there tells us the truth for the cached path; `onLoad` covers the
     * normal one. `naturalWidth > 0` distinguishes a real decode from a
     * broken image, which also reports `complete: true`.
     *
     * useCallback keeps the identity stable — an inline ref would be torn
     * down and re-attached on every hover-driven re-render.
     */
    const attachBack = useCallback((el) => {
        if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
    }, []);

    /** First hover mounts the second image; later hovers just toggle. */
    const handleEnter = () => {
        if (!hoverFx) return;
        setHovered(true);
        if (back) setArmed(true);
    };

    // The springs carry the tilt back to neutral with a little give.
    const handleLeave = () => {
        px.set(0);
        py.set(0);
        setHovered(false);
    };

    /**
     * React's onBlur is focusout, which bubbles — so tabbing from the card to
     * the "+ Add" button inside it would fire this and flicker the swap off.
     * Only leave when focus has actually left the card.
     */
    const handleBlur = (e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        handleLeave();
    };

    // Prefer the shop's own wording ("Low Stock", "Made to order"…) and only
    // fall back to a derived label when the base leaves Stock Status empty.
    const stockLabel =
        stockStatus ||
        (inStock
            ? stock !== null && stock > 0 && stock <= 5
                ? `Only ${stock} left`
                : 'In stock'
            : 'Out of stock');

    return (
        <motion.article
            initial={{opacity: 0, y: 24}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, margin: '-40px'}}
            transition={{duration: 0.45, delay: Math.min(index, 8) * 0.05, ease: [0.22, 1, 0.36, 1]}}
            className="group h-full"
        >
            {/* Plain div on purpose: this must be the CSS `perspective`
                property, not a motion transform. See the note above. */}
            <div
                className="h-full"
                style={{perspective: tiltEnabled ? `${PERSPECTIVE}px` : undefined}}
            >
                <motion.div
                    ref={ref}
                    onMouseMove={handleMove}
                    /* On the card, not the image, so the swap fires from
                       anywhere on the tile — including the price and the
                       Add button. Focus mirrors it for keyboard users. */
                    onMouseEnter={handleEnter}
                    onMouseLeave={handleLeave}
                    onFocus={handleEnter}
                    onBlur={handleBlur}
                    onClick={open}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            open();
                        }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`View details for ${name}`}
                    style={{
                        rotateX,
                        rotateY,
                        transformStyle: 'preserve-3d',
                        willChange: tiltEnabled ? 'transform' : undefined,
                    }}
                    whileHover={tiltEnabled ? {scale: 1.02} : undefined}
                    transition={{type: 'spring', ...SPRING}}
                    className="gy-card relative flex h-full cursor-pointer flex-col overflow-hidden
                               outline-none ring-magenta/40 transition-shadow duration-300
                               hover:shadow-lift focus-visible:ring-2"
                >
                    {/* ── Image ─────────────────────────────────────────────── */}
                    <div
                        ref={imageRef}
                        className="relative aspect-square overflow-hidden bg-magenta-softer/40"
                    >
                        <img
                            src={front}
                            alt={name}
                            loading="lazy"
                            style={imageStyle(!showBack)}
                            className="absolute inset-0 h-full w-full object-cover"
                        />

                        {/* Second attachment, mounted on first hover only. Both
                            carry the zoom, so whichever is visible zooms. */}
                        {armed && (
                            <img
                                src={back}
                                alt=""
                                aria-hidden="true"
                                ref={attachBack}
                                onLoad={() => setLoaded(true)}
                                style={imageStyle(showBack)}
                                className="absolute inset-0 h-full w-full object-cover"
                            />
                        )}

                        {/* moving glare — pure decoration, sits above the image */}
                        {tiltEnabled && (
                            <motion.div
                                style={{background: glare}}
                                className="pointer-events-none absolute inset-0 opacity-0
                                           transition-opacity duration-300 group-hover:opacity-100"
                                aria-hidden="true"
                            />
                        )}

                        {/* Top-left badges, stacked: the Featured ribbon sits
                            above the category pill so the two can coexist on
                            one card without either moving under the discount
                            badge on the right. Same pill geometry and type as
                            the others; maroon keeps it distinct from the
                            magenta discount badge beside it. */}
                        {(featured || category) && (
                            <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
                                {featured && (
                                    <span
                                        style={{
                                            transform: tiltEnabled
                                                ? 'translateZ(56px)'
                                                : undefined,
                                        }}
                                        className="flex items-center gap-1 rounded-full bg-maroon/95 px-2.5 py-1
                                                   text-[11px] font-bold text-cream shadow-lift backdrop-blur-sm"
                                    >
                                        <span aria-hidden="true">★</span>
                                        Featured
                                    </span>
                                )}

                                {category && (
                                    <span
                                        style={{
                                            transform: tiltEnabled
                                                ? 'translateZ(56px)'
                                                : undefined,
                                        }}
                                        className="rounded-full bg-white/90 px-2.5 py-1 text-[11px]
                                                   font-bold text-magenta shadow-soft backdrop-blur-sm"
                                    >
                                        {category}
                                    </span>
                                )}
                            </div>
                        )}

                        {/* discount badge — top right */}
                        {discountPercent > 0 && (
                            <span
                                style={{transform: tiltEnabled ? 'translateZ(56px)' : undefined}}
                                className="absolute right-3 top-3 rounded-full bg-magenta px-2.5 py-1
                                           text-[11px] font-bold text-white shadow-lift"
                            >
                                −{discountPercent}%
                            </span>
                        )}

                        {!inStock && (
                            <div className="absolute inset-0 flex items-center justify-center bg-cream/70 backdrop-blur-[2px]">
                                <span className="rounded-full bg-maroon px-4 py-1.5 text-xs font-bold text-white">
                                    Sold out
                                </span>
                            </div>
                        )}
                    </div>

                    {/* ── Body ──────────────────────────────────────────────── */}
                    <div
                        style={{transform: tiltEnabled ? 'translateZ(28px)' : undefined}}
                        className="flex flex-1 flex-col p-4"
                    >
                        {maker && (
                            <span className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-maroon-muted/80">
                                {maker}
                            </span>
                        )}

                        <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-maroon">
                            {name}
                        </h3>

                        {rating !== null && (
                            <div className="mt-1.5">
                                <Stars rating={rating} size="xs" />
                            </div>
                        )}

                        {price !== null && (
                            <div className="mt-2 flex items-baseline gap-2">
                                <span className="text-lg font-extrabold text-magenta">
                                    {formatPrice(price)}
                                </span>
                                {compareAtPrice && (
                                    <span className="text-xs text-maroon-muted/70 line-through">
                                        {formatPrice(compareAtPrice)}
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                            <span
                                className={`flex items-center gap-1.5 text-[11px] font-semibold
                                            ${inStock ? 'text-emerald-600' : 'text-maroon-muted/70'}`}
                            >
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        inStock ? 'bg-emerald-500' : 'bg-maroon-muted/50'
                                    }`}
                                    aria-hidden="true"
                                />
                                {stockLabel}
                            </span>

                            <button
                                type="button"
                                disabled={!inStock}
                                onClick={(e) => {
                                    e.stopPropagation(); // don't open the modal
                                    onAdd(product);
                                }}
                                className="rounded-full bg-magenta px-3.5 py-1.5 text-xs font-bold text-white
                                           shadow-soft transition hover:bg-magenta-deep active:scale-95
                                           disabled:cursor-not-allowed disabled:bg-magenta-soft/60"
                            >
                                + Add
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </motion.article>
    );
}
