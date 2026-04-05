export default {
  content: ['./index.html','./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans','system-ui','sans-serif'],
        display: ['Syne','sans-serif'],
        mono: ['JetBrains Mono','monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'spin': 'spin 0.7s linear infinite',
      },
      keyframes: {
        fadeIn: { from:{opacity:'0'}, to:{opacity:'1'} },
        slideUp: { from:{transform:'translateY(28px)',opacity:'0'}, to:{transform:'translateY(0)',opacity:'1'} },
        spin: { to:{transform:'rotate(360deg)'} },
      },
    },
  },
  plugins: [],
};
