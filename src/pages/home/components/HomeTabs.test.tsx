import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { HomeTabs } from './HomeTabs';

const mockBack = jest.fn();
const mockPlayAll = jest.fn().mockResolvedValue(undefined);
const mockPlayItem = jest.fn().mockResolvedValue(undefined);
const mockQueue = [{ platform: 'test', id: 'a' }];
const mockBlocked = jest.fn(() => false);

jest.mock('react-native', () => ({
    BackHandler: {
        addEventListener: (_: string, listener: () => void) => {
            mockBack.mockImplementation(listener);
            return { remove: () => mockBack.mockReset() };
        },
    },
    View: 'View',
    StyleSheet: { create: (s: unknown) => s },
}));
jest.mock('@react-navigation/drawer', () => ({
    useDrawerStatus: () => 'closed',
}));
jest.mock('@react-navigation/native', () => ({
    useFocusEffect: jest.requireActual('react').useEffect,
}));
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
}));
jest.mock('@/design', () => ({ EditorialScope: 'EditorialScope' }));
jest.mock('@/components/layout/Screen', () => ({ Screen: 'Screen' }));
jest.mock('@/components/overlay', () => ({
    useHasBlockingOverlay: () => mockBlocked(),
}));
jest.mock('@/core/player', () => ({
    useQueue: () => mockQueue,
    player: {
        playAll: (...args: unknown[]) => mockPlayAll(...args),
        replaceQueueAndPlay: (...args: unknown[]) => mockPlayItem(...args),
    },
}));
jest.mock('./MinePage', () => ({ MinePage: 'MinePage' }));
jest.mock('./DiscoverPage', () => ({ DiscoverPage: 'DiscoverPage' }));
jest.mock('./PlayerHome', () => ({ PlayerHome: 'PlayerHome' }));
jest.mock('./FeedNavigation', () => ({ FeedFooter: 'FeedFooter' }));

let root: ReactTestRenderer;
const props = (name: string) => root.root.findByType(name as never).props;
const switchTab = (tab: string) =>
    act(() => {
        props('FeedFooter').onChange(tab);
    });
beforeEach(() => {
    jest.clearAllMocks();
    act(() => {
        root = create(<HomeTabs />);
    });
});
afterEach(() => {
    act(() => root.unmount());
});

it('默认进入音乐但不抢播，点发现卡片后只播放一次并切回音乐', () => {
    expect(props('FeedFooter').active).toBe('music');
    expect(props('PlayerHome').queueName).toBeUndefined();
    expect(mockPlayAll).not.toHaveBeenCalled();
    switchTab('discover');
    expect(props('EditorialScope').enabled).not.toBe(false);
    act(() => props('DiscoverPage').onPlay('榜单', mockQueue));
    expect(mockPlayAll).toHaveBeenCalledTimes(1);
    expect(props('PlayerHome').queueName).toBe('榜单');
});

it('我的：空列表不换队列，选歌从点中的歌曲开始', () => {
    switchTab('mine');
    act(() => props('MinePage').onPlay('空', []));
    expect(mockPlayAll).not.toHaveBeenCalled();
    act(() => props('MinePage').onPlay('本地', mockQueue, mockQueue[0]));
    expect(mockPlayItem).toHaveBeenCalledWith(mockQueue[0], mockQueue);
    expect(props('PlayerHome').queueName).toBe('本地');
});

it('弹窗存在时不注册主页返回处理，正常返回音乐页', () => {
    mockBlocked.mockReturnValueOnce(true);
    switchTab('mine');
    expect(mockBack.getMockImplementation()).toBeUndefined();
    switchTab('discover');
    act(() => {
        mockBack();
    });
    expect(props('FeedFooter').active).toBe('music');
});
