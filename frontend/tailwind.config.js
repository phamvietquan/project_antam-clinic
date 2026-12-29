/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: '#F7F9FB',
        surface: '#FFFFFF',
        border: '#E2E8F0',
        primary: {
          DEFAULT: '#0F766E',
          hover: '#115E59',
          light: '#F0FDFA',
        },
        ink: {
          DEFAULT: '#1E293B',
          secondary: '#475569',
          muted: '#64748B',
        },
        status: {
          pendingBg: '#FEF3C7',
          pendingText: '#B45309',
          confirmedBg: '#ECFDF5',
          confirmedText: '#047857',
          completedBg: '#F1F5F9',
          completedText: '#475569',
          dangerBg: '#FEF2F2',
          dangerText: '#B91C1C',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '8px',
        lg: '8px',
      },
    },
  },
  plugins: [],
};
