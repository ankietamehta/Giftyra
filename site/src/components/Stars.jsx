/**
 * Star rating read-out. Renders nothing at all when the record has no
 * rating, so a product with no rating leaves no gap on the card.
 *
 * Only whole stars are drawn — half-star glyphs render inconsistently across
 * platforms, and the numeric value beside them carries the detail.
 */
export default function Stars({rating, size = 'sm'}) {
    if (rating === null || rating === undefined || Number.isNaN(Number(rating))) return null;

    const value = Number(rating);
    const filled = Math.max(0, Math.min(5, Math.round(value)));
    const text = size === 'xs' ? 'text-[11px]' : 'text-sm';

    return (
        <span className="flex items-center gap-1.5" title={`${value} out of 5`}>
            <span aria-hidden="true" className={`${text} tracking-tight text-magenta`}>
                {'★'.repeat(filled)}
                <span className="text-magenta/25">{'★'.repeat(5 - filled)}</span>
            </span>
            <span className={`${text === 'text-sm' ? 'text-xs' : 'text-[10px]'} font-semibold text-maroon-muted`}>
                {value.toFixed(1)}
            </span>
        </span>
    );
}
