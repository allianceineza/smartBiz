/**
 * Normalises Rwandan mobile numbers to +2507XXXXXXXX.
 * Accepts "0788123456", "788123456", "250788123456", "+250 788 123 456".
 * Returns null if the value is not a valid Rwandan mobile number.
 */
export function normalizeRwandaPhone(input: string): string | null {
  const digits = input.replace(/[\s\-()]/g, '').replace(/^\+/, '');
  let local: string;
  if (/^2507\d{8}$/.test(digits)) local = digits.slice(3);
  else if (/^07\d{8}$/.test(digits)) local = digits.slice(1);
  else if (/^7\d{8}$/.test(digits)) local = digits;
  else return null;
  return `+250${local}`;
}
