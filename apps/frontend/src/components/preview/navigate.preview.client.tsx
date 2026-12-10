'use client';

import { FC, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { sanitizePostContent } from '@gitroom/helpers/utils/sanitize.post.content';
import SafeImage from '@gitroom/react/helpers/safe.image';
import { VideoOrImage } from '@gitroom/react/helpers/video.or.image';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { CreationMethodBadge } from '@gitroom/frontend/components/launches/creation.method.badge';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';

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

export const NavigatePreviewClient: FC<{ id: string }> = ({ id }) => {
  const fetch = useFetch();
  const router = useRouter();
  const t = useT();

  const load = useCallback(async (path: string): Promise<NavigateResponse> => {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
  }, [fetch]);

  const { data, error, isLoading } = useSWR<NavigateResponse>(
    `/posts/${id}/navigate`,
    load,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );

  const prev = data?.prev ?? null;
  const next = data?.next ?? null;

  const goTo = useCallback(
    (targetId?: string | null) => {
      if (targetId) {
        router.push(`/navigate/${targetId}`);
      }
    },
    [router]
  );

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

  if (isLoading) {
    return (
      <div className="text-newTextColor fixed start-0 top-0 w-full h-full flex justify-center items-center text-[16px]">
        {t('loading', 'Loading...')}
      </div>
    );
  }

  if (error || !data?.posts?.length) {
    return (
      <div className="text-newTextColor fixed start-0 top-0 w-full h-full flex flex-col gap-[12px] justify-center items-center text-[18px]">
        <div>{t('post_not_found', 'Post not found')}</div>
        <Link
          href="/"
          className="text-[14px] underline text-textItemBlur hover:text-newTextColor"
        >
          {t('back_to_calendar', 'Back to calendar')}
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
            <div className="text-[12px] text-textItemBlur">
              {t('publication_date', 'Publication Date:')}
            </div>
            <div className="text-[14px] font-[600] text-newTextColor">
              {fromUtc(root.publishDate).format('ddd, MMM D, YYYY h:mm A')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-[8px] flex-wrap">
          <button
            type="button"
            disabled={!prev}
            onClick={() => goTo(prev?.id)}
            title={
              prev
                ? fromUtc(prev.publishDate).format('MMM D, YYYY h:mm A')
                : undefined
            }
            className={clsx(
              'px-[12px] py-[8px] rounded-[8px] border border-newTableBorder text-[13px] font-[500] flex items-center gap-[6px] transition-colors',
              prev
                ? 'bg-newBgColor hover:bg-newBgColorInner cursor-pointer text-newTextColor'
                : 'opacity-40 cursor-not-allowed text-textItemBlur'
            )}
          >
            <span>&larr;</span>
            <span>{t('previous', 'Previous')}</span>
            {prev && (
              <span className="hidden sm:inline text-[11px] text-textItemBlur">
                ({fromUtc(prev.publishDate).format('MMM D, HH:mm')})
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={!next}
            onClick={() => goTo(next?.id)}
            title={
              next
                ? fromUtc(next.publishDate).format('MMM D, YYYY h:mm A')
                : undefined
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
                ({fromUtc(next.publishDate).format('MMM D, HH:mm')})
              </span>
            )}
            <span>{t('next', 'Next')}</span>
            <span>&rarr;</span>
          </button>

          <Link
            href={`/p/${id}?share=true`}
            target="_blank"
            className="px-[10px] py-[8px] rounded-[8px] border border-newTableBorder text-[12px] text-textItemBlur hover:text-newTextColor"
            title={t('open_public_preview', 'Open public preview')}
          >
            {t('share_preview', 'Public preview')}
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-[8px]">
        {posts.map((p: any, index: number) => {
          const media = JSON.parse(p?.image || '[]');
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
