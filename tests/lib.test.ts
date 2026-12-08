/// <reference types="node" />
/**
 * Unit tests for the app's pure logic (no React Native needed).
 * Run with `npm test` (node:test + tsx, which resolves the @/ path alias).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { applyFilters, matchesQuery } from '@/data/filters';
import { pros } from '@/data/mock/pros';
import type { NearbyPro } from '@/data/types';
import { isValidCin, normalizeCin } from '@/lib/cin';
import { serverErrorCode } from '@/lib/errors';
import { formatClock, formatDay, formatDecimal, formatDurationRange, formatInt, initials, isSameDay } from '@/lib/format';
import { cumulativeLengths, distanceKm, pointAlong } from '@/lib/geo';
import { formatPhone, toE164 } from '@/lib/phone';

const t = ((key: string, opts?: Record<string, unknown>) => (key === 'time.minuteShort' ? 'min' : key === 'time.hourShort' ? 'h' : `${key}:${JSON.stringify(opts)}`)) as never;

describe('phone numbers', () => {
  it('accepts every way Moroccans type a mobile number', () => {
    for (const input of ['0612345678', '06 12 34 56 78', '+212612345678', '00212612345678', '212612345678', '06.12.34.56.78']) {
      assert.equal(toE164(input), '+212612345678', input);
    }
    assert.equal(toE164('0712345678'), '+212712345678');
  });
  it('refuses landlines and wrong lengths', () => {
    for (const input of ['0537123456', '061234567', '06123456789', 'abc', '']) assert.equal(toE164(input), null, input);
  });
  it('formats for display', () => {
    assert.equal(formatPhone('+212612345678'), '+212 6 12 34 56 78');
  });
});

describe('CIN (Moroccan ID number)', () => {
  it('normalises what people type', () => {
    assert.equal(normalizeCin('ab 123-456'), 'AB123456');
    assert.equal(normalizeCin(' j 4512 '), 'J4512');
  });
  it('matches the server rule: 1–2 letters then 1–6 digits', () => {
    for (const ok of ['AB123456', 'J4512', 'bk 12', 'X1']) assert.ok(isValidCin(ok), ok);
    for (const bad of ['123456', 'ABC123', 'AB1234567', 'AB', '', '12AB']) assert.ok(!isValidCin(bad), bad);
  });
});

describe('server error codes', () => {
  it('extracts the stable code from Postgres exceptions', () => {
    assert.equal(serverErrorCode(new Error('code_locked')), 'code_locked');
    assert.equal(serverErrorCode({ message: 'invalid_transition confirmed -> completed' }), 'invalid_transition');
    assert.equal(serverErrorCode(new Error('  too_many_active ')), 'too_many_active');
    assert.equal(serverErrorCode('nope'), '');
    assert.equal(serverErrorCode(null), '');
  });
});

describe('formatting', () => {
  it('uses the Moroccan separators', () => {
    // Narrow no-break space (U+202F): the French thousands separator, never wraps.
    assert.equal(formatInt(12500, 'fr'), '12 500');
    assert.equal(formatInt(12500, 'en'), '12,500');
    assert.equal(formatDecimal(4.86, 'fr'), '4,9');
    assert.equal(formatDecimal(4.86, 'en'), '4.9');
  });
  it('24 h clock and short days in every language', () => {
    const d = new Date(2026, 11, 9, 7, 5);
    assert.equal(formatClock(d), '07:05');
    assert.equal(formatDay(d, 'fr'), 'mer. 9 déc.');
    assert.equal(formatDay(d, 'en'), 'Wed 9 Dec');
    assert.equal(formatDay(d, 'ar'), 'الأربعاء 9 دجنبر');
  });
  it('duration ranges', () => {
    assert.equal(formatDurationRange(t, 30, 60), '30 min – 1 h');
    assert.equal(formatDurationRange(t, 120, 180), '2 – 3 h');
    assert.equal(formatDurationRange(t, 45, 90), '45 min – 1 h 30');
  });
  it('initials and same-day', () => {
    assert.equal(initials('karim', 'benali'), 'KB');
    assert.ok(isSameDay(new Date(2026, 0, 1, 0, 1), new Date(2026, 0, 1, 23, 59)));
    assert.ok(!isSameDay(new Date(2026, 0, 1), new Date(2026, 0, 2)));
  });
});

describe('geo', () => {
  const agdal = { latitude: 33.99529, longitude: -6.848845 };
  const casa = { latitude: 33.5731, longitude: -7.5898 };
  it('Rabat Agdal → Casablanca is about 85 km', () => {
    const km = distanceKm(agdal, casa);
    assert.ok(km > 80 && km < 90, String(km));
    assert.equal(distanceKm(agdal, agdal), 0);
  });
  it('walks along a path', () => {
    const path = [agdal, { latitude: 34, longitude: -6.848845 }, { latitude: 34, longitude: -6.84 }];
    const cum = cumulativeLengths(path);
    assert.equal(cum[0], 0);
    assert.deepEqual(pointAlong(path, cum, 0).point, agdal);
    assert.deepEqual(pointAlong(path, cum, 1).point, path[2]);
    const mid = pointAlong(path, cum, 0.5).point;
    assert.ok(mid.latitude >= agdal.latitude && mid.latitude <= 34);
  });
});

describe('search filters', () => {
  const list: NearbyPro[] = pros.slice(0, 12).map((p, i) => ({ ...p, distanceKm: 12 - i }));
  it('sorts by distance by default, then by rating or price on demand', () => {
    const byDistance = applyFilters(list, {});
    assert.ok(byDistance.every((p, i, a) => i === 0 || a[i - 1]!.distanceKm <= p.distanceKm));
    const byRating = applyFilters(list, { sort: 'rating' });
    assert.ok(byRating.every((p, i, a) => i === 0 || a[i - 1]!.rating >= p.rating));
    const byPrice = applyFilters(list, { sort: 'price' });
    assert.ok(byPrice.every((p, i, a) => i === 0 || a[i - 1]!.priceFrom <= p.priceFrom));
  });
  it('filters availability, verification and rating', () => {
    assert.ok(applyFilters(list, { availableNow: true }).every((p) => p.isAvailable));
    assert.ok(applyFilters(list, { verifiedOnly: true }).every((p) => p.verified));
    assert.ok(applyFilters(list, { minRating: 4.5 }).every((p) => p.rating >= 4.5));
  });
  it('finds a trade in any language, ignoring accents', () => {
    const plumber = list.find((p) => p.categorySlug === 'plombier');
    if (!plumber) throw new Error('mock data has a plumber');
    assert.ok(matchesQuery(plumber, 'plombier'));
    assert.ok(matchesQuery(plumber, 'PLOMBIER'));
    assert.ok(matchesQuery(plumber, 'plumber'));
    assert.ok(matchesQuery(plumber, plumber.firstName.toLowerCase()));
    assert.ok(!matchesQuery(plumber, 'zzzz'));
  });
});
