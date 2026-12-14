/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      colors: {
        parchment: '#f7f4ec',
        linen: '#efe9db',
        sand: '#f1ecdf',
        espresso: '#1e1b16',
        taupe: '#6b655b',
        terracotta: '#a44a1d',
        'terracotta-dark': '#8b3c15',
        olive: '#343d32',
        gold: '#c9a227',
      },
    },
  },
  plugins: [],
};
