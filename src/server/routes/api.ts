import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  DecrementResponse,
  IncrementResponse,
  InitResponse,
} from '../../shared/api';
import type {
  ModerationAnalytics,
  ModeratorAction,
  ModerationItem,
  ModerationResult,
  ModerationSeverity,
  ModerationStatus,
} from '../../shared/moderation';

type ErrorResponse = {
  status: 'error';
  message: string;
};

type StoredModerationItem = Partial<ModerationItem> &
  Partial<{
    action: ModerationResult['aiAction'];
  }>;

const validModeratorActions: ModeratorAction[] = ['APPROVE', 'REMOVE'];

const isModeratorAction = (value: string): value is ModeratorAction =>
  validModeratorActions.some((action) => action === value);

const isRedditPostId = (value: string): value is `t3_${string}` =>
  value.startsWith('t3_');

const getRedditPostId = (value: string): `t3_${string}` | null => {
  const postId = value.startsWith('t3_') ? value : `t3_${value}`;
  return isRedditPostId(postId) ? postId : null;
};

const getDefaultSeverity = (riskScore: number): ModerationSeverity => {
  if (riskScore >= 85) return 'critical';
  if (riskScore >= 65) return 'high';
  if (riskScore >= 35) return 'medium';
  return 'low';
};

const parseModerationItem = (data: string): ModerationItem | null => {
  const parsed: StoredModerationItem = JSON.parse(data);

  if (!parsed.postId || !parsed.title || !parsed.author) {
    return null;
  }

  const aiAction = parsed.aiAction || parsed.action;

  if (
    !aiAction ||
    typeof parsed.confidence !== 'number' ||
    !parsed.reason ||
    !parsed.createdAt
  ) {
    return null;
  }

  const status: ModerationStatus = parsed.status || 'pending';
  const riskScore = parsed.riskScore || (aiAction === 'REMOVE' ? 75 : 5);

  return {
    postId: parsed.postId,
    title: parsed.title,
    body: parsed.body || '',
    author: parsed.author,
    aiAction,
    moderatorAction: parsed.moderatorAction || null,
    confidence: parsed.confidence,
    severity: parsed.severity || getDefaultSeverity(riskScore),
    riskScore,
    detectedSignals: parsed.detectedSignals || [],
    categories: parsed.categories || [],
    links: parsed.links || [],
    imageUrls: parsed.imageUrls || [],
    domainRisk: parsed.domainRisk || {
      highestRisk: 0,
      suspiciousDomains: [],
      reasons: [],
    },
    reason: parsed.reason,
    status,
    createdAt: parsed.createdAt,
    moderatedAt: parsed.moderatedAt || null,
  };
};

const getModerationItems = async () => {
  const index = (await redis.get('moderation:index')) || '[]';
  const ids: string[] = JSON.parse(index);

  const results = await Promise.all(
    ids.map(async (id) => {
      const data = await redis.get(`moderation:${id}`);

      return data ? parseModerationItem(data) : null;
    })
  );

  return results
    .filter((item): item is ModerationItem => Boolean(item))
    .sort((a, b) => b.createdAt - a.createdAt);
};

export const api = new Hono();

api.get('/init', async (c) => {
  const { postId } = context;

  if (!postId) {
    console.error('API Init Error: postId not found in devvit context');
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const [count, username] = await Promise.all([
      redis.get('count'),
      reddit.getCurrentUsername(),
    ]);

    return c.json<InitResponse>({
      type: 'init',
      postId: postId,
      count: count ? parseInt(count) : 0,
      username: username ?? 'anonymous',
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    let errorMessage = 'Unknown error during initialization';
    if (error instanceof Error) {
      errorMessage = `Initialization failed: ${error.message}`;
    }
    return c.json<ErrorResponse>(
      { status: 'error', message: errorMessage },
      400
    );
  }
});

api.post('/increment', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', 1);
  return c.json<IncrementResponse>({
    count,
    postId,
    type: 'increment',
  });
});

api.post('/decrement', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', -1);
  return c.json<DecrementResponse>({
    count,
    postId,
    type: 'decrement',
  });
});

api.get('/post-info', async (c) => {
  try {
    const post = await reddit.getPostById(context.postId!);

    return c.json({
      title: post.title,
      body: post.body,
      author: post.authorName,
      subreddit: context.subredditName,
    });
  } catch (error) {
    console.error(error);

    return c.json(
      {
        error: 'Failed to fetch post info',
      },
      500
    );
  }
});

api.get('/moderation-feed', async (c) => {
  try {
    const items = await getModerationItems();

    return c.json(items);
  } catch (error) {
    console.error(error);

    return c.json(
      {
        error: 'Failed to fetch moderation feed',
      },
      500
    );
  }
});

api.post('/moderate', async (c) => {
  try {
    const body = await c.req.json();
    const { postId, action } = body;

    if (
      typeof postId !== 'string' ||
      typeof action !== 'string' ||
      !isModeratorAction(action)
    ) {
      return c.json(
        {
          success: false,
        },
        400
      );
    }

    const moderatorAction = action;
    const redditPostId = getRedditPostId(postId);

    if (!redditPostId) {
      return c.json(
        {
          success: false,
        },
        400
      );
    }

    const post = await reddit.getPostById(redditPostId);

    if (action === 'REMOVE') {
      await post.remove();
    } else {
      await post.approve();
    }

    const data = await redis.get(`moderation:${postId}`);
    const existingItem = data ? parseModerationItem(data) : null;

    if (existingItem) {
      const updatedItem: ModerationItem = {
        ...existingItem,
        moderatorAction,
        status: moderatorAction === 'REMOVE' ? 'removed' : 'approved',
        moderatedAt: Date.now(),
      };

      await redis.set(`moderation:${postId}`, JSON.stringify(updatedItem));
    }

    return c.json({
      success: true,
    });
  } catch (error) {
    console.error(error);

    return c.json(
      {
        success: false,
      },
      500
    );
  }
});

api.get('/analytics', async (c) => {
  try {
    const items = await getModerationItems();

    const total = items.length;
    const removed = items.filter((item) => item.status === 'removed').length;
    const approved = items.filter((item) => item.status === 'approved').length;
    const pending = items.filter((item) => item.status === 'pending').length;
    const aiRemoveSuggestions = items.filter(
      (item) => item.aiAction === 'REMOVE'
    ).length;
    const aiApproveSuggestions = items.filter(
      (item) => item.aiAction === 'APPROVE'
    ).length;

    const detectionRate =
      total > 0 ? Math.round((aiRemoveSuggestions / total) * 100) : 0;

    const analytics: ModerationAnalytics = {
      total,
      pending,
      removed,
      approved,
      aiRemoveSuggestions,
      aiApproveSuggestions,
      detectionRate,
    };

    return c.json(analytics);
  } catch (error) {
    console.error(error);

    return c.json(
      {
        error: 'Failed to fetch analytics',
      },
      500
    );
  }
});
