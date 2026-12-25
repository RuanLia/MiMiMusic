import { QueryClient } from '@tanstack/react-query';
import { createElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { useDiscoverPlayback } from '../hooks/useDiscoverPlayback';

import {
    loadQueue,
    loadRecommendations,
    preview,
    type DiscoverEntry,
} from './discover';

import type { Plugin } from '@/core/plugin';
import type { MusicItem } from '@/types';

const mockClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
});
const mockNavigation = {
    isFocused: () => true,
    addListener: jest.fn((_event: string, _listener: () => void) => () => {}),
};
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => mockNavigation,
}));
jest.mock('@react-navigation/drawer', () => ({
    useDrawerStatus: () => 'closed',
}));
jest.mock('@tanstack/react-query', () => ({
    ...jest.requireActual('@tanstack/react-query'),
    useQueryClient: () => mockClient,
}));
jest.mock('@/components/overlay', () => ({ showToast: jest.fn() }));
jest.mock('@/core/plugin', () => ({
    pluginQueryKey: (...parts: unknown[]) => ['plugin', ...parts],
    defaultRecommendTagOf: () => ({ id: '' }),
}));

const item = { platform: 'source', id: 'mix', title: 'mix' };
const song = (id: string) =>
    ({ platform: 'source', id, title: id } as MusicItem);
function entry(
    methods: Partial<Plugin['methods']>,
    kind: DiscoverEntry['kind'] = 'playlist',
): DiscoverEntry {
    return {
        item,
        kind,
        plugin: { platform: item.platform, hash: 'h', methods } as Plugin,
    };
}

afterEach(() => {
    mockClient.clear();
    jest.clearAllMocks();
});

it('推荐使用置顶分类，跳过空首页，按源交错显示并去重', async () => {
    const tag = { id: 'tag', title: 'tag' };
    const byTag = jest.fn(async (_tag, page) =>
        page === 1
            ? { isEnd: false, data: [] }
            : { isEnd: true, data: [item, item, { ...item, id: 'next' }] },
    );
    const { plugin } = entry({
        getRecommendPlaylistTags: async () => ({ pinned: [tag] }),
        getRecommendPlaylistsByTag: byTag,
    });
    const items = await loadRecommendations(
        mockClient,
        plugin,
        new AbortController().signal,
    );
    expect(byTag).toHaveBeenCalledWith(tag, 2);
    const other = { ...item, platform: 'other' };
    expect(
        preview(
            'playlist',
            [plugin, { ...plugin, platform: 'other' }],
            [items, [other]],
        ).map(e => e.item),
    ).toEqual([item, other, { ...item, id: 'next' }]);
});

it('复用已缓存的歌单首屏，翻页直到 isEnd 不再为 false，按 mediaKey 保留首现', async () => {
    const key = ['plugin', item.platform, 'playlistInfo', 'h', item.id];
    mockClient.setQueryData(key, {
        pages: [{ musicList: [song('1')], isEnd: false }],
        pageParams: [1],
    });
    const getPlaylistInfo = jest.fn(async () => ({
        musicList: [song('1'), song('2')],
    }));
    const result = await loadQueue(
        mockClient,
        entry({ getPlaylistInfo }),
        new AbortController().signal,
    );
    expect(getPlaylistInfo).toHaveBeenCalledTimes(1);
    expect(getPlaylistInfo).toHaveBeenCalledWith(item, 2);
    expect(result).toEqual([song('1'), song('2')]);
    expect(mockClient.getQueryData(key)).toMatchObject({ pageParams: [1, 2] });
});

it('榜单插件重复返回同一页也能停止', async () => {
    const getTopListDetail = jest.fn(async () => ({
        isEnd: false,
        musicList: [song('1')],
    }));
    const result = await loadQueue(
        mockClient,
        entry({ getTopListDetail }, 'chart'),
        new AbortController().signal,
    );
    expect(getTopListDetail).toHaveBeenCalledTimes(4);
    expect(result).toEqual([song('1')]);
});

it.each(['blur', 'unmount', 'replace'])(
    '%s 后迟到的歌单不能抢播或继续翻页',
    async action => {
        const onPlay = jest.fn();
        let playback: ReturnType<typeof useDiscoverPlayback>;
        function Probe() {
            playback = useDiscoverPlayback(onPlay);
            return null;
        }
        let root: ReactTestRenderer;
        act(() => {
            root = create(createElement(Probe));
        });
        let finish: () => void;
        const loading = new Promise<void>(resolve => {
            finish = resolve;
        });
        const getPlaylistInfo = jest.fn(async () => {
            await loading;
            return { isEnd: false, musicList: [song('old')] };
        });
        let first: Promise<void>;
        act(() => {
            first = playback.play(entry({ getPlaylistInfo }));
        });
        await act(async () => {
            if (action === 'blur') {
                mockNavigation.addListener.mock.calls.at(-1)?.[1]();
            } else if (action === 'replace') {
                await playback.play(
                    entry(
                        {
                            getTopListDetail: async () => ({
                                musicList: [song('new')],
                            }),
                        },
                        'chart',
                    ),
                );
            } else {
                root.unmount();
            }
        });
        await act(async () => {
            finish();
            await first;
        });
        expect(getPlaylistInfo).toHaveBeenCalledTimes(1);
        expect(onPlay.mock.calls).toEqual(
            action === 'replace' ? [['mix', [song('new')]]] : [],
        );
        if (action !== 'unmount') {
            act(() => root.unmount());
        }
    },
);
