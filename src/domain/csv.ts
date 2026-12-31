/** Quotes every cell and defuses anything a spreadsheet would run as a formula. */
const cell = (v: string | number) => {
  const s = String(v);
  return `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
/** Starts with a byte-order mark so Excel opens Thai correctly. */
export const toCsv = (rows: (string | number)[][]) => '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
