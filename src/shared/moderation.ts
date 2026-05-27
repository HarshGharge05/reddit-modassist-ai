export type ModerationResult = {
  aiAction: 'APPROVE' | 'REMOVE' | 'FLAG';
  confidence: number;
  severity: ModerationSeverity;
  reason: string;
  detectedSignals: string[];
  categories: ModerationCategory[];
  riskScore: number;
};

export type AiModerationAction = ModerationResult['aiAction'];

export type ModeratorAction = 'APPROVE' | 'REMOVE';

export type ModerationStatus = 'pending' | 'approved' | 'removed';

export type ModerationSeverity = 'low' | 'medium' | 'high' | 'critical';

export type ModerationCategory =
  | 'spam'
  | 'scam'
  | 'crypto'
  | 'phishing'
  | 'adult'
  | 'toxicity'
  | 'suspicious_link'
  | 'suspicious_image'
  | 'promotion'
  | 'repeated_content'
  | 'impersonation';

export type LinkRisk = {
  url: string;
  hostname: string;
  tld: string;
  riskScore: number;
  reasons: string[];
  categories: ModerationCategory[];
};

export type DomainRisk = {
  highestRisk: number;
  suspiciousDomains: string[];
  reasons: string[];
};

export type ModerationItem = {
  postId: string;
  title: string;
  body: string;
  author: string;
  aiAction: AiModerationAction;
  moderatorAction: ModeratorAction | null;
  confidence: number;
  severity: ModerationSeverity;
  riskScore: number;
  detectedSignals: string[];
  categories: ModerationCategory[];
  links: LinkRisk[];
  imageUrls: string[];
  domainRisk: DomainRisk;
  reason: string;
  status: ModerationStatus;
  createdAt: number;
  moderatedAt: number | null;
};

export type ModerationAnalytics = {
  total: number;
  pending: number;
  approved: number;
  removed: number;
  aiRemoveSuggestions: number;
  aiApproveSuggestions: number;
  detectionRate: number;
};
