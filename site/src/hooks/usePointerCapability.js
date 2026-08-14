import {useEffect, useState} from 'react';

/**
 * True only on devices with a precise pointer (mouse/trackpad) that can
 * hover — i.e. desktop. Used to gate the custom thread cursor and the card
 * tilt effect, both of which are meaningless (and harmful) on touch.
 *
 * Listens for changes so plugging in a mouse on a hybrid device works.
 */
export function useHasFinePointer() {
    const [fine, setFine] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;

        const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
        const update = () => setFine(mq.matches);

        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    return fine;
}

/** True when the user has asked for reduced motion. */
export function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;

        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => setReduced(mq.matches);

        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    return reduced;
}
