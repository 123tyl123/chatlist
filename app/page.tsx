"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChatList from "@/components/ChatList";
import SearchBar from "@/components/SearchBar";
import { type ChatItemData } from "@/components/ChatItem";
import { createMessage, getMessages, type MessageDTO } from "@/lib/api";

const PAGE_LIMIT = 10;

const formatTime = (iso: string): string => {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const toChatItem = (message: MessageDTO): ChatItemData => {
  return {
    id: message.id,
    avatar:
      message.avatar ??
      `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(message.author)}`,
    author: message.author,
    time: formatTime(message.createdAt),
    lastMessage: message.content,
  };
};

function ChatListSkeleton() {
  return (
    <ul>
      {Array.from({ length: 6 }).map((_, index) => (
        <li key={index} className="border-b py-3">
          <div className="flex items-center gap-3 px-4">
            <div className="h-10 w-10 animate-pulse rounded-full bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 animate-pulse rounded bg-gray-200" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [debouncedKeyword, setDebouncedKeyword] = useState<string>("");

  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [authorInput, setAuthorInput] = useState<string>("");
  const [contentInput, setContentInput] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(searchKeyword.trim());
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchKeyword]);

  const loadPage = useCallback(
    async (targetPage: number, mode: "replace" | "append", keyword: string) => {
      if (isFetchingRef.current) {
        return;
      }

      if (mode === "append" && !hasMore) {
        return;
      }

      isFetchingRef.current = true;
      setError(null);

      if (mode === "replace") {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const result = await getMessages(targetPage, PAGE_LIMIT, keyword);

        setMessages((prev) => {
          if (mode === "replace") {
            return result.data;
          }

          const merged = [...prev, ...result.data];
          const uniqueMap = new Map<number, MessageDTO>();

          for (const item of merged) {
            uniqueMap.set(item.id, item);
          }

          return Array.from(uniqueMap.values());
        });

        setPage(result.meta.page);
        setHasMore(result.meta.page < result.meta.totalPages);
      } catch (err) {
        const message = err instanceof Error ? err.message : "加载消息失败";
        setError(message);
      } finally {
        isFetchingRef.current = false;

        if (mode === "replace") {
          setLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    },
    [hasMore],
  );

  useEffect(() => {
    void loadPage(1, "replace", debouncedKeyword);
  }, [debouncedKeyword, loadPage]);

  const tryLoadMore = useCallback(() => {
    if (isFetchingRef.current || !hasMore) {
      return;
    }

    void loadPage(page + 1, "append", debouncedKeyword);
  }, [debouncedKeyword, hasMore, loadPage, page]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = listContainerRef.current;

    if (!sentinel || !root) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;

        if (!entry?.isIntersecting) {
          return;
        }

        tryLoadMore();
      },
      {
        root,
        rootMargin: "200px 0px",
        threshold: 0,
      },
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [tryLoadMore]);

  useEffect(() => {
    const root = listContainerRef.current;

    if (!root || isFetchingRef.current || !hasMore || loading) {
      return;
    }

    const canScroll = root.scrollHeight > root.clientHeight + 8;
    if (!canScroll) {
      tryLoadMore();
    }
  }, [hasMore, loading, messages.length, tryLoadMore]);

  const handleListScroll = useCallback(() => {
    const root = listContainerRef.current;

    if (!root || isFetchingRef.current || !hasMore) {
      return;
    }

    const distanceToBottom = root.scrollHeight - root.scrollTop - root.clientHeight;
    if (distanceToBottom <= 120) {
      tryLoadMore();
    }
  }, [hasMore, tryLoadMore]);

  const handleOpenCreateModal = () => {
    setSubmitError(null);
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    if (submitting) {
      return;
    }

    setIsCreateModalOpen(false);
    setSubmitError(null);
    setAuthorInput("");
    setContentInput("");
  };

  const handleSubmitCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const author = authorInput.trim() || "匿名用户";
    const content = contentInput.trim();

    if (!content) {
      setSubmitError("请输入留言内容");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createMessage({ author, content });

      setMessages((prev) => {
        const deduped = prev.filter((item) => item.id !== created.id);
        return [created, ...deduped];
      });

      setIsCreateModalOpen(false);
      setAuthorInput("");
      setContentInput("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "发布失败";
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const items = useMemo(() => messages.map(toChatItem), [messages]);

  return (
    <main className="min-h-screen bg-gray-100">
      <section className="mx-auto flex h-screen min-h-screen max-w-md flex-col overflow-hidden bg-gray-100">
        <header className="relative flex h-14 items-center justify-between bg-white px-4">
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center text-gray-900"
            aria-label="收藏"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
              <path d="M12 21s-6.5-4.35-9-8.27C1 9.5 2.9 6 6.75 6A5.3 5.3 0 0 1 12 9.17 5.3 5.3 0 0 1 17.25 6C21.1 6 23 9.5 21 12.73 18.5 16.65 12 21 12 21Z" />
            </svg>
          </button>

          <h1 className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-[20px] font-semibold text-gray-900">
            聊天
          </h1>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex h-8 w-8 items-center justify-center text-gray-900"
            aria-label="新增留言"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          </button>
        </header>

        <div className="sticky top-14 z-10 bg-white">
          <SearchBar value={searchKeyword} onChange={setSearchKeyword} />
        </div>

        <div ref={listContainerRef} onScroll={handleListScroll} className="hide-scrollbar flex-1 overflow-y-auto">
          {loading && <ChatListSkeleton />}

          {!loading && error && (
            <div className="px-4 py-6 text-center">
              <p className="text-sm text-red-500">{error}</p>
              <button
                type="button"
                onClick={() => void loadPage(1, "replace", debouncedKeyword)}
                className="mt-3 rounded-md bg-gray-900 px-3 py-1.5 text-xs text-white"
              >
                重试
              </button>
            </div>
          )}

          {!loading && !error && (
            <>
              <ChatList items={items} />

              <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />

              {loadingMore && <p className="px-4 py-3 text-center text-sm text-gray-500">正在加载更多...</p>}

              {!hasMore && messages.length > 0 && (
                <p className="px-4 py-3 text-center text-xs text-gray-400">没有更多消息了</p>
              )}
            </>
          )}
        </div>
      </section>

      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-4 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900">新增留言</h2>

            <form className="mt-4 space-y-3" onSubmit={handleSubmitCreate}>
              <div>
                <label htmlFor="author" className="mb-1 block text-sm text-gray-700">
                  author
                </label>
                <input
                  id="author"
                  value={authorInput}
                  onChange={(e) => setAuthorInput(e.target.value)}
                  placeholder="请输入昵称（可选）"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-gray-500"
                />
              </div>

              <div>
                <label htmlFor="content" className="mb-1 block text-sm text-gray-700">
                  content
                </label>
                <textarea
                  id="content"
                  value={contentInput}
                  onChange={(e) => setContentInput(e.target.value)}
                  placeholder="请输入留言内容"
                  rows={4}
                  className="w-full resize-none rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-gray-500"
                  required
                />
              </div>

              {submitError && <p className="text-sm text-red-500">{submitError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCloseCreateModal}
                  className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700"
                  disabled={submitting}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-gray-900 px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={submitting}
                >
                  {submitting ? "发布中..." : "发布"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
