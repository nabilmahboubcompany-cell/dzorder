// Algerian phone helpers shared by the dashboard and the public storefront.

export const digitsOf = (value) => String(value || "").replace(/\D/g, "");

// Returns a stored phone in the local form 0XXXXXXXXX (mobile) or 0XXXXXXXX (landline).
export const normalizeDzPhone = (value) => {
  let digits = digitsOf(value);
  if (digits.startsWith("00213")) digits = digits.slice(5);
  else if (digits.startsWith("213")) digits = digits.slice(3);
  digits = digits.replace(/^0+/, "");
  return digits ? `0${digits}` : "";
};

// Mobile: 05/06/07 + 8 digits. Landline: 02/03/04 + 7 digits.
export const isValidDzPhone = (value) => {
  const phone = normalizeDzPhone(value);
  return /^0[567]\d{8}$/.test(phone) || /^0[234]\d{7}$/.test(phone);
};

export const PHONE_ERROR_AR = "رقم الهاتف غير صحيح، مثال: 0551234567";
export const PHONE_ERROR_FR = "Numéro de téléphone invalide, ex : 0551234567";