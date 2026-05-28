/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#020b14',
          900: '#051325',
          800: '#0a1e36',
          700: '#0F2942',
          600: '#1E3E62',
        },
        tealAccent: {
          500: '#17a589',
          400: '#1abc9c',
          600: '#148f77',
        },
        premiumBlue: '#0A3D62',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        premium: '0 10px 30px -5px rgba(2, 11, 20, 0.05), 0 20px 40px -10px rgba(2, 11, 20, 0.03)',
        cardHover: '0 20px 40px -5px rgba(2, 11, 20, 0.1), 0 25px 50px -12px rgba(2, 11, 20, 0.08)',
      }
    },
  },
  plugins: [],
}

