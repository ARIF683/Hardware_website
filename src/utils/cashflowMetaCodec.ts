export interface CashflowNoteMeta {
  cleanNote: string;
  billPhotoUrl: string;
}

const CFMETA_MARKER = '||CFMETA:';

export function isSafeBillImageUrl(rawUrl?: string | null): boolean {
  const url = (rawUrl || '').trim();
  if (!url) return false;
  if (url.startsWith('/')) return true;
  const lower = url.toLowerCase();
  if (lower.startsWith('https://') || lower.startsWith('http://')) return true;
  if (lower.startsWith('data:image/')) return true;
  return false;
}

/**
 * Encodes and decodes optional bill photo URL metadata inside DailyCashflowRecord.note
 * matching Android's CashflowMetaCodec so Web and Android share the exact same database schema.
 */
export function parseCashflowNoteMeta(rawNote?: string | null): CashflowNoteMeta {
  const raw = rawNote || '';
  const idx = raw.indexOf(CFMETA_MARKER);
  if (idx < 0) {
    return {
      cleanNote: raw.trim(),
      billPhotoUrl: '',
    };
  }

  const humanNote = raw.slice(0, idx).trim();
  const jsonPart = raw.slice(idx + CFMETA_MARKER.length).trim();
  try {
    const obj = JSON.parse(jsonPart);
    const candidateUrl = typeof obj?.billPhoto === 'string' ? obj.billPhoto.trim() : '';
    return {
      cleanNote: humanNote,
      billPhotoUrl: isSafeBillImageUrl(candidateUrl) ? candidateUrl : '',
    };
  } catch (e) {
    console.warn('CashflowMetaCodec parse fallback:', e);
    return {
      cleanNote: raw.trim(),
      billPhotoUrl: '',
    };
  }
}

export function encodeCashflowNoteMeta(meta: CashflowNoteMeta): string {
  const clean = (meta.cleanNote || '').split(CFMETA_MARKER).join(' ').trim();
  const candidateUrl = (meta.billPhotoUrl || '').trim();
  const safeUrl = isSafeBillImageUrl(candidateUrl) ? candidateUrl : '';
  if (!safeUrl) {
    return clean;
  }
  const encodedJson = JSON.stringify({ billPhoto: safeUrl });
  return clean ? `${clean} ${CFMETA_MARKER}${encodedJson}` : `${CFMETA_MARKER}${encodedJson}`;
}

export function getCleanCashflowNote(rawNote?: string | null): string {
  return parseCashflowNoteMeta(rawNote).cleanNote;
}

export function getCashflowBillPhotoUrl(rawNote?: string | null): string {
  return parseCashflowNoteMeta(rawNote).billPhotoUrl;
}
