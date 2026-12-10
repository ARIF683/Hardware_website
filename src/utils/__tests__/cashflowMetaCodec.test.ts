import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCashflowNoteMeta,
  encodeCashflowNoteMeta,
  getCleanCashflowNote,
  getCashflowBillPhotoUrl,
} from '../cashflowMetaCodec';

describe('cashflowMetaCodec', () => {
  it('round-trips human note and bill photo URL cleanly', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v1/bill_101.jpg';
    const encoded = encodeCashflowNoteMeta({
      cleanNote: 'Freight charges for cement delivery',
      billPhotoUrl: url,
    });

    assert.ok(encoded.includes('||CFMETA:'));
    const parsed = parseCashflowNoteMeta(encoded);
    assert.equal(parsed.cleanNote, 'Freight charges for cement delivery');
    assert.equal(parsed.billPhotoUrl, url);
    assert.equal(getCleanCashflowNote(encoded), 'Freight charges for cement delivery');
    assert.equal(getCashflowBillPhotoUrl(encoded), url);
  });

  it('handles photo-only notes and stripping photo cleanly', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v2/sale_bill.png';
    const photoOnly = encodeCashflowNoteMeta({ cleanNote: '', billPhotoUrl: url });
    assert.equal(photoOnly.startsWith('||CFMETA:'), true);

    const parsed = parseCashflowNoteMeta(photoOnly);
    assert.equal(parsed.cleanNote, '');
    assert.equal(parsed.billPhotoUrl, url);

    const removed = encodeCashflowNoteMeta({ cleanNote: 'Cash counter sale', billPhotoUrl: '' });
    assert.equal(removed, 'Cash counter sale');
    assert.equal(getCashflowBillPhotoUrl(removed), '');
  });

  it('blocks unsafe image URI schemes and falls back safely on malformed metadata', () => {
    const unsafe = encodeCashflowNoteMeta({
      cleanNote: 'Receipt note',
      billPhotoUrl: 'javascript:alert(1)',
    });
    assert.equal(unsafe, 'Receipt note');

    const malformed = parseCashflowNoteMeta('Plain note ||CFMETA:{broken-json');
    assert.equal(malformed.cleanNote, 'Plain note ||CFMETA:{broken-json');
    assert.equal(malformed.billPhotoUrl, '');
  });
});
