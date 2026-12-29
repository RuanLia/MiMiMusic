import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { Button } from '@/components/ui/Button';
import { ContentUnavailable } from '@/components/ui/ContentUnavailable';
import { IconButton } from '@/components/ui/IconButton';
import { ListItem } from '@/components/ui/ListItem';
import { Tabs } from '@/components/ui/Tabs';
import { Text } from '@/components/ui/Text';
import { MusicRow } from '@/widgets/MusicRow';

import { MinePage } from './MinePage';

import type { ComponentType, ReactElement } from 'react';

const mockNavigate = jest.fn();
const mockDispatch = jest.fn();
const mockLoad = jest.fn();
const mockImport = jest.fn();
const mockPlay = jest.fn();
const mockTracks = [1, 2, 3].map(id => ({ platform: 'test', id: String(id) }));
const mockLocal = jest.fn(() => mockTracks.slice(1));

jest.mock('react-native', () => ({
    Platform: { OS: 'android' },
    StyleSheet: { create: (styles: unknown) => styles },
    View: 'View',
}));
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({ navigate: mockNavigate, dispatch: mockDispatch }),
    DrawerActions: { openDrawer: () => 'drawer' },
}));
jest.mock('@shopify/flash-list', () => ({
    FlashList: ({
        data,
        ListHeaderComponent: Header,
        ListFooterComponent: Footer,
        renderItem,
    }: {
        data: unknown[];
        ListHeaderComponent: ComponentType;
        ListFooterComponent?: ComponentType | ReactElement;
        renderItem: (args: { item: unknown; index: number }) => ReactElement;
    }) => {
        const { Children } = jest.requireActual('react');
        return (
            <>
                <Header />
                {Children.toArray(
                    data.map((item, index) => renderItem({ item, index })),
                )}
                {Footer ? (
                    typeof Footer === 'function' ? (
                        <Footer />
                    ) : (
                        Footer
                    )
                ) : null}
            </>
        );
    },
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'Gradient' }));
jest.mock('@/design', () => ({
    layout: { screenGutter: 0, hitTarget: 44, listRowMinHeight: 48 },
    space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, '2xl': 32, '3xl': 48 },
    radius: {},
    editorial: { gutter: 22, rule: 1 },
    EditorialScope: ({ children }: { children: ReactElement }) => children,
    useColors: () => ({}),
}));
jest.mock('@/components/overlay', () => ({ showToast: jest.fn() }));
jest.mock('@/components/ui/Icon', () => ({ Icon: 'Icon' }));
jest.mock('@/components/ui/IconButton', () => ({ IconButton: 'IconButton' }));
jest.mock('@/components/ui/Button', () => ({ Button: 'Button' }));
jest.mock('@/components/ui/ListItem', () => ({ ListItem: 'ListItem' }));
jest.mock('@/components/ui/MediaCover', () => ({ MediaCover: 'MediaCover' }));
jest.mock('@/components/ui/Tabs', () => ({ Tabs: 'Tabs' }));
jest.mock('@/components/ui/Text', () => ({ Text: 'Text' }));
jest.mock('@/components/ui/ContentUnavailable', () => ({
    ContentUnavailable: 'Empty',
}));
jest.mock('@/widgets/Profile', () => ({
    ProfileAvatar: 'Avatar',
    ProfileBadge: 'Badge',
}));
jest.mock('@/widgets/MusicRow', () => ({ MusicRow: 'MusicRow' }));
jest.mock('@/widgets/overlays/MusicItemOptionsPanel', () => ({}));
jest.mock('@/widgets/overlays/TextPromptPanel', () => ({}));
jest.mock('@/widgets/overlays/importMedia', () => ({
    promptImportMediaFromPlugins: (kind: string) => mockImport(kind),
}));
jest.mock('@/core/config', () => ({ useConfig: () => 'Test' }));
jest.mock('@/core/playlist', () => ({
    useLocalPlaylists: () => [
        { kind: 'favorite', id: 'fav', musicCount: 2 },
        { kind: 'user', title: 'Test', id: 'empty', musicCount: 0 },
    ],
    playlist: { loadLocalPlaylist: (id: string) => mockLoad(id) },
}));
jest.mock('@/core/localMusic', () => ({
    useLocalMusicList: () => mockLocal(),
    localMusic: { getMusicList: () => mockLocal() },
}));
jest.mock('@/core/history', () => ({ useHistory: () => mockTracks }));
jest.mock('@/core/download', () => ({
    isDownloadSupported: true,
    useDownloadedList: () => mockTracks.slice(0, 2).map(item => ({ item })),
}));

let root: ReactTestRenderer;
beforeEach(() => {
    jest.clearAllMocks();
    act(() => {
        root = create(<MinePage onPlay={mockPlay} />);
    });
});
afterEach(() => act(() => root.unmount()));

function select(tab: string) {
    act(() => {
        root.root.findByType(Tabs).props.onChange(tab);
    });
}

it('歌单区展示实时统计，点击歌单播放整列，详情与空歌单不启动播放', async () => {
    expect(root.root.findByType(Tabs).props.value).toBe('playlists');
    expect(
        root.root
            .findAllByType(Text)
            .some(node => String(node.props.children).includes('最近播放')),
    ).toBe(true);
    const [liked, empty, external] = root.root.findAllByType(ListItem);
    if (!liked || !empty || !external) throw new Error('缺少歌单入口');
    liked.props.onPress();
    expect(mockNavigate).toHaveBeenCalledWith('PlaylistDetail', { id: 'fav' });
    empty.props.onPress();
    expect(mockNavigate).toHaveBeenCalledWith('PlaylistDetail', {
        id: 'empty',
    });
    external.props.onPress();
    expect(mockImport).toHaveBeenCalledWith('playlist');
    expect(mockPlay).not.toHaveBeenCalled();
    root.root.findByProps({ accessibilityLabel: '歌单管理' }).props.onPress();
    expect(mockNavigate).toHaveBeenCalledWith('Library');
    root.root.findByType(IconButton).props.onPress();
    expect(mockDispatch).toHaveBeenCalledWith('drawer');
});

it.each([
    ['downloads', '下载', 'DownloadManager', mockTracks.slice(0, 2)],
    ['history', '历史播放', 'History', mockTracks],
    ['local', '本地音乐', 'LocalMusic', mockTracks.slice(1)],
] as const)(
    '%s 按原顺序内嵌整列，点歌传入选中项，管理入口打开完整页面',
    (tab, title, route, tracks) => {
        select(tab);
        const rows = root.root.findAllByType(MusicRow);
        expect(rows.map(row => row.props.item)).toEqual(tracks);
        const second = root.root.findByProps({ position: 2 });
        second.props.onPress(second.props.item);
        expect(mockPlay).toHaveBeenCalledWith(title, tracks, tracks[1]);
        const [all, manage] = root.root.findAllByType(Button);
        if (!all || !manage) throw new Error('缺少全部播放或管理入口');
        all.props.onPress();
        expect(mockPlay).toHaveBeenLastCalledWith(title, tracks);
        manage.props.onPress();
        expect(mockNavigate).toHaveBeenCalledWith(route);
    },
);

it('本地库为空时仍能从空态进入扫描页', () => {
    mockLocal.mockReturnValueOnce([]);
    select('local');
    root.root.findByType(ContentUnavailable).props.action.onPress();
    expect(mockNavigate).toHaveBeenCalledWith('LocalMusic');
    expect(mockPlay).not.toHaveBeenCalled();
});
