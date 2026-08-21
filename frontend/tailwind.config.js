/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      screens: {
        xs: '425px',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        display: ['"Playfair Display"', 'Georgia', 'Cambria', 'serif'],
      },
      colors: {
        /* Brand: warm terracotta / clay — reflects the artisan, heritage positioning */
        clay: {
          50: '#fdf6f1',
          100: '#fae8dc',
          200: '#f3cfb5',
          300: '#e9ae86',
          400: '#dd8757',
          500: '#d16a36',
          600: '#bd532b',
          700: '#9c4026',
          800: '#7e3624',
          900: '#672f21',
          950: '#37150e',
        },
        /* Secondary: aged brass, for accents and highlights */
        brass: {
          50: '#fdfaec',
          100: '#faf2ca',
          200: '#f4e392',
          300: '#eecd58',
          400: '#e9b632',
          500: '#d9971a',
          600: '#bc7314',
          700: '#965214',
          800: '#7c4117',
          900: '#693616',
          950: '#3d1b08',
        },
        /* Neutral: warm stone greys so nothing reads cold/blue */
        ink: {
          50: '#f8f7f5',
          100: '#efedea',
          200: '#dedad4',
          300: '#c6c0b7',
          400: '#a8a096',
          500: '#8d8479',
          600: '#736b62',
          700: '#5e5750',
          800: '#4e4944',
          900: '#443f3b',
          950: '#26231f',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(38, 35, 31, 0.04), 0 4px 16px -4px rgba(38, 35, 31, 0.08)',
        'card-hover':
          '0 2px 4px rgba(38, 35, 31, 0.06), 0 12px 32px -8px rgba(38, 35, 31, 0.16)',
        header: '0 1px 0 rgba(38, 35, 31, 0.06), 0 4px 16px -8px rgba(38, 35, 31, 0.12)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      transitionTimingFunction: {
        'out-soft': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out both',
        'fade-in-up': 'fade-in-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'scale-in': 'scale-in 0.18s cubic-bezier(0.22, 1, 0.36, 1) both',
        marquee: 'marquee 45s linear infinite',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'fade-in-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
      },
    },
  },
  plugins: [],
}
