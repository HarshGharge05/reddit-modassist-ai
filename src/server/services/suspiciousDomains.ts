import type { ModerationCategory } from '../../shared/moderation';

export type DomainRule = {
  host: string;
  score: number;
  reason: string;
  categories: ModerationCategory[];
};

export const suspiciousShorteners = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'cutt.ly',
  'rebrand.ly',
  'shorturl.at',
  'rb.gy',
];

export const inviteAbuseDomains = [
  't.me',
  'telegram.me',
  'telegram.dog',
  'discord.gg',
  'discord.com',
  'whatsapp.com',
  'wa.me',
];

export const suspiciousDomainRules: DomainRule[] = [
  {
    host: 'airdrop',
    score: 55,
    reason: 'Domain contains airdrop lure language',
    categories: ['crypto', 'scam', 'suspicious_link'],
  },
  {
    host: 'freecrypto',
    score: 65,
    reason: 'Domain resembles a free crypto scam',
    categories: ['crypto', 'scam', 'suspicious_link'],
  },
  {
    host: 'metamask',
    score: 60,
    reason: 'Domain references a wallet brand outside the official domain',
    categories: ['phishing', 'crypto', 'suspicious_link'],
  },
  {
    host: 'walletconnect',
    score: 55,
    reason: 'Domain references wallet connection flow',
    categories: ['phishing', 'crypto', 'suspicious_link'],
  },
  {
    host: 'verify-account',
    score: 60,
    reason: 'Domain uses account verification phishing language',
    categories: ['phishing', 'suspicious_link'],
  },
  {
    host: 'login-secure',
    score: 60,
    reason: 'Domain uses secure login phishing language',
    categories: ['phishing', 'suspicious_link'],
  },
  {
    host: 'adult',
    score: 45,
    reason: 'Domain suggests adult spam',
    categories: ['adult', 'spam', 'suspicious_link'],
  },
  {
    host: 'onlyfans',
    score: 35,
    reason: 'Domain or subdomain suggests adult promotion',
    categories: ['adult', 'promotion', 'suspicious_link'],
  },
];

export const riskyTlds = [
  'zip',
  'mov',
  'click',
  'top',
  'xyz',
  'live',
  'work',
  'rest',
  'quest',
];

export const knownSafeHosts = [
  'reddit.com',
  'redd.it',
  'redditmedia.com',
  'redditstatic.com',
  'imgur.com',
  'youtube.com',
  'youtu.be',
  'github.com',
];

export const isKnownSafeHost = (hostname: string) =>
  knownSafeHosts.some(
    (safeHost) => hostname === safeHost || hostname.endsWith(`.${safeHost}`)
  );
