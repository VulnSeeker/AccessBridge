/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          500: '#6366f1',
          600: '#4f46e5', // Matches your UI mockup's purple
          700: '#4338ca',
        },
        slate: {
          900: '#0f172a', // Matches your dark sidebar
        }
      }
    },
  },
  plugins: [],
}
