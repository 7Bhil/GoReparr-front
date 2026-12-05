/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Montserrat', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        heading: ['Satoshi', 'Montserrat', 'sans-serif'],
        display: ['Satoshi', 'Montserrat', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#0E3864',
          dark: '#082544',
          deep: '#061B33',
          orange: '#FD6D00',
          black: '#000000',
          amber: '#F59E0B',
          emerald: '#10B981',
          light: '#FAF8F5',
        },
        surface: {
          ivory: '#FAF8F5',
          sand: '#F2EFE9',
          stone: '#E6E0D6',
          card: '#FFFFFF',
        },
        ink: {
          DEFAULT: '#10223A',
          muted: '#4A5D75',
          subtle: '#64768C',
        },
        primary: {
          DEFAULT: '#FD6D00',
          hover: '#DF5E00',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#0E3864',
          hover: '#082544',
          foreground: '#FFFFFF',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
      },
      boxShadow: {
        'editorial-sm': '0 1px 2px rgba(14, 56, 100, 0.05), 0 4px 12px -2px rgba(14, 56, 100, 0.06)',
        'editorial-md': '0 4px 12px -2px rgba(14, 56, 100, 0.08), 0 16px 32px -8px rgba(14, 56, 100, 0.10)',
        'editorial-lg': '0 12px 24px -6px rgba(8, 37, 68, 0.14), 0 28px 56px -12px rgba(8, 37, 68, 0.18)',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [],
}
