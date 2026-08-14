import {useMemo} from 'react';
import {motion} from 'framer-motion';
import {SITE, formatPrice} from '../config/site';
import {ACCOUNT, buildFavourites, buildOrders, deriveBadge} from '../data/demoAccount';
import {avatarPlaceholder} from '../utils/placeholder';
import OrderTimeline from './OrderTimeline';
import FavouritesGrid from './FavouritesGrid';
import DataSourceNotice from './DataSourceNotice';
import StitchDivider from './decor/StitchDivider';

/**
 * Small labelled statistic used in the header row.
 *
 * A `null` value renders as an em dash rather than a number. That distinction
 * matters here: "0 orders" is a claim about the account, whereas "—" says we
 * have nothing to count yet — which is the truth whenever the catalogue these
 * figures are derived from hasn't loaded.
 */
function Stat({label, value}) {
    return (
        <div className="text-center sm:text-left">
            <div className="text-xl font-extrabold text-magenta sm:text-2xl">
                {value === null ? <span className="text-magenta/40">—</span> : value}
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-maroon-muted">
                {label}
            </div>
        </div>
    );
}

export default function ProfilePage({
    products = [],
    onOpenProduct,
    loading = false,
    error = null,
}) {
    // Both lists are built from the live catalogue, so they re-derive whenever
    // the shop's products change.
    const orders = useMemo(() => buildOrders(products), [products]);
    const favourites = useMemo(() => buildFavourites(products), [products]);

    const badge = deriveBadge(orders);
    const bg = SITE.backgrounds.profile;

    // No catalogue means no orders and no saved items to derive — see
    // data/demoAccount.js. Reporting zeros here would read as "you have never
    // ordered anything", which is a different statement from "we haven't been
    // able to look".
    const hasCatalogue = products.length > 0;

    const totalSpent = orders.reduce(
        (sum, o) => sum + (o.product?.price || 0) * (o.qty || 1),
        0,
    );

    return (
        <div className="relative">
            {bg && (
                <div
                    className="absolute inset-0 -z-10 bg-cover bg-center"
                    style={{backgroundImage: `url(${bg})`, opacity: SITE.backgroundOpacity}}
                    aria-hidden="true"
                />
            )}

            <div className="mx-auto max-w-6xl px-4 py-10">
                {/* ── Header ────────────────────────────────────────────── */}
                <motion.section
                    initial={{opacity: 0, y: 18}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.5, ease: [0.22, 1, 0.36, 1]}}
                    className="gy-card flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8"
                >
                    <div className="relative shrink-0">
                        <img
                            src={ACCOUNT.avatar || avatarPlaceholder(ACCOUNT.name)}
                            alt=""
                            className="h-24 w-24 rounded-full ring-4 ring-white shadow-soft"
                        />
                        <span
                            className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center
                                       rounded-full bg-white text-lg shadow-soft"
                            aria-hidden="true"
                        >
                            {badge.icon}
                        </span>
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                        <h1 className="text-2xl font-extrabold text-maroon">{ACCOUNT.name}</h1>
                        <p className="mt-0.5 text-sm text-maroon-muted">
                            {ACCOUNT.handle} · {ACCOUNT.joined}
                        </p>

                        {/* level badge derived from most-ordered category */}
                        <div className="mt-3 flex justify-center sm:justify-start">
                            <span
                                className="inline-flex items-center gap-2 rounded-full bg-magenta px-4 py-1.5
                                           text-sm font-bold text-white shadow-soft"
                            >
                                <span aria-hidden="true">{badge.icon}</span>
                                {badge.label}
                            </span>
                        </div>
                        {badge.category && (
                            <p className="mt-2 text-xs text-maroon-muted">
                                Earned from {badge.count} {badge.category.toLowerCase()} order
                                {badge.count === 1 ? '' : 's'}
                            </p>
                        )}
                    </div>

                    <div className="flex gap-8 border-t border-magenta/10 pt-5 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
                        <Stat label="Orders" value={hasCatalogue ? orders.length : null} />
                        <Stat label="Saved" value={hasCatalogue ? favourites.length : null} />
                        <Stat
                            label="Spent"
                            value={hasCatalogue ? formatPrice(totalSpent) : null}
                        />
                    </div>
                </motion.section>

                {/* Why those figures are blank. The notice itself only appears
                    when the API is genuinely unreachable, so the sentence
                    beneath it carries the explanation on its own when the
                    catalogue is reachable but simply empty. */}
                {!hasCatalogue && !loading && (
                    <div className="mt-6">
                        <DataSourceNotice error={error} />
                        <p className="mx-auto max-w-2xl text-center text-sm text-maroon-muted">
                            Your order history, saved items and totals are all derived from the
                            live catalogue — there is no separate orders table yet. Until the
                            catalogue loads there is nothing to count, so these figures are blank
                            rather than zero.
                        </p>
                    </div>
                )}

                <StitchDivider />

                {/* ── Order timeline ────────────────────────────────────── */}
                <section>
                    <header className="mb-6">
                        <h2 className="font-script text-4xl text-maroon">Your stitch journey</h2>
                        <p className="mt-1 text-sm text-maroon-muted">
                            Every parcel we've sent your way, in order.
                        </p>
                    </header>

                    <OrderTimeline orders={orders} />
                </section>

                <StitchDivider />

                {/* ── Favourites ────────────────────────────────────────── */}
                <section>
                    <header className="mb-6">
                        <h2 className="font-script text-4xl text-maroon">Saved for later</h2>
                        <p className="mt-1 text-sm text-maroon-muted">
                            Things you've had your eye on.
                        </p>
                    </header>

                    <FavouritesGrid products={favourites} onOpen={onOpenProduct} />
                </section>
            </div>
        </div>
    );
}
