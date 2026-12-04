import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api/client';
import { renderWithProviders, screen } from '@/test-utils/render';
import { GlobalSearch } from './global-search';

it('sends the search to all three APIs and opens a post even if ticket search fails', async () => {
  using get = vi.spyOn(apiClient, 'get').mockImplementation(async (path) => {
    switch (path) {
      case '/api/auth/admin/users':
        return { data: { content: [] } };
      case '/api/admin/posts/search':
        return {
          data: {
            content: [
              {
                id: 'post-1',
                authorId: 'user-1',
                authorUsername: 'sam',
                caption: 'Weekend photo',
                createdAt: '2026-01-01T00:00:00Z',
              },
            ],
          },
        };
      case '/api/admin/support/tickets':
        throw new Error('Ticket search unavailable');
      default:
        throw new Error(`Unexpected API call: ${path}`);
    }
  });

  const user = userEvent.setup();
  renderWithProviders(<GlobalSearch />);
  await user.click(screen.getByRole('button', { name: 'Search users, posts or tickets' }));
  await user.type(screen.getByRole('combobox'), '  weekend  ');

  const result = await screen.findByRole('option', { name: /Weekend photo/ });
  expect(await screen.findByText(/Some search results could not be loaded/)).toBeVisible();
  expect(get).toHaveBeenCalledTimes(3);
  for (const endpoint of [
    '/api/auth/admin/users',
    '/api/admin/posts/search',
    '/api/admin/support/tickets',
  ]) {
    expect(get).toHaveBeenCalledWith(
      endpoint,
      expect.objectContaining({ params: expect.objectContaining({ q: 'weekend', size: 5 }) })
    );
  }

  await user.click(result);
  expect(await screen.findByRole('dialog', { name: 'Post preview' })).toBeVisible();
  expect(screen.getByText('Weekend photo')).toBeVisible();
  await user.keyboard('{Escape}');
});
