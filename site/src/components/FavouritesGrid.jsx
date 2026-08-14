import {motion} from 'framer-motion';
import {formatPrice} from '../config/site';
import {yarnPlaceholder} from '../utils/placeholder';

/**
 * Saved products in a Pinterest-style masonry.
 *
 * Uses CSS multi-column rather than a JS masonry library: items flow into
 * balanced columns natively, and `break-inside: avoid` (applied via the
 * `.gy-masonry` class in index.css) stops a card being split across a column
 * boundary. Varying the image aspect ratio per item is what gives the
 * staggered, non-uniform look.
 */

// Repeating cycle of heights so the columns stagger rather than line up.
const ASPECTS = ['aspect-[3/4]', 'aspect-square', 'aspect-[4/5]', 'aspect-[3/2]'];

export default function FavouritesGrid({products, onOpen}) {
    if (!products.length) {
        return (
            <p className="gy-card px-6 py-10 text-center text-sm text-maroon-muted">
                Nothing saved yet — tap the heart on anything you love.
            </p>
        );
    }

    return (
        <div className="gy-masonry columns-2 gap-4 md:columns-3 lg:columns-4">
            {products.map((product, i) => (
                <motion.button
                    key={product.id}
                    type="button"
                    onClick={() => onOpen(product)}
                    initial={{opacity: 0, y: 18}}
                    whileInView={{opacity: 1, y: 0}}
                    viewport={{once: true, margin: '-40px'}}
                    transition={{duration: 0.42, delay: Math.min(i, 8) * 0.05}}
                    whileHover={{y: -4}}
                    className="gy-card group mb-4 block w-full overflow-hidden text-left
                               transition-shadow hover:shadow-lift"
                >
                    <div className={`relative overflow-hidden ${ASPECTS[i % ASPECTS.length]}`}>
                        <img
                            src={product.image || yarnPlaceholder(product.name)}
                            alt={product.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500
                                       group-hover:scale-105"
                        />
                        <span
                            className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center
                                       rounded-full bg-white/90 text-sm shadow-soft"
                            aria-label="Saved"
                        >
                            💗
                        </span>
                    </div>

                    <div className="p-3">
                        <p className="line-clamp-2 text-[13px] font-bold leading-snug text-maroon">
                            {product.name}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                            {product.price !== null && (
                                <span className="text-sm font-extrabold text-magenta">
                                    {formatPrice(product.price)}
                                </span>
                            )}
                            {product.category && (
                                <span className="ml-auto text-[10px] font-semibold uppercase tracking-wider text-maroon-muted/80">
                                    {product.category}
                                </span>
                            )}
                        </div>
                    </div>
                </motion.button>
            ))}
        </div>
    );
}
