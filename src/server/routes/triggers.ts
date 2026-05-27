import { Hono } from 'hono';
import type {
  OnAppInstallRequest,
  OnPostSubmitRequest,
  TriggerResponse,
} from '@devvit/web/shared';
import { context, reddit } from '@devvit/web/server';
import { createPost } from '../core/post';
import { redis } from '@devvit/web/server';
import { runModerationPipeline } from '../services/moderationEngine';

export const triggers = new Hono();

const isRedditPostId = (value: string): value is `t3_${string}` =>
  value.startsWith('t3_');

const getRedditPostId = (value: string): `t3_${string}` | null => {
  const postId = value.startsWith('t3_') ? value : `t3_${value}`;
  return isRedditPostId(postId) ? postId : null;
};

triggers.post('/on-app-install', async (c) => {
  try {
    const post = await createPost();
    const input = await c.req.json<OnAppInstallRequest>();

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Post created in subreddit ${context.subredditName} with id ${post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to create post',
      },
      400
    );
  }
});

triggers.post('/on-post-submit', async (c) => {
  try {
    const payload = await c.req.json<OnPostSubmitRequest>();

    console.log('NEW POST DETECTED');

    const result = await runModerationPipeline(payload);

    console.log('MODERATION RESULT');
    console.log(result.item);

    if (result.shouldAutoRemove) {
      const redditPostId = getRedditPostId(result.item.postId);

      if (!redditPostId) {
        throw new Error('Post id missing for auto removal');
      }

      const post = await reddit.getPostById(redditPostId);

      await post.remove();

      console.log('POST AUTO REMOVED BY AI');
    }

    await redis.set(
      `moderation:${result.item.postId}`,
      JSON.stringify(result.item)
    );

    const existing =
      (await redis.get('moderation:index')) || '[]';

    const parsedIds: unknown = JSON.parse(existing);
    const ids = Array.isArray(parsedIds)
      ? parsedIds.filter((id): id is string => typeof id === 'string')
      : [];

    if (!ids.includes(result.item.postId)) {
      ids.push(result.item.postId);

      await redis.set(
        'moderation:index',
        JSON.stringify(ids)
      );
    }

    return c.json({
      status: 'success',
    });
  } catch (error) {
    console.error(error);

    return c.json({
      status: 'error',
    });
  }
});
