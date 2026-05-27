import type { ModerationCategory } from '../../shared/moderation';

export type MediaSignalInput = {
  url: string;
  title: string;
  description: string;
  providerName: string;
  thumbnailUrl: string;
  mediaUrls: string[];
  galleryImages: string[];
  isImage: boolean;
  isGallery: boolean;
  isVideo: boolean;
  nsfw: boolean;
};

export type ImageSignal = {
  imageUrls: string[];
  mediaUrls: string[];
  hasMedia: boolean;
  hasImage: boolean;
  hasVideo: boolean;
  categories: ModerationCategory[];
  detectedSignals: string[];
  riskScore: number;
};

const imageExtensionPattern = /\.(png|jpe?g|gif|webp|avif)(\?|$)/i;
const visualSpamPattern =
  /(airdrop|giveaway|bonus|claim|wallet|profit|forex|crypto|onlyfans|nsfw|adult|verify|login|free)/i;

const unique = (values: string[]) => Array.from(new Set(values.filter(Boolean)));

const appendCategory = (
  categories: ModerationCategory[],
  category: ModerationCategory
) => {
  if (!categories.includes(category)) {
    categories.push(category);
  }
};

export const extractImageSignals = (input: MediaSignalInput): ImageSignal => {
  const probableImageUrls = [
    ...input.galleryImages,
    ...input.mediaUrls.filter((url) => imageExtensionPattern.test(url)),
    input.thumbnailUrl,
    imageExtensionPattern.test(input.url) ? input.url : '',
  ];

  const imageUrls = unique(probableImageUrls);
  const mediaUrls = unique([...input.mediaUrls, input.url]);
  const textContext = [
    input.title,
    input.description,
    input.providerName,
    imageUrls.join(' '),
    mediaUrls.join(' '),
  ].join(' ');

  const detectedSignals: string[] = [];
  const categories: ModerationCategory[] = [];
  let riskScore = 0;

  if (imageUrls.length > 0) {
    detectedSignals.push('Post contains image media');
  }

  if (input.isVideo) {
    detectedSignals.push('Post contains video media');
  }

  if (input.nsfw && (input.isImage || input.isGallery || input.isVideo)) {
    riskScore += 35;
    detectedSignals.push('NSFW media indicator');
    appendCategory(categories, 'adult');
    appendCategory(categories, 'suspicious_image');
  }

  if (visualSpamPattern.test(textContext)) {
    riskScore += 45;
    detectedSignals.push('Image or media metadata resembles visual spam');
    appendCategory(categories, 'suspicious_image');
    appendCategory(categories, 'scam');
    appendCategory(categories, 'promotion');
  }

  return {
    imageUrls,
    mediaUrls,
    hasMedia: mediaUrls.length > 0 || input.isImage || input.isGallery || input.isVideo,
    hasImage: imageUrls.length > 0 || input.isImage || input.isGallery,
    hasVideo: input.isVideo,
    categories,
    detectedSignals,
    riskScore: Math.min(100, riskScore),
  };
};

export const detectVisualSpam = (signals: ImageSignal): ImageSignal => signals;

export const analyzePostImages = (input: MediaSignalInput): ImageSignal =>
  detectVisualSpam(extractImageSignals(input));
