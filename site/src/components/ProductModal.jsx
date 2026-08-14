import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {formatPrice, whatsappLink} from '../config/site';
import {useHasFinePointer, usePrefersReducedMotion} from '../hooks/usePointerCapability';
import {yarnPlaceholder} from '../utils/placeholder';
import Stars from './Stars';

/**
 * Product detail view, opened by zooming the clicked card's image into place.
 *
 * ── HOW THE OPEN ANIMATION WORKS ─────────────────────────────────────
 * A FLIP: measure First (the card image's rect), let the browser lay out
 * Last (the hero's rect), Invert with a transform that puts the element back
 * over the card, then Play by transitioning that transform to identity. Only
 * `transform` is animated, so there is no layout thrash and the whole thing
 * runs on the compositor.
 *
 * The moving element is a fixed-position CLONE rather than the hero itself.
 * The hero lives inside two `overflow-hidden` boxes — the panel and the image
 * frame — so animating it from outside their bounds would clip it for most of
 * the flight. The clone sits above everything, and the real hero is held at
 * opacity 0 until the flight lands.
 *
 * The origin is passed as a live DOM node, not a rect captured at click time,
 * so closing re-measures and still lands correctly if the grid scrolled while
 * the view was open.
 *
 * Nothing else moves: the panel and its text appear at their final position
 * immediately, and only the backdrop's blur and dim are animated alongside
 * the image.
 * ─────────────────────────────────────────────────────────────────────
 */

const FLIP_MS = 450;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const LOUPE = 1.15; // hover magnification on the hero

export default function ProductModal({product, originEl, onClose, onAdd}) {
    const reduced = usePrefersReducedMotion();
    const canHover = useHasFinePointer();

    // 'opening' → the clone is in flight | 'open' → settled | 'closing' → flying back
    const [phase, setPhase] = useState(reduced ? 'open' : 'opening');
    const [active, setActive] = useState(0);
    const [loupe, setLoupe] = useState(null); // {x, y} origin, or null when off

    const panelRef = useRef(null);
    const heroRef = useRef(null);
    const cloneRef = useRef(null);
    const closeRef = useRef(null);
    const timerRef = useRef(0);

    const images = useMemo(() => {
        const list = product?.images?.length ? product.images : [product?.image].filter(Boolean);
        return list.length ? list : [yarnPlaceholder(product?.name || '')];
    }, [product]);

    /** Reads the card image's current position. Null when there is nothing to fly from. */
    const measureOrigin = useCallback(() => {
        if (!originEl || reduced) return null;
        const r = originEl.getBoundingClientRect();
        return r.width && r.height ? r : null;
    }, [originEl, reduced]);

    /**
     * Runs one leg of the flight. `direction` decides whether the clone starts
     * at the card and lands on the hero, or the reverse.
     */
    const flip = useCallback((direction, done) => {
        const clone = cloneRef.current;
        const hero = heroRef.current;
        const from = measureOrigin();
        if (!clone || !hero || !from) {
            done();
            return undefined;
        }

        const to = hero.getBoundingClientRect();
        if (!to.width || !to.height) {
            done();
            return undefined;
        }

        // Lay the clone exactly over the hero. Done here rather than during
        // render because the hero ref does not exist on the first pass.
        clone.style.left = `${to.left}px`;
        clone.style.top = `${to.top}px`;
        clone.style.width = `${to.width}px`;
        clone.style.height = `${to.height}px`;

        // The clone now sits on the hero, so the card rect is the delta.
        const dx = from.left - to.left;
        const dy = from.top - to.top;
        const sx = from.width / to.width;
        const sy = from.height / to.height;
        const atCard = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;

        clone.style.transition = 'none';
        clone.style.transform = direction === 'in' ? atCard : 'none';
        // Read forces the style to flush, so the transition has a start value.
        void clone.offsetWidth;

        clone.style.transition = `transform ${FLIP_MS}ms ${EASE}`;
        clone.style.transform = direction === 'in' ? 'none' : atCard;

        timerRef.current = window.setTimeout(done, FLIP_MS);
        return () => window.clearTimeout(timerRef.current);
    }, [measureOrigin]);

    // Open. useLayoutEffect so the invert is applied before the browser paints
    // the clone at its final position, which would otherwise flash.
    useLayoutEffect(() => {
        if (phase !== 'opening') return undefined;
        return flip('in', () => setPhase('open'));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // App passes an inline arrow for onClose, so its identity changes on every
    // parent render. Held in a ref so the closing effect below cannot be
    // re-triggered mid-flight and restart the animation.
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const closingRef = useRef(false);

    /** Fly back, then tell the parent to unmount us. */
    const close = useCallback(() => {
        if (closingRef.current) return;
        if (reduced || !measureOrigin()) {
            onCloseRef.current();
            return;
        }
        setPhase('closing');
    }, [reduced, measureOrigin]);

    useLayoutEffect(() => {
        if (phase !== 'closing' || closingRef.current) return undefined;
        closingRef.current = true;
        return flip('out', () => onCloseRef.current());
    }, [phase, flip]);

    useEffect(() => () => window.clearTimeout(timerRef.current), []);

    // Reset the gallery whenever a different product is opened.
    useEffect(() => {
        setActive(0);
        setLoupe(null);
    }, [product?.id]);

    // Escape to close, focus trap, and a background scroll lock while open.
    useEffect(() => {
        if (!product) return undefined;

        const onKey = (e) => {
            if (e.key === 'Escape') {
                close();
                return;
            }
            if (e.key !== 'Tab' || !panelRef.current) return;

            // Keep focus inside the dialog: wrap around at either end.
            const focusable = panelRef.current.querySelectorAll(
                'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
            );
            if (!focusable.length) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            } else if (!panelRef.current.contains(document.activeElement)) {
                e.preventDefault();
                first.focus();
            }
        };

        const prevOverflow = document.body.style.overflow;
        const restoreFocus = document.activeElement;

        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();

        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
            // Hand focus back to whatever opened the view.
            if (restoreFocus instanceof HTMLElement) restoreFocus.focus();
        };
    }, [product, close]);

    if (!product) return null;

    const {
        name,
        category,
        maker,
        price,
        compareAtPrice,
        discountPercent,
        description,
        inStock,
        stock,
        stockStatus,
        rating,
    } = product;

    // The shop's own wording wins; otherwise describe what the quantity says.
    const stockLabel =
        stockStatus ||
        (inStock
            ? stock !== null && stock > 0
                ? `In stock · ${stock} available`
                : 'In stock'
            : 'Currently sold out');

    const flying = phase !== 'open';
    const dimmed = phase !== 'closing'; // backdrop is up except on the way out

    /** Magnifies under the pointer by moving the transform origin with it. */
    const onHeroMove = (e) => {
        if (!canHover || reduced || flying) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setLoupe({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
        });
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={name}
        >
            {/* Backdrop — the only thing besides the image that animates. */}
            <div
                onClick={close}
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                    backgroundColor: `rgba(59, 15, 26, ${dimmed ? 0.4 : 0})`,
                    backdropFilter: `blur(${dimmed ? 8 : 0}px)`,
                    WebkitBackdropFilter: `blur(${dimmed ? 8 : 0}px)`,
                    transition: `background-color ${FLIP_MS}ms ${EASE}, backdrop-filter ${FLIP_MS}ms ${EASE}`,
                }}
            />

            <div
                ref={panelRef}
                className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden
                           rounded-t-3xl bg-cream shadow-lift sm:rounded-3xl"
                style={{
                    // No transform, no layout animation — the panel is simply
                    // there. Under reduced motion it fades instead of flying.
                    opacity: reduced && phase === 'opening' ? 0 : 1,
                    transition: reduced ? `opacity 200ms ${EASE}` : 'none',
                }}
            >
                <button
                    ref={closeRef}
                    type="button"
                    onClick={close}
                    aria-label="Close"
                    className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center
                               rounded-full bg-white/90 text-lg font-bold text-maroon shadow-soft
                               transition hover:bg-white"
                >
                    ×
                </button>

                <div className="grid overflow-y-auto sm:grid-cols-2">
                    {/* ── Image ─────────────────────────────────────────── */}
                    <div
                        ref={heroRef}
                        className="relative aspect-square overflow-hidden bg-magenta-softer/40
                                   sm:aspect-auto sm:min-h-[26rem]"
                        onMouseMove={onHeroMove}
                        onMouseLeave={() => setLoupe(null)}
                        style={{
                            /* Hidden outright while the clone is in flight —
                               the clone covers this exact box, so anything
                               visible underneath would show through early in
                               the flight. `visibility` rather than opacity so
                               it snaps back with no fade of its own, leaving
                               opacity free for the thumbnail cross-fade. */
                            visibility: flying ? 'hidden' : 'visible',
                        }}
                    >
                        {/* Every frame is stacked and toggled by opacity, so
                            switching thumbnails cross-fades instead of cutting. */}
                        {images.map((src, i) => (
                            <img
                                key={src}
                                src={src}
                                alt={i === active ? name : ''}
                                aria-hidden={i === active ? undefined : true}
                                className="absolute inset-0 h-full w-full object-cover"
                                style={{
                                    opacity: i === active ? 1 : 0,
                                    transformOrigin: loupe ? `${loupe.x}% ${loupe.y}%` : 'center',
                                    transform: loupe ? `scale(${LOUPE})` : 'scale(1)',
                                    transition: `opacity 300ms ease, transform 260ms ${EASE}`,
                                }}
                            />
                        ))}

                        {discountPercent > 0 && (
                            <span
                                className="absolute right-4 top-4 rounded-full bg-magenta px-3 py-1
                                           text-xs font-bold text-white shadow-lift"
                            >
                                −{discountPercent}% off
                            </span>
                        )}

                        {images.length > 1 && (
                            <div
                                className="absolute inset-x-0 bottom-0 flex justify-center gap-2
                                           bg-gradient-to-t from-maroon/45 to-transparent p-3"
                            >
                                {images.map((src, i) => (
                                    <button
                                        key={src}
                                        type="button"
                                        onClick={() => setActive(i)}
                                        aria-label={`View image ${i + 1} of ${images.length}`}
                                        aria-current={i === active}
                                        className={`h-11 w-11 overflow-hidden rounded-lg ring-2 transition
                                                    ${
                                                        i === active
                                                            ? 'ring-white'
                                                            : 'ring-white/40 hover:ring-white/80'
                                                    }`}
                                    >
                                        <img
                                            src={src}
                                            alt=""
                                            loading="lazy"
                                            className="h-full w-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* ── Details ───────────────────────────────────────── */}
                    <div className="flex flex-col p-6 sm:p-7">
                        {(category || maker) && (
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                                {category && (
                                    <span className="rounded-full bg-magenta/10 px-2.5 py-1 text-[11px] font-bold text-magenta">
                                        {category}
                                    </span>
                                )}
                                {maker && (
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-maroon-muted">
                                        {maker}
                                    </span>
                                )}
                            </div>
                        )}

                        <h2 className="text-2xl font-extrabold leading-tight text-maroon">{name}</h2>

                        {rating !== null && (
                            <div className="mt-2 flex items-center gap-3">
                                <Stars rating={rating} />
                            </div>
                        )}

                        {price !== null && (
                            <div className="mt-4 flex items-baseline gap-3">
                                <span className="text-3xl font-extrabold text-magenta">
                                    {formatPrice(price)}
                                </span>
                                {compareAtPrice && (
                                    <span className="text-sm text-maroon-muted/70 line-through">
                                        {formatPrice(compareAtPrice)}
                                    </span>
                                )}
                            </div>
                        )}

                        {description && (
                            <p className="mt-4 text-sm leading-relaxed text-maroon-muted">
                                {description}
                            </p>
                        )}

                        <div className="mt-5 flex items-center gap-2 text-sm">
                            <span
                                className={`h-2 w-2 rounded-full ${
                                    inStock ? 'bg-emerald-500' : 'bg-maroon-muted/50'
                                }`}
                                aria-hidden="true"
                            />
                            <span
                                className={`font-semibold ${
                                    inStock ? 'text-emerald-600' : 'text-maroon-muted'
                                }`}
                            >
                                {stockLabel}
                            </span>
                        </div>

                        <div className="mt-auto flex flex-col gap-2 pt-6 sm:flex-row">
                            <button
                                type="button"
                                disabled={!inStock}
                                onClick={() => onAdd(product)}
                                className="gy-pill-primary flex-1 disabled:cursor-not-allowed
                                           disabled:bg-magenta-soft/60 disabled:hover:bg-magenta-soft/60"
                            >
                                🛒 Add to Cart
                            </button>
                            <a
                                href={whatsappLink(`I'm interested in: ${name}`)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="gy-pill-outline flex-1"
                            >
                                Enquire
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            {/*
              The flying clone. Laid out exactly over the hero via a fixed rect
              taken at mount, then transformed back to the card and released.
              Sits above the panel so neither overflow-hidden box clips it.
            */}
            {!reduced && originEl && (
                <img
                    ref={cloneRef}
                    /* Opening flies the card's own picture; closing flies
                       whichever frame the gallery is currently showing. */
                    src={phase === 'closing' ? images[active] : images[0]}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none fixed z-20 object-cover"
                    style={{
                        // Zero-sized until the layout effect measures the hero
                        // and positions it — which happens before first paint.
                        left: 0,
                        top: 0,
                        width: 0,
                        height: 0,
                        opacity: flying ? 1 : 0,
                        transformOrigin: 'top left',
                        willChange: 'transform',
                    }}
                />
            )}
        </div>
    );
}
