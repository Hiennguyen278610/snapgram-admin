'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { usePermission } from '@/features/auth/hooks/use-permission';
import { SupportTicketDialog } from '@/features/support/components/support-ticket-dialog';
import { fetchSupportTickets } from '@/features/support/services/support.service';
import { UserDetailDialog } from '@/features/users/components/user-detail-dialog';
import { fetchUsers } from '@/features/users/services/users.service';
import { useDebounce } from '@/hooks/useDebounce';
import type { Locale } from '@/i18n/routing';
import { supportKeys, userKeys } from '@/lib/api/query-keys';
import { formatDateTime } from '@/lib/i18n/format';
import { useUIStore } from '@/stores/ui-store';
import { searchPosts, type PostSearchResult } from '../services/post-search.service';

type Selection = { type: 'user' | 'ticket'; id: string } | { type: 'post'; post: PostSearchResult };

const RESULT_LIMIT = 5;

function SearchStatus({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="px-3 py-2 text-sm text-muted-foreground">
      {children}
    </p>
  );
}

export function GlobalSearch() {
  const t = useTranslations('search');
  const tNav = useTranslations('nav');
  const locale = useLocale() as Locale;
  const open = useUIStore((store) => store.commandOpen);
  const setOpen = useUIStore((store) => store.setCommandOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  const [input, setInput] = useState('');
  const [selection, setSelection] = useState<Selection | null>(null);
  const { hasPermission, isLoading: checkingPermissions } = usePermission();
  const canSearchUsers = hasPermission('USER:READ');
  const canSearchPosts = hasPermission('CONTENT:MODERATE');
  const canSearchTickets = hasPermission('SUPPORT:TICKET_READ');
  const canSearch = canSearchUsers || canSearchPosts || canSearchTickets;

  const term = input.trim();
  const q = useDebounce(term);
  const ready = open && term.length >= 2 && term === q;
  const filters = { q, size: RESULT_LIMIT };
  const users = useQuery({
    queryKey: userKeys.list(filters),
    queryFn: ({ signal }) => fetchUsers(filters, signal),
    enabled: ready && canSearchUsers,
    retry: false,
  });
  const posts = useQuery({
    queryKey: ['admin', 'posts', 'search', filters],
    queryFn: ({ signal }) => searchPosts(q, RESULT_LIMIT, signal),
    enabled: ready && canSearchPosts,
    retry: false,
  });
  const tickets = useQuery({
    queryKey: supportKeys.list(filters),
    queryFn: ({ signal }) => fetchSupportTickets(filters, signal),
    enabled: ready && canSearchTickets,
    retry: false,
  });

  const userMatches = canSearchUsers ? (users.data?.content ?? []) : [];
  const postMatches = canSearchPosts ? (posts.data ?? []) : [];
  const ticketMatches = canSearchTickets ? (tickets.data?.content ?? []) : [];
  const loading =
    (canSearchUsers && users.isPending) ||
    (canSearchPosts && posts.isPending) ||
    (canSearchTickets && tickets.isPending);
  const failed =
    (canSearchUsers && users.isError) ||
    (canSearchPosts && posts.isError) ||
    (canSearchTickets && tickets.isError);
  const hasMatches = userMatches.length + postMatches.length + ticketMatches.length > 0;

  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) setInput('');
  }

  function select(result: Selection) {
    setSelection(result);
    changeOpen(false);
  }

  function closeDetails(nextOpen: boolean) {
    if (nextOpen) return;
    setSelection(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return (
    <>
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogTrigger asChild>
          <Button
            ref={trigger}
            type="button"
            variant="ghost"
            aria-label={tNav('searchPlaceholder')}
            className="gap-2 rounded-full bg-muted px-2 text-muted-foreground md:w-[320px] md:justify-start md:px-3 lg:w-[390px]"
          >
            <Search data-icon="inline-start" aria-hidden />
            <span className="hidden truncate md:inline">{tNav('searchPlaceholder')}</span>
          </Button>
        </DialogTrigger>
        <DialogContent
          className="gap-0 p-0 sm:max-w-lg"
          onCloseAutoFocus={(event) => {
            if (selection) event.preventDefault();
          }}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>{tNav('searchPlaceholder')}</DialogTitle>
            <DialogDescription>{t('hint')}</DialogDescription>
          </DialogHeader>
          <Command shouldFilter={false} label={tNav('searchPlaceholder')}>
            <div className="pr-10">
              <CommandInput
                value={input}
                onValueChange={setInput}
                placeholder={tNav('searchPlaceholder')}
              />
            </div>
            <CommandList label={t('results')}>
              {!checkingPermissions && !canSearch && (
                <SearchStatus>{t('unavailable')}</SearchStatus>
              )}
              {canSearch && term.length < 2 && <SearchStatus>{t('hint')}</SearchStatus>}
              {(checkingPermissions || (canSearch && term.length >= 2 && (!ready || loading))) && (
                <SearchStatus>{t('loading')}</SearchStatus>
              )}
              {ready && failed && <SearchStatus>{t('error')}</SearchStatus>}
              {ready && canSearch && !loading && !failed && !hasMatches && (
                <SearchStatus>{t('empty')}</SearchStatus>
              )}
              {ready && userMatches.length > 0 && (
                <CommandGroup heading={t('users')}>
                  {userMatches.map((user) => (
                    <CommandItem
                      key={user.id}
                      value={`user-${user.id}`}
                      onSelect={() => select({ type: 'user', id: user.id })}
                    >
                      <span className="truncate">{user.displayName?.trim() || user.username}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        @{user.username}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {ready && postMatches.length > 0 && (
                <CommandGroup heading={t('posts')}>
                  {postMatches.map((post) => (
                    <CommandItem
                      key={post.id}
                      value={`post-${post.id}`}
                      onSelect={() => select({ type: 'post', post })}
                    >
                      <span className="truncate">
                        {post.caption?.trim() || t('postWithoutCaption')}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {post.authorUsername ? `@${post.authorUsername}` : post.id.slice(0, 8)}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {ready && ticketMatches.length > 0 && (
                <CommandGroup heading={t('tickets')}>
                  {ticketMatches.map((ticket) => (
                    <CommandItem
                      key={ticket.id}
                      value={`ticket-${ticket.id}`}
                      onSelect={() => select({ type: 'ticket', id: ticket.id })}
                    >
                      <span className="truncate">{ticket.subject}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        #{ticket.id.slice(0, 8)}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>

      {selection?.type === 'user' && (
        <UserDetailDialog userId={selection.id} open onOpenChange={closeDetails} />
      )}
      {selection?.type === 'ticket' && (
        <SupportTicketDialog ticketId={selection.id} open onOpenChange={closeDetails} />
      )}
      {selection?.type === 'post' && (
        <Dialog open onOpenChange={closeDetails}>
          <DialogContent className="max-h-[85dvh] overflow-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{t('postPreview')}</DialogTitle>
              <DialogDescription>
                {selection.post.authorDisplayName ||
                  selection.post.authorUsername ||
                  selection.post.authorId}
                {' · '}
                {formatDateTime(selection.post.createdAt, locale)}
              </DialogDescription>
            </DialogHeader>
            <p className="whitespace-pre-wrap break-words">
              {selection.post.caption?.trim() || t('postWithoutCaption')}
            </p>
            {selection.post.mediaUrl && /^https?:\/\//i.test(selection.post.mediaUrl) && (
              <Button variant="link" asChild className="w-fit px-0">
                <a href={selection.post.mediaUrl} target="_blank" rel="noreferrer">
                  {t('openMedia')}
                </a>
              </Button>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
