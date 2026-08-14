import {useEffect, useRef, useState} from 'react';

const POINTS = 50;
const HEAD_EASE = 0.35;
const LINK_EASE = 0.25;
const EYE_OFFSET = {x: 26, y: -35};
const STIFFNESS = 1200;
const DAMPING = 50;

export default function ThreadCursor() {
    const [hidden, setHidden] = useState(true);
    const [visible, setVisible] = useState(false);
    const [path, setPath] = useState('');

    const needleRef = useRef(null);
    const pointer = useRef({x: -100, y: -100});
    const needle = useRef({x: -100, y: -100, vx: 0, vy: 0});
    const chain = useRef(Array.from({length: POINTS}, () => ({x: -100, y: -100})));

    useEffect(() => {
        const coarse =
            window.innerWidth < 1024 ||
            'ontouchstart' in window ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        setHidden(coarse);
        if (coarse) return undefined;

        const onResize = () =>
            setHidden(window.innerWidth < 1024 || 'ontouchstart' in window);
        const onMove = e => {
            pointer.current.x = e.clientX;
            pointer.current.y = e.clientY;
            setVisible(true);
        };
        const onEnter = () => setVisible(true);
        const onLeave = () => setVisible(false);

        window.addEventListener('resize', onResize);
        window.addEventListener('mousemove', onMove);
        document.addEventListener('mouseenter', onEnter);
        document.addEventListener('mouseleave', onLeave);

        let raf;
        let last = performance.now();

        const frame = now => {
            const dt = Math.min((now - last) / 1000, 1 / 30);
            last = now;

            const steps = 4;
            const h = dt / steps;
            const n = needle.current;
            for (let i = 0; i < steps; i++) {
                n.vx += (STIFFNESS * (pointer.current.x - n.x) - DAMPING * n.vx) * h;
                n.vy += (STIFFNESS * (pointer.current.y - n.y) - DAMPING * n.vy) * h;
                n.x += n.vx * h;
                n.y += n.vy * h;
            }
            if (needleRef.current) {
                needleRef.current.style.transform =
                    `translate(${n.x}px, ${n.y}px) translate(-8px, -32px)`;
            }

            const pts = chain.current;
            const tx = pointer.current.x + EYE_OFFSET.x;
            const ty = pointer.current.y + EYE_OFFSET.y;
            pts[0].x += (tx - pts[0].x) * HEAD_EASE;
            pts[0].y += (ty - pts[0].y) * HEAD_EASE;
            for (let i = 1; i < pts.length; i++) {
                pts[i].x += (pts[i - 1].x - pts[i].x) * LINK_EASE;
                pts[i].y += (pts[i - 1].y - pts[i].y) * LINK_EASE;
            }

            setPath(
                pts.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' '),
            );

            raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', onResize);
            window.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseenter', onEnter);
            document.removeEventListener('mouseleave', onLeave);
        };
    }, []);

    if (hidden || !visible) return null;

    return (
        <div className="fixed inset-0 pointer-events-none" style={{zIndex: 9999}}>
            <svg className="absolute inset-0 w-full h-full">
                <filter id="yarn-glow">
                    <feGaussianBlur stdDeviation="1" result="coloredBlur" />
                    <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>

                <path d={path} fill="none" stroke="black" strokeWidth="5"
                    strokeLinecap="round" strokeLinejoin="round"
                    style={{opacity: 0.05, filter: 'blur(2px)'}} />
                <path d={path} fill="none" stroke="#FF4D94" strokeWidth="4"
                    strokeLinecap="round" strokeLinejoin="round"
                    style={{opacity: 0.8}} filter="url(#yarn-glow)" />
                <path d={path} fill="none" stroke="#FF85B3" strokeWidth="1.5"
                    strokeLinecap="round" strokeLinejoin="round"
                    strokeDasharray="4 2" style={{opacity: 0.4}} />
            </svg>

            <div ref={needleRef} className="absolute" style={{left: 0, top: 0}}>
                <div style={{transform: 'rotate(-12deg)', transformOrigin: '8px 32px'}}>
                    <svg width="40" height="40" viewBox="0 0 40 40" fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        style={{filter: 'drop-shadow(0 3px 3px rgba(0,0,0,.12))'}}>
                        <path d="M35 5L10 30" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M34 6L11 29" stroke="#F1F5F9" strokeWidth="0.8"
                            strokeLinecap="round" style={{opacity: 0.6}} />
                        <ellipse cx="36" cy="4" rx="3.5" ry="2" transform="rotate(-45 36 4)"
                            stroke="#94A3B8" strokeWidth="1.5" fill="none" />
                        <path d="M10 30L6 34" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                </div>
            </div>
        </div>
    );
}