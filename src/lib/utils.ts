import { VietQRParams } from './types';

/**
 * Generate VietQR URL using napas247 API format
 * Docs: https://vietqr.io/danh-sach-api/
 */
export function generateVietQRUrl(params: VietQRParams): string {
  const { bankCode, accountNumber, amount, description, accountName } = params;

  // VietQR napas URL format
  const base = 'https://img.vietqr.io/image';
  const template = 'compact2'; // compact, compact2, print, qr_only

  const encodedDesc = encodeURIComponent(description);
  const encodedName = accountName ? encodeURIComponent(accountName) : '';

  let url = `${base}/${bankCode}-${accountNumber}-${template}.png`;
  url += `?amount=${amount}`;
  url += `&addInfo=${encodedDesc}`;
  if (encodedName) url += `&accountName=${encodedName}`;

  return url;
}

/**
 * Format currency in Vietnamese style
 */
export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    minimumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format date/time in Vietnamese style
 */
export function formatDateTime(isoString: string, locale = 'vi-VN'): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

/**
 * Format short date
 */
export function formatDate(isoString: string, locale = 'vi-VN'): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

/**
 * Generate match share URL
 */
export function getMatchVoteUrl(matchId: string, baseUrl?: string): string {
  const base = baseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  return `${base}/vote/${matchId}`;
}

/**
 * Validate hex color
 */
export function isValidHexColor(color: string): boolean {
  return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color);
}

/**
 * Lighten / darken a hex color
 */
export function adjustColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amount));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

/**
 * Generate transfer description/note
 */
export function generateTransferNote(matchName: string, participantName: string): string {
  // Remove diacritics and special chars for bank transfer
  const cleanMatch = matchName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .substring(0, 20);
  const cleanName = participantName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .substring(0, 15);
  return `${cleanMatch} ${cleanName}`.trim();
}
