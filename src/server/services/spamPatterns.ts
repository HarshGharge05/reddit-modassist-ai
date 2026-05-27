import type { ModerationCategory } from '../../shared/moderation';

export type TextPatternMatch = {
  label: string;
  score: number;
  category: ModerationCategory;
};

type KeywordRule = {
  pattern: RegExp;
  label: string;
  score: number;
  category: ModerationCategory;
};

const keywordRules: KeywordRule[] = [
  {
    pattern: /\b(airdrop|crypto|bitcoin|btc|ethereum|eth|nft|web3|wallet)\b/i,
    label: 'Crypto keyword',
    score: 20,
    category: 'crypto',
  },
  {
    pattern: /\b(giveaway|double your|free money|guaranteed profit|risk free)\b/i,
    label: 'Giveaway or guaranteed profit language',
    score: 25,
    category: 'scam',
  },
  {
    pattern: /\b(seed phrase|private key|wallet recovery|connect your wallet)\b/i,
    label: 'Wallet phishing language',
    score: 45,
    category: 'phishing',
  },
  {
    pattern: /\b(verify now|account locked|act now|limited time|urgent|expires today)\b/i,
    label: 'Fake urgency',
    score: 20,
    category: 'phishing',
  },
  {
    pattern: /\b(onlyfans|nsfw|18\+|nudes|adult content|escort)\b/i,
    label: 'Adult spam keyword',
    score: 25,
    category: 'adult',
  },
  {
    pattern: /\b(coupon code|affiliate|promo code|use my link|referral)\b/i,
    label: 'Affiliate or promo abuse',
    score: 15,
    category: 'promotion',
  },
  {
    pattern: /\b(kill yourself|idiot|moron|trash|hate speech)\b/i,
    label: 'Toxicity keyword',
    score: 20,
    category: 'toxicity',
  },
];

const suspiciousUsernamePatterns: KeywordRule[] = [
  {
    pattern: /(crypto|airdrop|promo|onlyfans|support|admin|verify)/i,
    label: 'Suspicious username keyword',
    score: 15,
    category: 'spam',
  },
  {
    pattern: /\d{5,}/,
    label: 'Username contains long numeric run',
    score: 10,
    category: 'spam',
  },
];

export const detectTextPatterns = (text: string): TextPatternMatch[] =>
  keywordRules
    .filter((rule) => rule.pattern.test(text))
    .map((rule) => ({
      label: rule.label,
      score: rule.score,
      category: rule.category,
    }));

export const detectSuspiciousUsername = (
  username: string
): TextPatternMatch[] =>
  suspiciousUsernamePatterns
    .filter((rule) => rule.pattern.test(username))
    .map((rule) => ({
      label: rule.label,
      score: rule.score,
      category: rule.category,
    }));

export const getExcessiveEmojiSignal = (text: string): TextPatternMatch | null => {
  const emojiMatches = text.match(/\p{Emoji_Presentation}/gu) || [];

  if (emojiMatches.length < 8) {
    return null;
  }

  return {
    label: 'Excessive emoji usage',
    score: Math.min(25, 8 + emojiMatches.length),
    category: 'spam',
  };
};

export const findRepeatedPhrases = (text: string): string[] => {
  const normalized = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return [];
  }

  const words = normalized.split(' ');
  const phraseCounts = new Map<string, number>();

  for (let index = 0; index <= words.length - 3; index += 1) {
    const phrase = words.slice(index, index + 3).join(' ');
    phraseCounts.set(phrase, (phraseCounts.get(phrase) || 0) + 1);
  }

  return Array.from(phraseCounts.entries())
    .filter((entry) => entry[1] >= 3)
    .map((entry) => entry[0])
    .slice(0, 5);
};

export const extractSuspiciousKeywords = (text: string): string[] =>
  detectTextPatterns(text).map((match) => match.label);
