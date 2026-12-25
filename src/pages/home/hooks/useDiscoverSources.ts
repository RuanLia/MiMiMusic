import {
    useQueries,
    useQueryClient,
    type UseQueryResult,
} from '@tanstack/react-query';

import {
    defaultRecommendTagOf,
    pluginQueryKey,
    usePluginsWithMethods,
} from '@/core/plugin';

import {
    CHART_COUNT,
    PLAYLIST_COUNT,
    loadRecommendations,
    preview,
} from '../lib/discover';

import type { Plugin } from '@/core/plugin';
import type { PlaylistGroup, PlaylistItemBase } from '@/types';

const PLAYLIST_METHODS = [
    'getRecommendPlaylistsByTag',
    'getPlaylistInfo',
] as const;
const CHART_METHODS = ['getTopLists', 'getTopListDetail'] as const;
const flattenCharts = (groups: PlaylistGroup[]) =>
    groups.flatMap(group => group.data);

function section(
    kind: 'playlist' | 'chart',
    plugins: Plugin[],
    queries: UseQueryResult<PlaylistItemBase[]>[],
) {
    return {
        entries: preview(
            kind,
            plugins,
            queries.map(query => query.data),
        ),
        hasSource: plugins.length > 0,
        loading: queries.some(query => query.isFetching),
        failed: queries.some(query => query.isError),
        retry: () => {
            for (const query of queries) {
                query.refetch({ cancelRefetch: false }).catch(() => {});
            }
        },
    };
}

function useDiscoverSources() {
    const client = useQueryClient();
    // 预览按可见项数限制并发，完整音源列表仍可从「查看全部」进入。
    const playlistSources = usePluginsWithMethods(PLAYLIST_METHODS)
        .filter(
            plugin =>
                plugin.supportedMethods.has('getRecommendPlaylistTags') ||
                defaultRecommendTagOf(plugin) != null,
        )
        .slice(0, PLAYLIST_COUNT);
    const chartSources = usePluginsWithMethods(CHART_METHODS).slice(
        0,
        CHART_COUNT,
    );
    const playlists = useQueries({
        queries: playlistSources.map(plugin => ({
            queryKey: pluginQueryKey(
                plugin.platform,
                'discoverPlaylists',
                plugin.hash,
            ),
            queryFn: ({ signal }: { signal: AbortSignal }) =>
                loadRecommendations(client, plugin, signal),
            retry: false,
            staleTime: 0,
        })),
    });
    const charts = useQueries({
        queries: chartSources.map(plugin => ({
            queryKey: pluginQueryKey(plugin.platform, 'topLists', plugin.hash),
            select: flattenCharts,
            queryFn: () => plugin.methods.getTopLists(),
            staleTime: 0,
        })),
    });
    return {
        charts: section('chart', chartSources, charts),
        playlists: section('playlist', playlistSources, playlists),
    };
}

export { useDiscoverSources };
