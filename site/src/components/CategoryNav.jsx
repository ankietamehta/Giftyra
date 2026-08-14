import {motion} from 'framer-motion';

/**
 * Category filter pills + product search.
 *
 * `categories` is derived from whatever Category values the live catalogue
 * records actually use — there is no hard-coded list to drift out of sync.
 *
 * The active pill's magenta background is a shared `layoutId`, so switching
 * tabs slides the highlight across rather than popping it — cheap detail that
 * makes the bar feel considered.
 *
 * The pill row scrolls horizontally on narrow screens instead of wrapping,
 * which keeps the filter to a single predictable line on mobile.
 */
export default function CategoryNav({categories, active, onChange, query, onQueryChange}) {
    return (
        <div className="mx-auto max-w-6xl px-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                {/* Pills */}
                <div
                    className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1
                               [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    role="tablist"
                    aria-label="Product categories"
                >
                    {categories.map((cat) => {
                        const isActive = active === cat.key;
                        const count = cat.count;

                        return (
                            <button
                                key={cat.key}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => onChange(cat.key)}
                                className={`relative shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold
                                            transition-colors duration-200
                                            ${
                                                isActive
                                                    ? 'text-white'
                                                    : 'text-maroon-muted hover:text-maroon'
                                            }`}
                            >
                                {isActive ? (
                                    <motion.span
                                        layoutId="category-pill"
                                        className="absolute inset-0 rounded-full bg-magenta shadow-soft"
                                        transition={{type: 'spring', stiffness: 380, damping: 34}}
                                    />
                                ) : (
                                    <span className="absolute inset-0 rounded-full border border-magenta/25 bg-white/70" />
                                )}

                                <span className="relative z-10 flex items-center gap-1.5">
                                    <span aria-hidden="true">{cat.icon}</span>
                                    {cat.label}
                                    {typeof count === 'number' && (
                                        <span
                                            className={`ml-0.5 rounded-full px-1.5 text-[11px] font-bold
                                                        ${
                                                            isActive
                                                                ? 'bg-white/25 text-white'
                                                                : 'bg-magenta/10 text-magenta'
                                                        }`}
                                        >
                                            {count}
                                        </span>
                                    )}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Search */}
                <div className="relative w-full lg:max-w-xs">
                    <span
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-maroon-muted"
                        aria-hidden="true"
                    >
                        🔍
                    </span>
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => onQueryChange(e.target.value)}
                        placeholder="Search for a creation…"
                        aria-label="Search products"
                        className="w-full rounded-full border border-magenta/25 bg-white/80 py-2.5 pl-11 pr-4
                                   text-sm text-maroon placeholder:text-maroon-muted/70
                                   shadow-soft outline-none transition
                                   focus:border-magenta focus:ring-2 focus:ring-magenta/25"
                    />
                </div>
            </div>
        </div>
    );
}
