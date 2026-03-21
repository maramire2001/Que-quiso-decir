export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        stitchOrange: '#ff6600',
      },
      fontFamily: {
        sans: ['Roboto', 'sans-serif'],
        serif: ['Roboto', 'sans-serif'], // Cambiar también serif a sans para consistencia
      }
    },
  },
  plugins: [],
}
