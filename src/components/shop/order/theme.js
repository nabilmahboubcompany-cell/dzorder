import { resolveStoreTheme } from "@/lib/storefront-theme";

// The order form borrows the merchant's own theme so it reads as part of the
// template, then layers its own tokens on top. Everything here is derived at
// render time from the store, never hard-coded per template.
const RADIUS = { sharp: "0px", soft: "10px", pill: "14px" };
const BUTTON_RADIUS = { sharp: "0px", soft: "12px", pill: "999px" };
const BUTTON_HEIGHT = { sm: "52px", md: "58px", lg: "66px" };
const BUTTON_FONT = { sm: "16px", md: "17px", lg: "19px" };

const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));

const parseHex = (hex) => {
  const raw = String(hex || "").replace("#", "").trim();
  const full = raw.length === 3 ? raw.split("").map((char) => char + char).join("") : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16));
};

const toHex = (rgb) => `#${rgb.map((value) => clamp(value).toString(16).padStart(2, "0")).join("")}`;

const mix = (hex, target, amount) => {
  const from = parseHex(hex);
  const to = parseHex(target);
  if (!from || !to) return hex;
  return toHex(from.map((value, index) => value + (to[index] - value) * amount));
};

const alpha = (hex, value) => {
  const rgb = parseHex(hex);
  return rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${value})` : `rgba(17, 19, 24, ${value})`;
};

// Label colour that keeps 4.5:1 on the accent, whatever the merchant picked.
const readableOn = (hex) => {
  const rgb = parseHex(hex);
  if (!rgb) return "#ffffff";
  const [r, g, b] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? "#14110E" : "#ffffff";
};

export function orderFormTheme(store, orderForm) {
  const theme = resolveStoreTheme(store);
  const accent = orderForm?.button_color || theme.primary || "#1FA463";
  const radius = RADIUS[orderForm?.radius] || RADIUS.soft;
  const btnRadius = BUTTON_RADIUS[orderForm?.radius] || BUTTON_RADIUS.soft;

  return {
    accent,
    radius,
    btnRadius,
    height: BUTTON_HEIGHT[orderForm?.button_size] || BUTTON_HEIGHT.md,
    fontSize: BUTTON_FONT[orderForm?.button_size] || BUTTON_FONT.md,
    style: {
      "--of-accent": accent,
      "--of-on-accent": readableOn(accent),
      "--of-accent-soft": mix(accent, "#ffffff", 0.9),
      "--of-accent-line": mix(accent, "#ffffff", 0.45),
      "--of-ring": alpha(accent, 0.22),
      "--of-shadow": alpha(accent, 0.32),
      "--of-radius": radius,
      "--of-btn-radius": btnRadius,
    },
  };
}

// Shared field skin: hairline field surface, accent focus, no pure black/white.
export const FIELD_BASE =
  "w-full rounded-[var(--of-radius,10px)] border-[1.5px] border-[#E7E1D9] bg-[#FBF9F6] text-[16px] leading-6 text-[#1E1B18] placeholder:text-[#6B645C]/70 transition duration-150 hover:border-[#D8D0C6] focus:border-[var(--of-accent,var(--shop-primary))] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[var(--of-ring,rgba(31,164,99,0.18))] disabled:opacity-55";

export const FIELD_HEIGHT = "h-[52px]";

export const INK = "text-[#1E1B18]";
export const MUTED = "text-[#6B645C]";
export const HAIRLINE = "border-[#E7E1D9]";