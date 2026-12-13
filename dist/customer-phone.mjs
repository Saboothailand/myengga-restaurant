// Preserve existing E.164 identity keys. Recognize Thai domestic numbers before
// interpreting 00 as an international prefix so a ten-digit local number is not truncated.
export function normalizePhone(value){let s=String(value||'').normalize('NFKC').replace(/[^\d+]/g,'');if(/^0\d{9}$/.test(s)||/^0[1-9]\d{7}$/.test(s))s='+66'+s.slice(1);else if(s.startsWith('00'))s='+'+s.slice(2);if(/^66\d{8,9}$/.test(s))s='+'+s;return /^\+?\d{7,15}$/.test(s)?s:''}
export function displayPhone(value){const s=String(value||'');return /^\+66\d{8,9}$/.test(s)?'0'+s.slice(3):s}
