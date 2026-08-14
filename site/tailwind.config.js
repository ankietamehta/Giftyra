/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                // Woolly Wonders brand palette
                cream: '#FDF0F3', // soft pink page background
                magenta: {
                    DEFAULT: '#E91E8C', // primary accent
                    soft: '#F7A8D0',
                    softer: '#FBD5E7',
                    deep: '#C2126F',
                },
                maroon: {
                    DEFAULT: '#3B0F1A', // body text
                    muted: '#7A4A57',
                },
            },
            fontFamily: {
                script: ['"Caveat"', 'cursive'],
                display: ['"Quicksand"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                sans: ['"Quicksand"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
            },
            borderRadius: {
                '2xl': '1rem',
                '3xl': '1.5rem',
            },
            boxShadow: {
                soft: '0 4px 20px -4px rgba(233, 30, 140, 0.14)',
                lift: '0 18px 40px -12px rgba(233, 30, 140, 0.28)',
                thread: '0 0 6px rgba(233, 30, 140, 0.55)',
            },
            keyframes: {
                float: {
                    '0%, 100%': {transform: 'translate3d(0, 0, 0) scale(1)'},
                    '33%': {transform: 'translate3d(30px, -40px, 0) scale(1.06)'},
                    '66%': {transform: 'translate3d(-25px, 25px, 0) scale(0.96)'},
                },
                sway: {
                    '0%, 100%': {transform: 'rotate(-3deg)'},
                    '50%': {transform: 'rotate(3deg)'},
                },
            },
            animation: {
                float: 'float 22s ease-in-out infinite',
                sway: 'sway 6s ease-in-out infinite',
            },
        },
    },
    plugins: [],
};
