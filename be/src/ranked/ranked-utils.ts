export type RankTier =
  | 'TAP_SU'
  | 'CHUYEN_NGHIEP'
  | 'THE_GIOI'
  | 'HUYEN_THOAI'
  | 'CAO_THU';

export const RANK_THRESHOLDS: Array<{ tier: RankTier; min: number; max: number }> = [
  { tier: 'TAP_SU', min: 0, max: 99 },
  { tier: 'CHUYEN_NGHIEP', min: 100, max: 299 },
  { tier: 'THE_GIOI', min: 300, max: 599 },
  { tier: 'HUYEN_THOAI', min: 600, max: 999 },
  { tier: 'CAO_THU', min: 1000, max: Number.POSITIVE_INFINITY },
];

export function calcSubRank(exp: number, tierMin: number, tierMax: number): 'III' | 'II' | 'I' {
  if (exp < tierMin) return 'III';
  const denom = tierMax === Number.POSITIVE_INFINITY ? 1000 : tierMax - tierMin;
  const p = denom <= 0 ? 0 : (exp - tierMin) / denom;
  if (p < 0.34) return 'III';
  if (p < 0.67) return 'II';
  return 'I';
}

export function tierFromExp(exp: number): { tier: RankTier; sub: 'III' | 'II' | 'I'; tierMin: number; tierMax: number } {
  const t = RANK_THRESHOLDS.find((x) => exp >= x.min && exp <= x.max) || RANK_THRESHOLDS[RANK_THRESHOLDS.length - 1];
  const sub = calcSubRank(exp, t.min, t.max);
  return { tier: t.tier, sub, tierMin: t.min, tierMax: t.max };
}

export function nextTierExp(exp: number): number | null {
  const idx = RANK_THRESHOLDS.findIndex((x) => exp >= x.min && exp <= x.max);
  if (idx < 0) return RANK_THRESHOLDS[0].min;
  const next = RANK_THRESHOLDS[Math.min(idx + 1, RANK_THRESHOLDS.length - 1)];
  if (!next || next.min === exp) return null;
  if (idx + 1 >= RANK_THRESHOLDS.length) return null;
  return next.min;
}

