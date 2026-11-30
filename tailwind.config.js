/** @type {import('tailwindcss').Config} */
import cq from "@tailwindcss/container-queries"
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [cq],
}
