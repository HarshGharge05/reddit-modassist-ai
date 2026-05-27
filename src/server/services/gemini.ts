import { GoogleGenerativeAI } from '@google/generative-ai';
import type {
  AiModerationAction,
  ModerationCategory,
  ModerationResult,
  ModerationSeverity,
} from '../../shared/moderation';
import type { HeuristicResult, PostSignals } from './heuristicAnalyzer';
import type { ImageSignal } from './imageAnalyzer';
import type { LinkAnalysisResult } from './linkAnalyzer';
import { getSeverityFromRiskScore } from './scoringEngine';

export type GeminiModerationInput = {
  signals: PostSignals;
  linkAnalysis: LinkAnalysisResult;
  imageSignals: ImageSignal;
  heuristics: HeuristicResult;
};

const validCategories: ModerationCategory[] = [
  'spam',
  'scam',
  'crypto',
  'phishing',
  'adult',
  'toxicity',
  'suspicious_link',
  'suspicious_image',
  'promotion',
  'repeated_content',
  'impersonation',
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const normalizeConfidence = (value: unknown) => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 70;
  }

  return value <= 1 ? Math.round(value * 100) : Math.round(value);
};

const normalizeAction = (value: unknown): AiModerationAction => {
  if (value === 'APPROVE' || value === 'REMOVE' || value === 'FLAG') {
    return value;
  }

  return 'FLAG';
};

const normalizeSeverity = (
  value: unknown,
  riskScore: number
): ModerationSeverity => {
  if (
    value === 'low' ||
    value === 'medium' ||
    value === 'high' ||
    value === 'critical'
  ) {
    return value;
  }

  return getSeverityFromRiskScore(riskScore);
};

const normalizeCategories = (value: unknown): ModerationCategory[] => {
  if (!isStringArray(value)) {
    return [];
  }

  return value.filter((category): category is ModerationCategory =>
    validCategories.some((validCategory) => validCategory === category)
  );
};

const parseGeminiResponse = (response: string): ModerationResult => {
  const cleaned = response
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .trim();
  const parsed: unknown = JSON.parse(cleaned);

  if (!isRecord(parsed)) {
    throw new Error('Gemini moderation response was not an object');
  }

  const riskScore =
    typeof parsed.riskScore === 'number' ? Math.round(parsed.riskScore) : 50;

  return {
    aiAction: normalizeAction(parsed.aiAction),
    confidence: normalizeConfidence(parsed.confidence),
    severity: normalizeSeverity(parsed.severity, riskScore),
    reason:
      typeof parsed.reason === 'string'
        ? parsed.reason
        : 'AI returned an incomplete moderation reason',
    detectedSignals: isStringArray(parsed.detectedSignals)
      ? parsed.detectedSignals
      : [],
    categories: normalizeCategories(parsed.categories),
    riskScore,
  };
};

const buildPrompt = ({
  signals,
  linkAnalysis,
  imageSignals,
  heuristics,
}: GeminiModerationInput) => `
You are ModAssist AI, a Reddit moderation assistant.

Analyze the post using text, links, URLs/domains, media metadata, NSFW flags,
author context, subreddit context, and heuristic findings. Carefully evaluate whether the content is safe, suspicious, abusive, promotional, scam-related, or benign.

Do not flag normal programming discussions, educational posts, harmless conversations, or ordinary subreddit activity.

Only mark content as REMOVE when there is strong evidence of spam, scams, phishing, abuse, malicious promotions, or harmful activity.

If the content appears normal and safe, return APPROVE.
If the content is suspicious but uncertain, return FLAG.

Post context JSON:
${JSON.stringify(
  {
    title: signals.title,
    body: signals.selftext,
    url: signals.url,
    extractedDomain: signals.domain,
    mediaPresence: {
      hasMedia: signals.hasMedia,
      hasImage: signals.hasImage,
      hasVideo: signals.hasVideo,
      imageUrls: signals.imageUrls,
      mediaUrls: signals.mediaUrls,
    },
    nsfw: signals.nsfw,
    flair: signals.flair,
    repeatedPhrases: signals.repeatedPhrases,
    suspiciousKeywords: signals.suspiciousKeywords,
    links: linkAnalysis.links,
    domainRisk: linkAnalysis.domainRisk,
    imageSignals,
    heuristicFindings: heuristics.findings,
    heuristicScore: heuristics.score,
    authorMetadata: signals.author,
    subredditContext: signals.subreddit,
  },
  null,
  2
)}

Return ONLY valid JSON with this exact shape:
{
  "aiAction": "APPROVE" | "REMOVE" | "FLAG",
  "confidence": number,
  "severity": "low" | "medium" | "high" | "critical",
  "reason": "short moderator-facing explanation",
  "detectedSignals": ["short signal labels"],
  "categories": ["spam" | "scam" | "crypto" | "phishing" | "adult" | "toxicity" | "suspicious_link" | "suspicious_image" | "promotion" | "repeated_content" | "impersonation"],
  "riskScore": number
}
`;

export const analyzeWithGemini = async (
  input: GeminiModerationInput
): Promise<ModerationResult> => {
  const apiKey = process.env.GEMINI_API_KEY;
  const fallbackAction =
    input.heuristics.score >= 85
      ? 'REMOVE'
      : input.heuristics.score >= 60
        ? 'FLAG'
        : 'APPROVE';

  if (!apiKey) {
    return {
      aiAction: fallbackAction,
      confidence:
        fallbackAction === 'APPROVE'
          ? 90
          : Math.max(70, input.heuristics.score),
      severity: getSeverityFromRiskScore(input.heuristics.score),
      reason: 'Gemini key missing; heuristic moderation result used',
      detectedSignals: input.heuristics.detectedSignals,
      categories: input.heuristics.categories,
      riskScore: input.heuristics.score,
    };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-3.5-flash',
  });

  const result = await model.generateContent(buildPrompt(input));
  return parseGeminiResponse(result.response.text());
};

