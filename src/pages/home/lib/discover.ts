import { InfiniteQueryObserver, type QueryClient } from '@tanstack/react-query';

import { defaultRecommendTagOf, pluginQueryKey } from '@/core/plugin';
import { mediaKey } from '@/utils/media';

import type { Plugin } from '@/core/plugin';
import type { MediaRef, MusicItem, PlaylistItemBase } from '@/types';

type DiscoverEntry = {
    kind: 'playlist' | 'chart';
    item: PlaylistItemBase;
    plugin: Plugin;
};

const PLAYLIST_COUNT = 4;
const CHART_COUNT = 3;

function unique(items: readonly PlaylistItemBase[], limit: number) {
    const seen = new Set<string>();
    const result: PlaylistItemBase[] = [];
    for (const item of items) {
        const key = mediaKey(item);
        if (!seen.has(key)) {
            seen.add(key);
            result.push(item);
            if (result.length === limit) {
                break;
            }
        }
    }
    return result;
}

// 各源按用户排序轮流取一项，某源无结果时由其它源补位。
function preview(
    kind: DiscoverEntry['kind'],
    plugins: Plugin[],
    lists: (PlaylistItemBase[] | undefined)[],
) {
    const limit = kind === 'playlist' ? PLAYLIST_COUNT : CHART_COUNT;
    const entries: DiscoverEntry[] = [];
    const rows = lists.map(items => unique(items ?? [], limit));
    for (let i = 0; i < limit; i++) {
        for (const [index, row] of rows.entries()) {
            const item = row[i];
            const plugin = plugins[index];
            if (item && plugin) {
                entries.push({ kind, item, plugin });
                if (entries.length === limit) {
                    return entries;
                }
            }
        }
    }
    return entries;
}

// 与全部列表、详情页共用无限查询的缓存。只续拉尚缺的页，取消时不打断别的页面共享的在途请求。
async function loadPages<P extends { isEnd?: boolean }, T extends MediaRef>(
    client: QueryClient,
    signal: AbortSignal,
    queryKey: unknown[],
    fetchPage: (page: number) => Promise<P | null>,
    itemsOf: (page: P) => T[] | undefined,
    limit: number,
) {
    const observer = new InfiniteQueryObserver(client, {
        queryKey,
        initialPageParam: 1,
        queryFn: async ({ pageParam }) => {
            const page = await fetchPage(pageParam);
            if (!page) {
                throw new Error('Missing playlist page');
            }
            return page;
        },
        getNextPageParam: (last, all) =>
            last?.isEnd === false ? all.length + 1 : undefined,
    });
    const items = new Map<string, T>();
    let pages = observer.getCurrentResult().data?.pages ?? [];
    let processed = 0;
    let stalled = 0;
    while (!signal.aborted) {
        for (; processed < pages.length; processed++) {
            const page = pages[processed];
            if (!page) {
                throw new Error('Missing playlist page');
            }
            const before = items.size;
            for (const item of itemsOf(page) ?? []) {
                const key = mediaKey(item);
                if (!items.has(key)) {
                    items.set(key, item);
                }
                if (items.size === limit) {
                    return Array.from(items.values());
                }
            }
            stalled = items.size === before ? stalled + 1 : 0;
        }
        // 允许合法空页；连续三页没有新内容则停止，防插件反复返回同一页。
        if (pages.length && (pages.at(-1)?.isEnd !== false || stalled >= 3)) {
            break;
        }
        const result = await observer.fetchNextPage({
            cancelRefetch: false,
            throwOnError: true,
        });
        if (!result.data || result.data.pages.length <= processed) {
            break;
        }
        pages = result.data.pages;
    }
    return Array.from(items.values());
}

async function loadRecommendations(
    client: QueryClient,
    plugin: Plugin,
    signal: AbortSignal,
) {
    const { platform, hash, methods } = plugin;
    const tags = await client.fetchQuery({
        queryKey: pluginQueryKey(platform, 'recommendTags', hash),
        queryFn: () => methods.getRecommendPlaylistTags(),
        staleTime: 0,
    });
    const tag =
        tags.pinned?.[0] ??
        tags.data?.find(group => group.data.length > 0)?.data[0] ??
        defaultRecommendTagOf(plugin);
    if (!tag || signal.aborted) {
        return [];
    }
    return loadPages(
        client,
        signal,
        pluginQueryKey(platform, 'recommendPlaylists', hash, tag.id),
        page => methods.getRecommendPlaylistsByTag(tag, page),
        page => page.data,
        PLAYLIST_COUNT,
    );
}

async function loadQueue(
    client: QueryClient,
    { plugin, item, kind }: DiscoverEntry,
    signal: AbortSignal,
): Promise<MusicItem[]> {
    const playlist = kind === 'playlist';
    return loadPages(
        client,
        signal,
        pluginQueryKey(
            plugin.platform,
            playlist ? 'playlistInfo' : 'topListDetail',
            plugin.hash,
            item.id,
        ),
        page =>
            playlist
                ? plugin.methods.getPlaylistInfo(item, page)
                : plugin.methods.getTopListDetail(item, page),
        page => page.musicList,
        10000, // 与播放器队列上限一致
    );
}

export { CHART_COUNT, PLAYLIST_COUNT, loadQueue, loadRecommendations, preview };
export type { DiscoverEntry };
