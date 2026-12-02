import { useEffect, useState } from "react";
import { tierPrice } from "@/lib/pricing";

const storageKey = (slug) => `dz_cart_${slug}`;
const CART_EVENT = "dz-cart-change";

const sameLine = (a, b) =>
  a.product_id === b.product_id && (a.variant_id || "") === (b.variant_id || "");

export function readCart(slug) {
  if (typeof window === "undefined" || !slug) return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey(slug)) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(slug, items) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(storageKey(slug), JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { slug } }));
}

export function addCartItem(slug, item) {
  const items = readCart(slug);
  const limit = Math.max(1, Number(item.stock_quantity) || 1);
  const index = items.findIndex((line) => sameLine(line, item));
  if (index >= 0) {
    const quantity = Math.min(limit, (items[index].quantity || 1) + (item.quantity || 1));
    items[index] = { ...items[index], ...item, quantity };
  } else {
    items.push({ ...item, quantity: Math.min(limit, item.quantity || 1) });
  }
  writeCart(slug, items);
  return items;
}

export function setCartQuantity(slug, line, quantity) {
  const items = readCart(slug);
  const limit = Math.max(1, Number(line.stock_quantity) || 1);
  const next = Math.min(limit, Math.max(1, Number(quantity) || 1));
  writeCart(
    slug,
    items.map((item) => (sameLine(item, line) ? { ...item, quantity: next } : item)),
  );
}

export function removeCartItem(slug, line) {
  writeCart(
    slug,
    readCart(slug).filter((item) => !sameLine(item, line)),
  );
}

export function clearCart(slug) {
  writeCart(slug, []);
}

export function useCart(slug) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const sync = () => setItems(readCart(slug));
    sync();
    const onCart = (event) => {
      if (!event?.detail?.slug || event.detail.slug === slug) sync();
    };
    window.addEventListener(CART_EVENT, onCart);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_EVENT, onCart);
      window.removeEventListener("storage", sync);
    };
  }, [slug]);

  const priced = items.map((line) => ({
    ...line,
    price: tierPrice(line.base_price ?? line.price, line.quantity_prices, line.quantity),
  }));
  const subtotal = priced.reduce((sum, line) => sum + (Number(line.price) || 0) * (line.quantity || 0), 0);
  const count = priced.reduce((sum, line) => sum + (line.quantity || 0), 0);

  return {
    items: priced,
    count,
    subtotal,
    add: (item) => addCartItem(slug, item),
    setQuantity: (line, quantity) => setCartQuantity(slug, line, quantity),
    remove: (line) => removeCartItem(slug, line),
    clear: () => clearCart(slug),
  };
}