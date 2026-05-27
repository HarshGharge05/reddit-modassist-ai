import type {
  AiModerationAction,
  ModerationResult,
  ModerationSeverity,
} from '../../shared/moderation';

export type ScoreInput = {
  heuristicScore: number;
  aiAction: AiModerationAction;
  aiConfidence: number;
  moderatorHistoryScore: number;
};

export const clampRiskScore = (score: number) => Math.max(0, Math.min(100, score));

export const getSeverityFromRiskScore = (
  riskScore: number
): ModerationSeverity => {
  if (riskScore >= 85) {
    return 'critical';
  }

  if (riskScore >= 65) {
    return 'high';
  }

  if (riskScore >= 35) {
    return 'medium';
  }

  return 'low';
};

export const getActionFromRiskScore = (
  riskScore: number,
  aiAction: AiModerationAction
): AiModerationAction => {
  if (riskScore >= 75 || aiAction === 'REMOVE') {
    return 'REMOVE';
  }

  if (riskScore >= 35 || aiAction === 'FLAG') {
    return 'FLAG';
  }

  return 'APPROVE';
};

export const combineRiskScores = ({
  heuristicScore,
  aiAction,
  aiConfidence,
  moderatorHistoryScore,
}: ScoreInput) => {
  const aiRisk =
    aiAction === 'REMOVE'
      ? aiConfidence
      : aiAction === 'FLAG'
        ? Math.round(aiConfidence * 0.65)
        : Math.round((100 - aiConfidence) * 0.2);

  return clampRiskScore(
    Math.round(heuristicScore * 0.72 + aiRisk * 0.28 + moderatorHistoryScore)
  );
};

export const finalizeModerationResult = (
  result: ModerationResult,
  heuristicScore: number,
  moderatorHistoryScore: number
): ModerationResult => {
  const riskScore = combineRiskScores({
    heuristicScore,
    aiAction: result.aiAction,
    aiConfidence: result.confidence,
    moderatorHistoryScore,
  });

  return {
    ...result,
    aiAction: getActionFromRiskScore(riskScore, result.aiAction),
    severity: getSeverityFromRiskScore(riskScore),
    riskScore,
  };
};
