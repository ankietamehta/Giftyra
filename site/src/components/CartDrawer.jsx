import {useEffect, useRef} from 'react';
import {motion} from 'framer-motion';

import {SITE, formatPrice, whatsappOrderLink} from '../config/site';
import {usePrefersReducedMotion} from '../hooks/usePointerCapability';
import {yarnPlaceholder} from '../utils/placeholder';

/**
 * The basket, as a drawer off the right-hand edge.
 *
 * `lines` are cart lines — products with the `qty` from the quantity map
 * attached — so this component never needs to know how the basket is stored.
 * `onChange(product, delta)` moves one line's quantity by ±1; the parent drops
 * the line when it reaches zero.
 *
 * The checkout is a WhatsApp deep link carrying the itemised order (see
 * whatsappOrderLink in config/site.js), which is how Giftyra actually takes
 * orders — there is no payment step to reach.
 *
 * Under reduced motion the drawer fades rather than slides, and the backdrop
 * blur is dropped along with the movement.
 */

const EASE = [0.22, 1, 0.36, 1];

/** −/+ either side of the current quantity. */
function Stepper({line, onChange}) {
    return (
        <div className="flex items-center gap-1 rounded-full border border-magenta/20 bg-white p-1">
            <button
                type="button"
                onClick={() => onChange(line, -1)}
                aria-label={`Remove one ${line.name}`}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-magenta-softer/60
                           text-base leading-none text-maroon transition-colors hover:bg-magenta hover:text-white"
            >
                −
            </button>
            <span className="min-w-[1.4rem] text-center text-sm font-bold tabular-nums">
                {line.qty}
            </span>
            <button
                type="button"
                onClick={() => onChange(line, 1)}
                aria-label={`Add another ${line.name}`}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-magenta-softer/60
                           text-base leading-none text-maroon transition-colors hover:bg-magenta hover:text-white"
            >
                +
            </button>
        </div>
    );
}

export default function CartDrawer({lines, total, onChange, onClear, onClose}) {
    const reduced = usePrefersReducedMotion();
    const panelRef = useRef(null);

    const link = whatsappOrderLink(lines, total);
    const count = lines.reduce((sum, l) => sum + l.qty, 0);

    // Escape to close, plus a background scroll lock for as long as we are open.
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };

        window.addEventListener('keydown', onKey);
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        panelRef.current?.focus();

        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = previous;
        };
    }, [onClose]);

    return (
        <>
            <motion.div
                className={`fixed inset-0 z-[60] bg-maroon/45 ${reduced ? '' : 'backdrop-blur-sm'}`}
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                exit={{opacity: 0}}
                transition={{duration: 0.25, ease: EASE}}
                onClick={onClose}
                aria-hidden="true"
            />

            <motion.aside
                ref={panelRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label="Your basket"
                className="fixed inset-y-0 right-0 z-[61] flex w-full max-w-md flex-col bg-cream shadow-lift
                           outline-none sm:rounded-l-3xl"
                initial={reduced ? {opacity: 0} : {x: '100%'}}
                animate={reduced ? {opacity: 1} : {x: 0}}
                exit={reduced ? {opacity: 0} : {x: '100%'}}
                transition={
                    reduced
                        ? {duration: 0.2}
                        : {type: 'spring', stiffness: 320, damping: 36, mass: 0.9}
                }
            >
                <header className="flex items-center gap-3 border-b border-magenta/10 px-5 py-4">
                    <h2 className="mr-auto font-script text-3xl leading-none text-maroon">
                        Your basket
                    </h2>
                    {lines.length > 0 && (
                        <button
                            type="button"
                            onClick={onClear}
                            className="text-xs font-semibold text-maroon-muted hover:text-magenta"
                        >
                            Clear
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close basket"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80
                                   text-lg leading-none text-maroon-muted shadow-soft hover:text-magenta"
                    >
                        ×
                    </button>
                </header>

                <div className="flex-1 overflow-y-auto px-5 py-4">
                    {lines.length === 0 ? (
                        <div className="mt-16 text-center">
                            <div className="mb-3 text-5xl" aria-hidden="true">
                                🧺
                            </div>
                            <p className="text-sm text-maroon-muted">
                                Nothing here yet. Add a few pieces from the catalogue.
                            </p>
                        </div>
                    ) : (
                        <ul className="space-y-3">
                            {lines.map((line) => (
                                <li
                                    key={line.id}
                                    className="flex items-center gap-3 rounded-2xl bg-white/85 p-3 shadow-soft"
                                >
                                    <img
                                        src={line.image || yarnPlaceholder(line.name)}
                                        alt=""
                                        className="h-14 w-14 shrink-0 rounded-xl object-cover"
                                    />

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-maroon">
                                            {line.name}
                                        </p>
                                        {line.price !== null && (
                                            <p className="text-xs text-maroon-muted">
                                                {formatPrice(line.price)} each
                                            </p>
                                        )}
                                        <div className="mt-2">
                                            <Stepper line={line} onChange={onChange} />
                                        </div>
                                    </div>

                                    <div className="shrink-0 self-stretch text-right text-sm font-extrabold text-maroon">
                                        {line.price !== null
                                            ? formatPrice(line.price * line.qty)
                                            : '—'}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {lines.length > 0 && (
                    <footer className="border-t border-magenta/10 px-5 py-4">
                        <div className="flex items-baseline justify-between">
                            <span className="text-sm text-maroon-muted">
                                Total · {count} item{count === 1 ? '' : 's'}
                            </span>
                            <strong className="text-2xl font-extrabold text-maroon">
                                {formatPrice(total)}
                            </strong>
                        </div>

                        {link ? (
                            <a
                                href={link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full
                                           bg-[#25D366] px-6 py-3.5 text-sm font-bold text-white shadow-soft
                                           transition-opacity hover:opacity-90"
                            >
                                Send order on WhatsApp
                            </a>
                        ) : (
                            <p className="mt-4 text-center text-xs text-maroon-muted">
                                Add a WhatsApp number to <code>{SITE.name}</code>'s site config to
                                send orders.
                            </p>
                        )}
                    </footer>
                )}
            </motion.aside>
        </>
    );
}
