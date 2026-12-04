import { z } from 'zod';
import { apiClient } from '@/lib/api/client';

const postSearchResultSchema = z.object({
  id: z.string(),
  caption: z.string().nullish(),
  authorId: z.string(),
  authorUsername: z.string().nullish(),
  authorDisplayName: z.string().nullish(),
  mediaUrl: z.string().nullish(),
  createdAt: z.string(),
});
const postSearchPageSchema = z.object({ content: z.array(postSearchResultSchema) });

export type PostSearchResult = z.infer<typeof postSearchResultSchema>;

export async function searchPosts(q: string, size: number, signal: AbortSignal) {
  const { data } = await apiClient.get('/api/admin/posts/search', {
    params: { q, size },
    signal,
  });
  return postSearchPageSchema.parse(data).content;
}
