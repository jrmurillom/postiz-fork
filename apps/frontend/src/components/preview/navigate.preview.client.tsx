'use client';

import { FC, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import useSWR, { preload } from 'swr';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { sanitizePostContent } from '@gitroom/helpers/utils/sanitize.post.content';
import SafeImage from '@gitroom/react/helpers/safe.image';
import { VideoOrImage } from '@gitroom/react/helpers/video.or.image';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { CreationMethodBadge } from '@gitroom/frontend/components/launches/creation.method.badge';
import { getTimezone } from '@gitroom/frontend/components/layout/set.timezone';

interface NeighborRef {
  id: string;
  publishDate: string;
}

interface NavigateResponse {
  posts: any[];
  prev: NeighborRef | null;
  next: NeighborRef | null;
}

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
};

const capitalize = (text: string) =>
  text ? text.charAt(0).toUpperCase() + text.slice(1) : text;

const formatLatamDate = (
  isoDate: string,
  variant: 'full' | 'short'
): string => {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  const options: Intl.DateTimeFormatOptions =
    variant === 'full'
      ? {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }
      : {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        };

  try {
    const tz = getTimezone();
    const formatted = new Intl.DateTimeFormat('es-MX', {
      ...options,
      ...(tz ? { timeZone: tz } : {}),
    }).format(parsed);
    return variant === 'full' ? capitalize(formatted) : formatted;
  } catch {
    const formatted = new Intl.DateTimeFormat('es-MX', options).format(parsed);
    return variant === 'full' ? capitalize(formatted) : formatted;
  }
};

export const NavigatePreviewClient: FC<{ id: string }> = ({ id }) => {
  const fetch = useFetch();
  const [currentId, setCurrentId] = useState(id);

  useEffect(() => {
    setCurrentId(id);
  }, [id]);

  useEffect(() => {
    const onPopState = () => {
      const match = window.location.pathname.match(/\/navigate\/([^/?#]+)/);
      if (match?.[1]) {
        setCurrentId(decodeURIComponent(match[1]));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const load = useCallback(
    async (path: string): Promise<NavigateResponse> => {
      const res = await fetch(path);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    },
    [fetch]
  );

  const { data, error, isLoading, isValidating } = useSWR<NavigateResponse>(
    `/posts/${currentId}/navigate`,
    load,
    {
      revalidateOnFocus: false,
      revalidateIfStale: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
      keepPreviousData: true,
      dedupingInterval: 60000,
    }
  );

  const prev = data?.prev ?? null;
  const next = data?.next ?? null;

  const goTo = useCallback(
    (targetId?: string | null) => {
      if (!targetId || targetId === currentId) {
        return;
      }
      window.history.pushState(null, '', `/navigate/${targetId}`);
      setCurrentId(targetId);
    },
    [currentId]
  );

  // Prefetch 1 hop ahead/behind so pressing arrows renders in 0ms from cache
  useEffect(() => {
    const prevId = prev?.id;
    const nextId = next?.id;
    if (!prevId && !nextId) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (nextId) {
        preload(`/posts/${nextId}/navigate`, load);
      }
      if (prevId) {
        preload(`/posts/${prevId}/navigate`, load);
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [load, next?.id, prev?.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) {
        return;
      }
      if (e.key === 'ArrowLeft' && prev?.id) {
        e.preventDefault();
        goTo(prev.id);
      } else if (e.key === 'ArrowRight' && next?.id) {
        e.preventDefault();
        goTo(next.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goTo, next?.id, prev?.id]);

  if (isLoading && !data) {
    return (
      <div className="text-newTextColor fixed start-0 top-0 w-full h-full flex justify-center items-center text-[16px]">
        Cargando publicación...
      </div>
    );
  }

  if (error || !data?.posts?.length) {
    return (
      <div className="text-newTextColor fixed start-0 top-0 w-full h-full flex flex-col gap-[12px] justify-center items-center text-[18px]">
        <div>Publicación no encontrada</div>
        <Link
          href="/"
          className="text-[14px] underline text-textItemBlur hover:text-newTextColor"
        >
          Volver al calendario
        </Link>
      </div>
    );
  }

  const posts = data.posts;
  const root = posts[0];

  return (
    <div className="mx-auto w-full max-w-[960px] p-[12px] flex flex-col gap-[10px] text-newTextColor">
      <div className="flex bg-newBgColorInner border border-newTableBorder rounded-[12px] min-h-[76px] px-[16px] py-[12px] items-center justify-between gap-[12px] flex-wrap sticky top-[12px] z-[30]">
        <div className="flex items-center gap-[12px]">
          <Link href="/" className="flex items-center gap-[8px] text-textColor">
            <SafeImage src="/postiz.svg" width={36} height={36} alt="Logo" />
          </Link>
          <div className="flex flex-col">
            <div className="text-[12px] text-textItemBlur flex items-center gap-[8px]">
              <span>Fecha de publicación:</span>
              {isValidating && (
                <span className="text-[11px] opacity-75">Actualizando...</span>
              )}
            </div>
            <div className="text-[14px] font-[600] text-newTextColor">
              {formatLatamDate(root.publishDate, 'full')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-[8px] flex-wrap">
          <button
            type="button"
            disabled={!prev}
            onClick={() => goTo(prev?.id)}
            title={
              prev ? formatLatamDate(prev.publishDate, 'full') : undefined
            }
            className={clsx(
              'px-[12px] py-[8px] rounded-[8px] border border-newTableBorder text-[13px] font-[500] flex items-center gap-[6px] transition-colors',
              prev
                ? 'bg-newBgColor hover:bg-newBgColorInner cursor-pointer text-newTextColor'
                : 'opacity-40 cursor-not-allowed text-textItemBlur'
            )}
          >
            <span>&larr;</span>
            <span>Anterior</span>
            {prev && (
              <span className="hidden sm:inline text-[11px] text-textItemBlur">
                ({formatLatamDate(prev.publishDate, 'short')})
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={!next}
            onClick={() => goTo(next?.id)}
            title={
              next ? formatLatamDate(next.publishDate, 'full') : undefined
            }
            className={clsx(
              'px-[12px] py-[8px] rounded-[8px] border border-newTableBorder text-[13px] font-[500] flex items-center gap-[6px] transition-colors',
              next
                ? 'bg-newBgColor hover:bg-newBgColorInner cursor-pointer text-newTextColor'
                : 'opacity-40 cursor-not-allowed text-textItemBlur'
            )}
          >
            {next && (
              <span className="hidden sm:inline text-[11px] text-textItemBlur">
                ({formatLatamDate(next.publishDate, 'short')})
              </span>
            )}
            <span>Siguiente</span>
            <span>&rarr;</span>
          </button>

          <Link
            href={`/p/${currentId}?share=true`}
            target="_blank"
            className="px-[10px] py-[8px] rounded-[8px] border border-newTableBorder text-[12px] text-textItemBlur hover:text-newTextColor"
            title="Abrir vista pública para compartir"
          >
            Vista pública
          </Link>
        </div>
      </div>

      <div
        className={clsx(
          'flex flex-col gap-[8px] transition-opacity duration-100',
          isValidating && 'opacity-75'
        )}
      >
        {posts.map((p: any, index: number) => {
          let media: any[] = [];
          try {
            media = JSON.parse(p?.image || '[]');
          } catch {
            media = [];
          }

          return (
            <div
              key={String(p.id)}
              className="bg-newBgColorInner border border-newTableBorder rounded-[12px] p-[20px]"
            >
              <div className="flex gap-[12px]">
                <div className="flex shrink-0 rounded-full relative h-[50px]">
                  <div className="w-[50px] h-[50px] z-[20]">
                    <img
                      className="w-full h-full relative z-[20] bg-newBgColor aspect-square rounded-full"
                      alt={root.integration?.name || ''}
                      src={root.integration?.picture || ''}
                    />
                  </div>
                  {root.integration && (
                    <PlatformIcon
                      identifier={root.integration.providerIdentifier}
                      size={24}
                      channel={root.integration.profile || ''}
                      className="absolute -end-[5px] -bottom-[5px] z-[20]"
                      iconClassName="w-[24px] h-[24px] bg-newBgColor aspect-square rounded-full"
                      markClassName="bg-newBgColorInner"
                    />
                  )}
                </div>

                <div className="flex-1 flex flex-col gap-[8px] min-w-0">
                  <div className="flex items-center gap-[8px] flex-wrap">
                    <h2 className="text-[14px] font-[600]">
                      {root.integration?.name}
                    </h2>
                    <span className="text-[14px] text-textItemBlur">
                      @{root.integration?.profile}
                    </span>
                    {index === 0 && (
                      <CreationMethodBadge
                        creationMethod={p.creationMethod}
                        size="md"
                      />
                    )}
                  </div>

                  <div className="flex flex-col gap-[16px]">
                    <div
                      className="text-[14px] leading-[1.5] whitespace-pre-wrap break-words"
                      dangerouslySetInnerHTML={{
                        __html: sanitizePostContent(p.content || ''),
                      }}
                    />
                    {!!media.length && (
                      <div className="flex w-full gap-[10px] flex-wrap">
                        {media.map((m: any) => (
                          <div
                            key={m.name || m.path}
                            className="flex-1 min-w-[200px] rounded-[10px] max-h-[500px] overflow-hidden"
                          >
                            <VideoOrImage
                              isContain={true}
                              src={m.path}
                              autoplay={true}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
