import { secrets } from "base44:runtime";

const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));

async function key() {
  const hex = await secrets.get("DZORDER_CARRIER_ENCRYPTION_KEY");
  if (!/^[a-f0-9]{64}$/i.test(String(hex || ""))) {
    throw new Error("مفتاح التشفير غير مضبوط على الخادم");
  }
  return Uint8Array.from(String(hex).match(/.{2}/g), (part) => parseInt(part, 16));
}

/** AES-GCM box for account credentials; secrets never leave the server in clear. */
export async function encryptSecret(payload) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cryptoKey = await crypto.subtle.importKey("raw", await key(), "AES-GCM", false, ["encrypt"]);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    cryptoKey,
    new TextEncoder().encode(JSON.stringify(payload)),
  );
  return { iv: toBase64(iv), ciphertext: toBase64(encrypted) };
}

export async function decryptSecret({ iv, ciphertext }) {
  if (!iv || !ciphertext) throw new Error("بيانات الربط غير مكتملة");
  const cryptoKey = await crypto.subtle.importKey("raw", await key(), "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) }, cryptoKey, fromBase64(ciphertext));
  return JSON.parse(new TextDecoder().decode(plain));
}