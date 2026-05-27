import type {
  DomainRisk,
  LinkRisk,
  ModerationCategory,
} from '../../shared/moderation';
import {
  inviteAbuseDomains,
  isKnownSafeHost,
  riskyTlds,
  suspiciousDomainRules,
  suspiciousShorteners,
} from './suspiciousDomains';

export type LinkAnalysisResult = {
  links: LinkRisk[];
  domainRisk: DomainRisk;
};

const urlPattern = /https?:\/\/[^\s<>"')]+/gi;

const unique = (values: string[]) => Array.from(new Set(values));

const getTld = (hostname: string) => {
  const parts = hostname.split('.').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] || '' : '';
};

const appendCategory = (
  categories: ModerationCategory[],
  category: ModerationCategory
) => {
  if (!categories.includes(category)) {
    categories.push(category);
  }
};

export const extractUrlsFromText = (text: string): string[] =>
  text.match(urlPattern) || [];

export const analyzeLink = (rawUrl: string): LinkRisk | null => {
  try {
    const parsed = new URL(rawUrl);
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const tld = getTld(hostname);
    const reasons: string[] = [];
    const categories: ModerationCategory[] = [];
    let riskScore = 0;

    if (isKnownSafeHost(hostname)) {
      return {
        url: rawUrl,
        hostname,
        tld,
        riskScore,
        reasons,
        categories,
      };
    }

    if (suspiciousShorteners.includes(hostname)) {
      riskScore += 35;
      reasons.push('Suspicious URL shortener');
      appendCategory(categories, 'suspicious_link');
    }

    if (inviteAbuseDomains.includes(hostname)) {
      riskScore += 40;
      reasons.push('Invite or chat app link commonly used in scams');
      appendCategory(categories, 'spam');
      appendCategory(categories, 'scam');
      appendCategory(categories, 'suspicious_link');
    }

    if (riskyTlds.includes(tld)) {
      riskScore += 20;
      reasons.push(`Risky or abuse-prone TLD: .${tld}`);
      appendCategory(categories, 'suspicious_link');
    }

    for (const rule of suspiciousDomainRules) {
      if (hostname.includes(rule.host)) {
        riskScore += rule.score;
        reasons.push(rule.reason);
        for (const category of rule.categories) {
          appendCategory(categories, category);
        }
      }
    }

    const lowerPath = parsed.pathname.toLowerCase();

    if (/(login|verify|claim|airdrop|bonus|free|wallet|withdraw)/.test(lowerPath)) {
      riskScore += 20;
      reasons.push('Suspicious path pattern');
      appendCategory(categories, 'phishing');
      appendCategory(categories, 'suspicious_link');
    }

    const suspiciousParams = ['ref', 'affiliate', 'utm_campaign', 'invite', 'code'];
    const foundParams = suspiciousParams.filter((param) =>
      parsed.searchParams.has(param)
    );

    if (foundParams.length > 0) {
      riskScore += 10;
      reasons.push(`Suspicious query params: ${foundParams.join(', ')}`);
      appendCategory(categories, 'promotion');
    }

    if (parsed.protocol !== 'https:') {
      riskScore += 15;
      reasons.push('Non-HTTPS link');
      appendCategory(categories, 'suspicious_link');
    }

    return {
      url: rawUrl,
      hostname,
      tld,
      riskScore: Math.min(100, riskScore),
      reasons,
      categories,
    };
  } catch {
    return null;
  }
};

export const analyzeLinks = (urls: string[]): LinkAnalysisResult => {
  const links = unique(urls)
    .map((url) => analyzeLink(url))
    .filter((link): link is LinkRisk => Boolean(link));

  const riskyLinks = links.filter((link) => link.riskScore > 0);
  const suspiciousDomains = unique(riskyLinks.map((link) => link.hostname));
  const reasons = unique(riskyLinks.flatMap((link) => link.reasons));
  const highestRisk = riskyLinks.reduce(
    (highest, link) => Math.max(highest, link.riskScore),
    0
  );

  return {
    links,
    domainRisk: {
      highestRisk,
      suspiciousDomains,
      reasons,
    },
  };
};
