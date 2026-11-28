/** @type {import('tailwindcss').Config} */
// Configuración de Tailwind CSS para EduSense.
// Autor: Fanny Mayorga | Fecha: 16-09-2026
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx,css}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: 'rgb(var(--primary-50-rgb) / <alpha-value>)',
          100: 'rgb(var(--primary-100-rgb) / <alpha-value>)',
          200: 'rgb(var(--primary-200-rgb) / <alpha-value>)',
          300: 'rgb(var(--primary-300-rgb) / <alpha-value>)',
          400: 'rgb(var(--primary-400-rgb) / <alpha-value>)',
          500: 'rgb(var(--primary-500-rgb) / <alpha-value>)',
          600: 'rgb(var(--primary-600-rgb) / <alpha-value>)',
          700: 'rgb(var(--primary-700-rgb) / <alpha-value>)',
          800: 'rgb(var(--primary-800-rgb) / <alpha-value>)',
          900: 'rgb(var(--primary-900-rgb) / <alpha-value>)',
          950: 'rgb(var(--primary-950-rgb) / <alpha-value>)',
        },
        accent: {
          50: 'rgb(var(--accent-50-rgb) / <alpha-value>)',
          100: 'rgb(var(--accent-100-rgb) / <alpha-value>)',
          200: 'rgb(var(--accent-200-rgb) / <alpha-value>)',
          300: 'rgb(var(--accent-300-rgb) / <alpha-value>)',
          400: 'rgb(var(--accent-400-rgb) / <alpha-value>)',
          500: 'rgb(var(--accent-500-rgb) / <alpha-value>)',
          600: 'rgb(var(--accent-600-rgb) / <alpha-value>)',
          700: 'rgb(var(--accent-700-rgb) / <alpha-value>)',
          800: 'rgb(var(--accent-800-rgb) / <alpha-value>)',
          900: 'rgb(var(--accent-900-rgb) / <alpha-value>)',
          950: 'rgb(var(--accent-950-rgb) / <alpha-value>)',
        },
        surface: 'rgb(var(--bg-surface-rgb, 255 255 255) / <alpha-value>)',
        line: 'rgb(var(--border-color-rgb, 226 232 240) / <alpha-value>)',
        ink: 'rgb(var(--ink-rgb, 30 41 59) / <alpha-value>)',
        muted: 'rgb(var(--muted-rgb, 100 116 139) / <alpha-value>)',
        state: {
          success: 'rgb(var(--success-rgb, 16 185 129) / <alpha-value>)',
          warning: 'rgb(var(--warning-rgb, 217 119 6) / <alpha-value>)',
          danger: 'rgb(var(--danger-rgb, 220 38 38) / <alpha-value>)',
          info: 'rgb(var(--info-rgb, 37 99 235) / <alpha-value>)',
          violet: 'rgb(var(--violet-rgb, 139 92 246) / <alpha-value>)',
        },
        telemetry: 'rgb(var(--dark-surface-rgb, 11 17 26) / <alpha-value>)',
      },
    },
  },
  plugins: [],
}