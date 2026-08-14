import {SITE} from '../../config/site';

/**
 * A horizontal rule drawn as hand-stitching: a running zigzag with a small
 * flower at the centre. Used between sections to carry the craft motif
 * without adding visual weight.
 */
export default function StitchDivider({className = '', flower = true}) {
    return (
        <div className={`flex items-center justify-center py-10 ${className}`} aria-hidden="true">
            <svg
                viewBox="0 0 600 24"
                preserveAspectRatio="none"
                className="h-6 w-full max-w-3xl"
                fill="none"
                stroke={SITE.colors.magenta}
                strokeLinecap="round"
            >
                {/* running stitch, left half */}
                <path
                    d="M0 12 L18 5 L36 19 L54 5 L72 19 L90 5 L108 19 L126 5 L144 19
                       L162 5 L180 19 L198 5 L216 19 L234 12"
                    strokeWidth="1.6"
                    opacity="0.4"
                />
                {/* running stitch, right half */}
                <path
                    d="M366 12 L384 19 L402 5 L420 19 L438 5 L456 19 L474 5 L492 19
                       L510 5 L528 19 L546 5 L564 19 L582 5 L600 12"
                    strokeWidth="1.6"
                    opacity="0.4"
                />

                {flower && (
                    <g transform="translate(300 12)" opacity="0.55">
                        <circle cx="0" cy="-6" r="4" strokeWidth="1.4" />
                        <circle cx="5.7" cy="-1.9" r="4" strokeWidth="1.4" />
                        <circle cx="3.5" cy="4.9" r="4" strokeWidth="1.4" />
                        <circle cx="-3.5" cy="4.9" r="4" strokeWidth="1.4" />
                        <circle cx="-5.7" cy="-1.9" r="4" strokeWidth="1.4" />
                        <circle cx="0" cy="0" r="1.8" fill={SITE.colors.magenta} strokeWidth="0" />
                    </g>
                )}
            </svg>
        </div>
    );
}
