import type { OnPostSubmitRequest } from '@devvit/web/shared';
import type {
  DomainRisk,
  ModerationCategory,
  ModerationItem,
} from '../../shared/moderation';
import { analyzeWithGemini } from './gemini';
import {
  analyzeHeuristics,
  extractRepeatedPhrases,
  type AuthorSignals,
  type PostSignals,
  type SubredditSignals,
} from './heuristicAnalyzer';
import {
  analyzePostImages,
  type ImageSignal,
  type MediaSignalInput,
} from './imageAnalyzer';
import { analyzeLinks, extractUrlsFromText } from './linkAnalyzer';
import { finalizeModerationResult } from './scoringEngine';
import { extractSuspiciousKeywords } from './spamPatterns';

type ModerationPipelineResult = {
  item: ModerationItem;
  shouldAutoRemove: boolean;
};

const emptyDomainRisk: DomainRisk = {
  highestRisk: 0,
  suspiciousDomains: [],
  reasons: [],
};

const unique = (values: string[]) => Array.from(new Set(values.filter(Boolean)));

const uniqueCategories = (values: ModerationCategory[]) =>
  Array.from(new Set(values));

const extractDomain = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
};

const getAuthorSignals = (
  payload: OnPostSubmitRequest
): AuthorSignals => ({
  id: payload.author?.id || '',
  name: payload.author?.name || 'unknown',
  karma: payload.author?.karma || 0,
  spam: Boolean(payload.author?.spam),
  banned: Boolean(payload.author?.banned),
  suspended: Boolean(payload.author?.suspended),
});

const getSubredditSignals = (
  payload: OnPostSubmitRequest
): SubredditSignals => ({
  id: payload.subreddit?.id || '',
  name: payload.subreddit?.name || 'unknown',
  nsfw: Boolean(payload.subreddit?.nsfw),
  spam: Boolean(payload.subreddit?.spam),
  quarantined: Boolean(payload.subreddit?.quarantined),
  subscribersCount: payload.subreddit?.subscribersCount || 0,
  title: payload.subreddit?.title || '',
});

const getMediaInput = (payload: OnPostSubmitRequest): MediaSignalInput => {
  const post = payload.post;
  const media = post?.media;
  const oembed = media?.oembed;

  return {
    url: post?.url || '',
    title: oembed?.title || '',
    description: oembed?.description || '',
    providerName: oembed?.providerName || '',
    thumbnailUrl: oembed?.thumbnailUrl || post?.thumbnail || '',
    mediaUrls: post?.mediaUrls || [],
    galleryImages: post?.galleryImages || [],
    isImage: Boolean(post?.isImage),
    isGallery: Boolean(post?.isGallery),
    isVideo: Boolean(post?.isVideo),
    nsfw: Boolean(post?.nsfw),
  };
};

export const extractPostSignals = (
  payload: OnPostSubmitRequest,
  imageSignals: ImageSignal
): PostSignals => {
  const post = payload.post;
  const title = post?.title || '';
  const selftext = post?.selftext || '';
  const url = post?.url || '';

  return {
    postId: post?.id || '',
    title,
    selftext,
    url,
    domain: extractDomain(url),
    imageUrls: imageSignals.imageUrls,
    mediaUrls: imageSignals.mediaUrls,
    author: getAuthorSignals(payload),
    subreddit: getSubredditSignals(payload),
    nsfw: Boolean(post?.nsfw),
    flair: post?.linkFlair?.text || post?.authorFlair?.text || '',
    repeatedPhrases: extractRepeatedPhrases(title, selftext),
    suspiciousKeywords: extractSuspiciousKeywords(`${title} ${selftext} ${url}`),
    hasMedia: imageSignals.hasMedia,
    hasImage: imageSignals.hasImage,
    hasVideo: imageSignals.hasVideo,
  };
};

export const runModerationPipeline = async (
  payload: OnPostSubmitRequest
): Promise<ModerationPipelineResult> => {
  const imageSignals = analyzePostImages(getMediaInput(payload));
  const signals = extractPostSignals(payload, imageSignals);
  const extractedUrls = unique([
    signals.url,
    ...extractUrlsFromText(`${signals.title} ${signals.selftext}`),
    ...signals.mediaUrls,
    ...signals.imageUrls,
  ]);
  const linkAnalysis =
    extractedUrls.length > 0
      ? analyzeLinks(extractedUrls)
      : { links: [], domainRisk: emptyDomainRisk };
  const heuristics = analyzeHeuristics(
    signals,
    linkAnalysis.links,
    linkAnalysis.domainRisk,
    imageSignals
  );
  const aiResult = await analyzeWithGemini({
    signals,
    linkAnalysis,
    imageSignals,
    heuristics,
  });
  const finalResult = finalizeModerationResult(aiResult, heuristics.score, 0);
  const detectedSignals = unique([
    ...heuristics.detectedSignals,
    ...aiResult.detectedSignals,
  ]);
  const categories = uniqueCategories([
    ...heuristics.categories,
    ...aiResult.categories,
  ]);

  return {
    item: {
      postId: signals.postId,
      title: signals.title,
      body: signals.selftext,
      author: signals.author.name,
      aiAction: finalResult.aiAction,
      moderatorAction: null,
      confidence: finalResult.confidence,
      severity: finalResult.severity,
      riskScore: finalResult.riskScore,
      detectedSignals,
      categories,
      links: linkAnalysis.links,
      imageUrls: signals.imageUrls,
      domainRisk: linkAnalysis.domainRisk,
      reason: finalResult.reason,
      status: 'pending',
      createdAt: Date.now(),
      moderatedAt: null,
    },
    shouldAutoRemove:
      finalResult.aiAction === 'REMOVE' &&
      finalResult.confidence >= 92 &&
      finalResult.riskScore >= 85,
  };
};
