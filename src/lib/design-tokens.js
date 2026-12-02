// DzOrder design tokens — المصدر الوحيد لقيم التصميم.
// الألوان تُستخدم عبر أصناف Tailwind (bg-brand-500، text-success-700…)،
// والقيم هنا مرجع للتوثيق والاستخدام البرمجي (رسوم بيانية، حزم PDF، إلخ).

export const colors = {
  primary: {
    50: "#E9F7EF",
    100: "#DDF3E7",
    200: "#B7E6CB",
    300: "#86D5AC",
    400: "#4CC088",
    500: "#1FA463",
    600: "#178A52",
    700: "#126B40",
    800: "#0F5434",
    900: "#0C4229",
  },
  secondary: {
    50: "#F1F5F2",
    100: "#E3EAE5",
    200: "#D2DCD6",
    300: "#B3C1B9",
    400: "#7C8C84",
    500: "#4E5C55",
    600: "#35423B",
    700: "#232E28",
    800: "#16201A",
    900: "#0C1511",
  },
  success: {
    50: "#ECFDF3",
    100: "#D1FADF",
    200: "#A6F4C5",
    300: "#6CE9A6",
    400: "#32D583",
    500: "#12B76A",
    600: "#039855",
    700: "#027A48",
    800: "#05603A",
    900: "#054F31",
  },
  warning: {
    50: "#FFFAEB",
    100: "#FEF0C7",
    200: "#FEDF89",
    300: "#FEC84B",
    400: "#FDB022",
    500: "#F79009",
    600: "#DC6803",
    700: "#B54708",
    800: "#93370D",
    900: "#7A2E0E",
  },
  danger: {
    50: "#FEF3F2",
    100: "#FEE4E2",
    200: "#FECDCA",
    300: "#FDA29B",
    400: "#F97066",
    500: "#F04438",
    600: "#D92D20",
    700: "#B42318",
    800: "#912018",
    900: "#7A271A",
  },
  neutral: {
    50: "#F7FAF8",
    100: "#F1F5F2",
    200: "#E3EAE5",
    300: "#D2DCD6",
    400: "#B3C1B9",
    500: "#7C8C84",
    600: "#4E5C55",
    700: "#35423B",
    800: "#232E28",
    900: "#0C1511",
  },
};

export const fonts = {
  heading: '"IBM Plex Sans Arabic", "Cairo", "Tajawal", ui-sans-serif, system-ui, sans-serif',
  body: '"IBM Plex Sans Arabic", "Cairo", "Tajawal", ui-sans-serif, system-ui, sans-serif',
  display: '"IBM Plex Sans Arabic", "Cairo", "Tajawal", ui-sans-serif, system-ui, sans-serif',
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
};

// أحجام النص 12 → 32
export const fontSizes = {
  xs: { size: 12, line: 18, className: "text-[12px] leading-[18px]" },
  sm: { size: 13, line: 20, className: "text-[13px] leading-[20px]" },
  base: { size: 14, line: 22, className: "text-[14px] leading-[22px]" },
  md: { size: 16, line: 26, className: "text-[16px] leading-[26px]" },
  lg: { size: 18, line: 28, className: "text-[18px] leading-[28px]" },
  xl: { size: 20, line: 30, className: "text-[20px] leading-[30px]" },
  "2xl": { size: 24, line: 34, className: "text-[24px] leading-[34px]" },
  "3xl": { size: 28, line: 38, className: "text-[28px] leading-[38px]" },
  "4xl": { size: 32, line: 42, className: "text-[32px] leading-[42px]" },
};

// تباعد 4 → 64 (px)
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 };

export const radii = { xs: 6, sm: 8, md: 10, lg: 12, xl: 16, full: 999 };

export const shadows = {
  none: "none",
  xs: "0 1px 2px rgba(7,13,10,0.06)",
  sm: "0 2px 8px rgba(7,13,10,0.06)",
  md: "0 8px 24px rgba(7,13,10,0.10)",
  lg: "0 18px 48px -18px rgba(7,13,10,0.28)",
};

// حركات قصيرة 120–280ms
export const motion = {
  fast: "120ms",
  base: "180ms",
  slow: "280ms",
  ease: "cubic-bezier(.2,.7,.2,1)",
};

export const tokens = { colors, fonts, fontSizes, space, radii, shadows, motion };

export default tokens;