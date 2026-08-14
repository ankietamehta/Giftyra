import ProductCard from './ProductCard';

/** Skeleton tiles shown while the catalogue request is in flight. */
function Skeleton() {
    return (
        <div className="gy-card overflow-hidden">
            <div className="aspect-square animate-pulse bg-magenta-softer/60" />
            <div className="space-y-2.5 p-4">
                <div className="h-2.5 w-1/3 animate-pulse rounded-full bg-magenta-softer/70" />
                <div className="h-3.5 w-4/5 animate-pulse rounded-full bg-magenta-softer/70" />
                <div className="h-4 w-1/3 animate-pulse rounded-full bg-magenta-softer/70" />
                <div className="h-7 w-full animate-pulse rounded-full bg-magenta-softer/50" />
            </div>
        </div>
    );
}

export default function ProductGrid({products, loading, onOpen, onAdd}) {
    const gridClass =
        'grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4';

    if (loading) {
        return (
            <div className={gridClass}>
                {Array.from({length: 8}, (_, i) => (
                    <Skeleton key={i} />
                ))}
            </div>
        );
    }

    if (!products.length) {
        return (
            <div className="gy-card mx-auto max-w-md px-6 py-14 text-center">
                <div className="mb-3 text-5xl" aria-hidden="true">
                    🧺
                </div>
                <h3 className="text-lg font-bold text-maroon">Nothing here just yet</h3>
                <p className="mt-1.5 text-sm text-maroon-muted">
                    Try a different category, or clear your search to see everything we make.
                </p>
            </div>
        );
    }

    return (
        <div className={gridClass}>
            {products.map((product, i) => (
                <ProductCard
                    key={product.id}
                    product={product}
                    index={i}
                    onOpen={onOpen}
                    onAdd={onAdd}
                />
            ))}
        </div>
    );
}
