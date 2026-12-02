import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, `${i / 100}`])),
  		borderRadius: {
  			DEFAULT: '0.75rem',
  			sm: '0.375rem',
  			md: '0.5rem',
  			lg: '0.75rem',
  			xl: '1rem'
  		},
  		colors: {
  			white: '#FFFFFF',
  			black: '#09090B',
  			brand: {
  				50: '#FAFAFA',
  				100: '#F4F4F5',
  				200: '#E4E4E7',
  				300: '#D4D4D8',
  				400: '#A1A1AA',
  				500: '#71717A',
  				600: '#27272A',
  				700: '#18181B',
  				800: '#111113',
  				900: '#09090B'
  			},
  			surface: 'hsl(var(--card))',
  			app: 'hsl(var(--background))',
  			success: {
  				DEFAULT: 'hsl(var(--success))',
  				50: '#ECFDF3', 100: '#D1FADF', 200: '#A6F4C5', 300: '#6CE9A6', 400: '#32D583',
  				500: '#12B76A', 600: '#15803D', 700: '#027A48', 800: '#05603A', 900: '#054F31'
  			},
  			warning: {
  				DEFAULT: 'hsl(var(--warning))',
  				50: '#FFFAEB', 100: '#FEF0C7', 200: '#FEDF89', 300: '#FEC84B', 400: '#FDB022',
  				500: '#F79009', 600: '#B45309', 700: '#B54708', 800: '#93370D', 900: '#7A2E0E'
  			},
  			danger: {
  				DEFAULT: 'hsl(var(--destructive))',
  				50: '#FEF3F2', 100: '#FEE4E2', 200: '#FECDCA', 300: '#FDA29B', 400: '#F97066',
  				500: '#F04438', 600: '#DC2626', 700: '#B42318', 800: '#912018', 900: '#7A271A'
  			},
  			neutral: {
  				50: '#FAFAFA', 100: '#F4F4F5', 200: '#E4E4E7', 300: '#D4D4D8', 400: '#A1A1AA',
  				500: '#71717A', 600: '#52525B', 700: '#3F3F46', 800: '#27272A', 900: '#18181B'
  			},
  			rail: {
  				DEFAULT: 'hsl(var(--rail))',
  				2: 'hsl(var(--rail-2))',
  				3: 'hsl(var(--rail-3))',
  				foreground: 'hsl(var(--rail-foreground))',
  				muted: 'hsl(var(--rail-muted))'
  			},
  			navy: {
  				50: '#FAFAFA',
  				100: '#F4F4F5',
  				200: '#E4E4E7',
  				300: '#D4D4D8',
  				400: '#A1A1AA',
  				500: '#71717A',
  				600: '#52525B',
  				700: '#3F3F46',
  				800: '#27272A',
  				900: '#111113',
  				950: '#09090B'
  			},
  			sand: {
  				50: '#FAFAFA',
  				100: '#F4F4F5',
  				200: '#E4E4E7',
  				300: '#D4D4D8'
  			},
  			paper: {
  				DEFAULT: 'hsl(var(--paper))',
  				2: 'hsl(var(--paper-2))',
  				3: 'hsl(var(--paper-3))'
  			},
  			ink: 'hsl(var(--ink))',
  			line: {
  				DEFAULT: 'hsl(var(--line))',
  				strong: 'hsl(var(--line-strong))'
  			},
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		fontFamily: {
  			heading: ['var(--font-heading)'],
  			body: ['var(--font-body)'],
  			display: ['var(--font-display)'],
  			mono: ['var(--font-mono)']
  		},
  		transitionDuration: {
  			240: '240ms'
  		},
  		boxShadow: {
  			sm: '0 1px 2px 0 rgb(24 24 27 / 0.05)',
  			md: '0 4px 12px -2px rgb(24 24 27 / 0.08), 0 2px 4px -2px rgb(24 24 27 / 0.06)',
  			lg: '0 16px 40px -12px rgb(24 24 27 / 0.16)',
  			soft: '0 1px 2px 0 rgb(24 24 27 / 0.04)',
  			lift: '0 16px 40px -12px rgb(24 24 27 / 0.16)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			},
  			'fade-up': {
  				from: { opacity: '0', transform: 'translateY(12px)' },
  				to: { opacity: '1', transform: 'translateY(0)' }
  			},
  			'draw-line': {
  				from: { strokeDashoffset: '1' },
  				to: { strokeDashoffset: '0' }
  			},
  			marquee: {
  				from: { transform: 'translateX(0)' },
  				to: { transform: 'translateX(-50%)' }
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.24s ease-out',
  			'accordion-up': 'accordion-up 0.24s ease-out',
  			'fade-up': 'fade-up 0.5s cubic-bezier(.2,.7,.2,1) both',
  			marquee: 'marquee 24s linear infinite'
  		}
  	}
  },
  plugins: [animate],
}
