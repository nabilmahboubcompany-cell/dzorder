/**
 * MFA secret encryption at rest using AES-256-GCM via Web Crypto.
 * Format stored: "v1:<iv-base64>:<ciphertext-base64>"
 * Key from env MFA_ENCRYPTION_KEY (base64, 32 bytes).
 */
const ENC_VERSION = "v1";

function getKeyBytes() {
  const raw = process.env.MFA_ENCRYPTION_KEY;
  if (!raw) throw new Error("MFA_ENCRYPTION_KEY is not configured");
  const bytes = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
  if (bytes.length !== 32) throw new Error("MFA_ENCRYPTION_KEY must be 32 bytes (base64)");
  return bytes;
}

export async function encryptMfaSecret(plaintext) {
  const keyBytes = getKeyBytes();
  const cryptoKey = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, cryptoKey, new TextEncoder().encode(plaintext));
  const enc = b => btoa(String.fromCharCode(...new Uint8Array(b)));
  return `${ENC_VERSION}:${enc(iv)}:${enc(ct)}`;
}

export async function decryptMfaSecret(stored) {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== ENC_VERSION) throw new Error("Invalid encrypted secret format");
  const keyBytes = getKeyBytes();
  const cryptoKey = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]);
  const iv = Uint8Array.from(atob(parts[1]), c => c.charCodeAt(0));
  const ct = Uint8Array.from(atob(parts[2]), c => c.charCodeAt(0));
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, cryptoKey, ct);
  return new TextDecoder().decode(pt);
}