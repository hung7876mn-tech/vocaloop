import { RankedService } from './ranked.service';

export function safeComputeSourceIdPractice(gameHistoryId: number): string {
  return `practice:${gameHistoryId}`;
}

export function safeComputeSourceIdSrs(nowIso: string, userId: number, resultsCount: number): string {
  // deterministic per request in BE (no FE changes)
  return `srs:${userId}:${nowIso}:${resultsCount}`;
}

export async function awardRankedExpAfterPractice(
  rankedService: RankedService,
  params: {
    userId: number;
    exp: number;
    gameHistoryId: number;
  },
): Promise<{ awarded: number; weekKey: string }> {
  if (!rankedService || !params.exp) return { awarded: 0, weekKey: '' };
  const sourceId = safeComputeSourceIdPractice(params.gameHistoryId);
  return rankedService.awardExp({
    userId: params.userId,
    sourceType: 'practice',
    sourceId,
    exp: params.exp,
  });
}

export async function awardRankedExpAfterSrs(
  rankedService: RankedService,
  params: {
    userId: number;
    exp: number;
    nowIso: string;
    resultsCount: number;
    sourceType: 'srs' | 'srs_early';
  },
): Promise<{ awarded: number; weekKey: string }> {
  if (!rankedService || !params.exp) return { awarded: 0, weekKey: '' };
  const sourceId = safeComputeSourceIdSrs(params.nowIso, params.userId, params.resultsCount);
  return rankedService.awardExp({
    userId: params.userId,
    sourceType: params.sourceType,
    sourceId,
    exp: params.exp,
  });
}

