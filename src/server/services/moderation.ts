import type { ModerationResult } from '../../shared/moderation';
import { getSeverityFromRiskScore } from './scoringEngine';

export const analyzePost = (
  title: string,
  body: string
): ModerationResult => {
  const content = `${title} ${body}`.toLowerCase();
  const risky =
    content.includes('crypto') ||
    content.includes('giveaway') ||
    content.includes('free money') ||
    content.includes('telegram');
  const riskScore = risky ? 75 : 5;

  if (risky) {
    return {
      aiAction: 'REMOVE',
      confidence: 95,
      severity: getSeverityFromRiskScore(riskScore),
      reason: 'Suspicious spam or scam promotion detected',
      detectedSignals: ['Legacy spam keyword match'],
      categories: ['spam', 'scam'],
      riskScore,
    };
  }

  return {
    aiAction: 'APPROVE',
    confidence: 90,
    severity: 'low',
    reason: 'No suspicious content detected',
    detectedSignals: [],
    categories: [],
    riskScore,
  };
};
