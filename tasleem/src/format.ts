/** Reads a typed number: Arabic or Western digits, a decimal comma, and thousands separators. Null if it isn't one. */
export function readNumber(text: string): number | null {
  let s = text.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/٫/g, ".").replace(/[٬\s]/g, "");
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
