import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { DiscoverPage } from './DiscoverPage';

const mockNavigate = jest.fn();
const mockDispatch = jest.fn();
const mockPlay = jest.fn();
const mockCancel = jest.fn();
const mockRetry = jest.fn();
const playlist = {
    kind: 'playlist',
    item: { id: '1', title: '晨光', platform: 'A' },
};
const chart = {
    kind: 'chart',
    item: { id: '2', title: '热榜', platform: 'B' },
};
const mockSources = jest.fn();

jest.mock('react-native', () => ({
    View: 'View',
    ScrollView: 'ScrollView',
    Pressable: 'Pressable',
    StyleSheet: { create: (styles: unknown) => styles },
}));
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ navigate: mockNavigate, dispatch: mockDispatch }),
    DrawerActions: { openDrawer: () => 'drawer' },
}));
jest.mock('@/design', () => ({
    useColors: () => ({}),
    editorial: {},
    opacity: {},
    space: {},
    radius: {},
    layout: { controlHeight: {} },
}));
jest.mock('@/i18n', () => ({ useT: () => (key: string) => key }));
jest.mock('@/components/ui/Icon', () => ({ Icon: 'Icon' }));
jest.mock('@/components/ui/IconButton', () => ({ IconButton: 'IconButton' }));
jest.mock('@/components/ui/Text', () => ({ Text: 'Text' }));
jest.mock('@/components/ui/MediaCover', () => ({ MediaCover: 'MediaCover' }));
jest.mock('@/components/ui/Spinner', () => ({ Spinner: 'Spinner' }));
jest.mock('@/infra/stash', () => ({
    stash: (item: { id: string }) => item.id,
}));
jest.mock('../hooks/useDiscoverSources', () => ({
    useDiscoverSources: () => mockSources(),
}));
jest.mock('../hooks/useDiscoverPlayback', () => ({
    useDiscoverPlayback: () => ({ play: mockPlay, cancel: mockCancel }),
}));

let root: ReactTestRenderer;
function render() {
    act(() => {
        root = create(<DiscoverPage onPlay={jest.fn()} />);
    });
}
function tap(label: string) {
    const node = root.root.findByProps({ accessibilityLabel: label });
    act(() => node.props.onPress());
}
beforeEach(() => {
    jest.clearAllMocks();
    mockSources.mockReturnValue({
        playlists: { entries: [playlist] },
        charts: { entries: [chart] },
    });
});
afterEach(() => act(() => root.unmount()));

it('刊头搜索和菜单先取消待播，歌单和榜单分区仍能进入全部列表', () => {
    render();
    tap('home.a11y.openDrawer');
    tap('home.searchPrompt');
    expect(mockDispatch).toHaveBeenCalledWith('drawer');
    for (const label of [
        'home.discovery.search',
        'home.discovery.playlists',
        'home.discovery.charts',
    ]) {
        const node = root.root.findByProps({ children: label });
        act(() => node.parent!.props.onPress());
    }
    expect(mockNavigate.mock.calls).toEqual([
        ['SearchPage'],
        ['SearchPage'],
        ['RecommendPlaylists'],
        ['TopList'],
    ]);
    expect(mockCancel).toHaveBeenCalledTimes(5);
    expect(mockPlay).not.toHaveBeenCalled();
});

it('播放和详情分别响应，详情不触发播放', () => {
    render();
    tap('晨光 · home.discovery.details');
    tap('热榜 · home.discovery.details');
    expect(mockNavigate.mock.calls).toEqual([
        ['PluginPlaylistDetail', { ticket: '1' }],
        ['TopListDetail', { ticket: '2' }],
    ]);
    expect(mockPlay).not.toHaveBeenCalled();
    tap('common.play 晨光 · A');
    tap('common.play 热榜 · B');
    expect(mockPlay.mock.calls).toEqual([[playlist], [chart]]);
});

it('无音源时说明保留，另一分区加载失败仍可独立重试', () => {
    mockSources.mockReturnValueOnce({
        playlists: { entries: [], hasSource: false },
        charts: { entries: [], failed: true, retry: mockRetry },
    });
    render();
    expect(
        root.root.findByProps({ children: 'home.discovery.noSource' }),
    ).toBeDefined();
    act(() =>
        root.root
            .findByProps({ children: 'common.retry' })
            .parent!.props.onPress(),
    );
    expect(mockRetry).toHaveBeenCalledTimes(1);
    expect(mockPlay).not.toHaveBeenCalled();
});
