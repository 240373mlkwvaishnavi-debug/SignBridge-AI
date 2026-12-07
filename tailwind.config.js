/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2563EB',
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
        },
        secondary: {
          DEFAULT: '#06B6D4',
          50: '#ECFEFF',
          500: '#06B6D4',
          600: '#0891B2',
        },
        accent: {
          DEFAULT: '#8B5CF6',
          50: '#F5F3FF',
          500: '#8B5CF6',
          600: '#7C3AED',
        },
        surface: {
          bg: '#F8FAFC',
          card: '#FFFFFF',
          darkBg: '#0B1120',
          darkCard: '#111827',
        },
        ink: {
          main: '#0F172A',
          muted: '#64748B',
        },
        status: {
          success: '#16A34A',
          error: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '18px',
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)',
        'soft-lg': '0 12px 36px -8px rgba(37, 99, 235, 0.12), 0 4px 12px rgba(15, 23, 42, 0.05)',
      },
    },
  },
  plugins: [],
};
