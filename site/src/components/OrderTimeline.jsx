import {motion} from 'framer-motion';
import {SITE, formatPrice} from '../config/site';
import {yarnPlaceholder} from '../utils/placeholder';

/**
 * Order history drawn as a journey rather than a list.
 *
 * Each order is a "stop" pinned to a connecting line that is styled as hand
 * stitching — a zigzag running stitch rather than a plain rule, to match the
 * crochet theme.
 *
 * Layout flips with the viewport:
 *   • mobile  → vertical, stitch running down the left gutter
 *   • ≥ lg    → horizontal, stitch running through the middle, cards above
 *
 * The stitch itself is an inline SVG with a repeating zigzag `path`, drawn
 * once per orientation and stretched with preserveAspectRatio="none".
 */

const STATUS_STYLES = {
    Delivered: {dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700', icon: '✓'},
    Shipped: {dot: 'bg-amber-500', chip: 'bg-amber-50 text-amber-700', icon: '🚚'},
    Crafting: {dot: 'bg-magenta', chip: 'bg-magenta/10 text-magenta', icon: '🧶'},
};

function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'});
}

/** The zigzag running-stitch line. */
function Stitch({vertical = false, className = ''}) {
    // One repeating zigzag, stretched to fill whichever axis it runs along.
    const d = vertical
        ? 'M6 0 L0 22 L12 44 L0 66 L12 88 L0 110 L12 132 L0 154 L12 176 L6 198'
        : 'M0 6 L22 0 L44 12 L66 0 L88 12 L110 0 L132 12 L154 0 L176 12 L198 6';

    return (
        <svg
            viewBox={vertical ? '0 0 12 198' : '0 0 198 12'}
            preserveAspectRatio="none"
            className={className}
            fill="none"
            aria-hidden="true"
        >
            <path
                d={d}
                stroke={SITE.colors.magenta}
                strokeWidth={vertical ? 2 : 2}
                strokeLinecap="round"
                strokeDasharray="7 6"
                opacity="0.45"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}

function OrderCard({order, compact = false}) {
    const style = STATUS_STYLES[order.status] || STATUS_STYLES.Crafting;
    const name = order.product?.name || 'Item';
    const unitPrice = order.product?.price;

    return (
        <div className={`gy-card p-3 ${compact ? '' : 'sm:p-4'}`}>
            <div className="flex items-center gap-3">
                <img
                    src={order.product?.image || yarnPlaceholder(name)}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-magenta/15"
                />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold leading-tight text-maroon">{name}</p>
                    <p className="mt-0.5 text-[11px] text-maroon-muted">
                        {order.id} · Qty {order.qty}
                    </p>
                    {unitPrice !== null && unitPrice !== undefined && (
                        <p className="mt-0.5 text-xs font-semibold text-magenta">
                            {formatPrice(unitPrice * (order.qty || 1))}
                        </p>
                    )}
                </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-maroon-muted">
                    {formatDate(order.date)}
                </span>
                <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${style.chip}`}
                >
                    <span aria-hidden="true">{style.icon}</span> {order.status}
                </span>
            </div>
        </div>
    );
}

export default function OrderTimeline({orders}) {
    if (!orders.length) {
        return (
            <p className="gy-card px-6 py-10 text-center text-sm text-maroon-muted">
                No orders yet — your first little parcel will show up here.
            </p>
        );
    }

    return (
        <>
            {/* ── Mobile / tablet: vertical ─────────────────────────────── */}
            <div className="relative lg:hidden">
                {/* stitch running down the gutter */}
                <div className="absolute bottom-4 left-[13px] top-4 w-3">
                    <Stitch vertical className="h-full w-full" />
                </div>

                <ol className="space-y-5">
                    {orders.map((order, i) => {
                        const style = STATUS_STYLES[order.status] || STATUS_STYLES.Crafting;
                        return (
                            <motion.li
                                key={order.id}
                                initial={{opacity: 0, x: -16}}
                                whileInView={{opacity: 1, x: 0}}
                                viewport={{once: true, margin: '-30px'}}
                                transition={{duration: 0.4, delay: i * 0.06}}
                                className="relative pl-11"
                            >
                                {/* the stop */}
                                <span
                                    className={`absolute left-0 top-5 h-6 w-6 rounded-full border-[3px]
                                                border-cream ${style.dot} shadow-soft`}
                                    aria-hidden="true"
                                />
                                <OrderCard order={order} compact />
                            </motion.li>
                        );
                    })}
                </ol>
            </div>

            {/* ── Desktop: horizontal ───────────────────────────────────── */}
            <div className="hidden lg:block">
                <div
                    className="-mx-4 overflow-x-auto px-4 pb-2
                               [scrollbar-width:thin]"
                >
                    <div className="relative min-w-max pb-14 pt-1">
                        {/* stitch running through the row of stops */}
                        <div className="absolute bottom-[2.35rem] left-0 right-0 h-3">
                            <Stitch className="h-full w-full" />
                        </div>

                        <ol className="flex items-end gap-6">
                            {orders.map((order, i) => {
                                const style =
                                    STATUS_STYLES[order.status] || STATUS_STYLES.Crafting;
                                return (
                                    <motion.li
                                        key={order.id}
                                        initial={{opacity: 0, y: 20}}
                                        whileInView={{opacity: 1, y: 0}}
                                        viewport={{once: true, margin: '-30px'}}
                                        transition={{duration: 0.4, delay: i * 0.07}}
                                        className="relative w-64 shrink-0"
                                    >
                                        <OrderCard order={order} />

                                        {/* connector down to the stitch */}
                                        <span
                                            className="absolute -bottom-6 left-1/2 h-6 w-px -translate-x-1/2
                                                       bg-magenta/30"
                                            aria-hidden="true"
                                        />
                                        {/* the stop */}
                                        <span
                                            className={`absolute -bottom-[2.1rem] left-1/2 h-5 w-5 -translate-x-1/2
                                                        rounded-full border-[3px] border-cream ${style.dot}
                                                        shadow-soft`}
                                            aria-hidden="true"
                                        />
                                    </motion.li>
                                );
                            })}
                        </ol>
                    </div>
                </div>
            </div>
        </>
    );
}
