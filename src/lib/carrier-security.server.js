import { secrets } from "base44:runtime";

const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));

async function encryptionKey() {
  const hex = await secrets.get("DZORDER_CARRIER_ENCRYPTION_KEY");
  if (!/^[a-f0-9]{64}$/i.test(String(hex || ""))) {
    throw new Error("مفتاح تشفير بيانات شركات التوصيل غير مضبوط على الخادم");
  }
  return Uint8Array.from(String(hex).match(/.{2}/g), (part) => parseInt(part, 16));
}

export async function encryptCarrierCredentials(credentials) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", await encryptionKey(), "AES-GCM", false, ["encrypt"]);
  const plaintext = new TextEncoder().encode(JSON.stringify(credentials));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return { credentials_iv: toBase64(iv), credentials_ciphertext: toBase64(encrypted) };
}

export async function decryptCarrierCredentials({ credentials_iv, credentials_ciphertext }) {
  if (!credentials_iv || !credentials_ciphertext) throw new Error("بيانات الربط غير مكتملة");
  const key = await crypto.subtle.importKey("raw", await encryptionKey(), "AES-GCM", false, ["decrypt"]);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(credentials_iv) },
    key,
    fromBase64(credentials_ciphertext),
  );
  return JSON.parse(new TextDecoder().decode(plaintext));
}
