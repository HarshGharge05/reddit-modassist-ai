import type {
  DomainRisk,
  LinkRisk,
  ModerationCategory,
} from '../../shared/moderation';
import type { ImageSignal } from './imageAnalyzer';
import {
  detectSuspiciousUsername,
  detectTextPatterns,
  findRepeatedPhrases,
  getExcessiveEmojiSignal,
} from './spamPatterns';

export type AuthorSignals = {
  id: string;
  name: string;
  karma: number;
  spam: boolean;
  banned: boolean;
  suspended: boolean;
};

export type SubredditSignals = {
  id: string;
  name: string;
  nsfw: boolean;
  spam: boolean;
  quarantined: boolean;
  subscribersCount: number;
  title: string;
};

export type PostSignals = {
  postId: string;
  title: string;
  selftext: string;
  url: string;
  domain: string;
  imageUrls: string[];
  mediaUrls: string[];
  author: AuthorSignals;
  subreddit: SubredditSignals;
  nsfw: boolean;
  flair: string;
  repeatedPhrases: string[];
  suspiciousKeywords: string[];
  hasMedia: boolean;
  hasImage: boolean;
  hasVideo: boolean;
};

export type HeuristicFinding = {
  label: string;
  score: number;
  categories: ModerationCategory[];
};

export type HeuristicResult = {
  score: number;
  findings: HeuristicFinding[];
  detectedSignals: string[];
  categories: ModerationCategory[];
};

const unique = (values: string[]) => Array.from(new Set(values));

const uniqueCategories = (values: ModerationCategory[]) =>
  Array.from(new Set(values));

const addFinding = (
  findings: HeuristicFinding[],
  label: string,
  score: number,
  categories: ModerationCategory[]
) => {
  findings.push({ label, score, categories });
};

export const analyzeHeuristics = (
  signals: PostSignals,
  links: LinkRisk[],
  domainRisk: DomainRisk,
  imageSignals: ImageSignal
): HeuristicResult => {
  const content = `${signals.title} ${signals.selftext} ${signals.url} ${signals.flair}`;
  const findings: HeuristicFinding[] = [];

  for (const match of detectTextPatterns(content)) {
    addFinding(findings, match.label, match.score, [match.category]);
  }

  const emojiSignal = getExcessiveEmojiSignal(content);
  if (emojiSignal) {
    addFinding(findings, emojiSignal.label, emojiSignal.score, [
      emojiSignal.category,
    ]);
  }

  for (const match of detectSuspiciousUsername(signals.author.name)) {
    addFinding(findings, match.label, match.score, [match.category]);
  }

  if (signals.author.spam || signals.author.banned || signals.author.suspended) {
    addFinding(findings, 'Author account has Reddit risk flags', 35, ['spam']);
  }

  if (signals.author.karma > -1 && signals.author.karma < 25) {
    addFinding(findings, 'Low karma author', 10, ['spam']);
  }

  if (signals.nsfw && !signals.subreddit.nsfw) {
    addFinding(findings, 'NSFW post in non-NSFW subreddit', 30, [
      'adult',
      'spam',
    ]);
  }

  if (signals.repeatedPhrases.length > 0) {
    addFinding(findings, 'Repeated phrase spam pattern', 25, [
      'repeated_content',
      'spam',
    ]);
  }

  if (domainRisk.highestRisk > 0) {
    addFinding(findings, 'Suspicious domain risk', domainRisk.highestRisk, [
      'suspicious_link',
    ]);
  }

  const highRiskLinks = links.filter((link) => link.riskScore >= 35);
  if (highRiskLinks.length > 0) {
    addFinding(findings, 'High-risk link detected', 20, [
      'suspicious_link',
      'scam',
    ]);
  }

  if (imageSignals.riskScore > 0) {
    addFinding(findings, 'Suspicious image or media signal', imageSignals.riskScore, [
      'suspicious_image',
    ]);
  }

  const score = Math.min(
    100,
    findings.reduce((total, finding) => total + finding.score, 0)
  );

  return {
    score,
    findings,
    detectedSignals: unique([
      ...findings.map((finding) => finding.label),
      ...links.flatMap((link) => link.reasons),
      ...imageSignals.detectedSignals,
      ...signals.suspiciousKeywords,
      ...signals.repeatedPhrases.map((phrase) => `Repeated: ${phrase}`),
    ]),
    categories: uniqueCategories([
      ...findings.flatMap((finding) => finding.categories),
      ...links.flatMap((link) => link.categories),
      ...imageSignals.categories,
    ]),
  };
};

export const extractRepeatedPhrases = (title: string, selftext: string) =>
  findRepeatedPhrases(`${title} ${selftext}`);
