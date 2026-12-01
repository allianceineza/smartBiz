/** 12500 → "12,500 RWF". Amounts from the API are strings (DECIMAL) or numbers. */
export function formatRWF(amount: number | string): string {
  const n = typeof amount === 'string' ? Number(amount) : amount;
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(n))} RWF`;
}

/** Day/month/year, the format used in Rwanda, for both languages: 01/12/2026. */
export function formatDate(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}
