import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { FullLyrics } from './FullLyrics';
import { LyricPreview } from './LyricPreview';

const mockClose = jest.fn();
const mockSeek = jest.fn().mockResolvedValue(undefined);
const mockToast = jest.fn();
const mockLyrics = {
    timed: true,
    status: 'loaded',
    lines: [
        { time: 0, text: '作曲：甲' },
        { time: 1, text: '第一句', translation: 'Translation' },
        { time: 8, text: '第二句' },
    ],
};
const mockLyricState = jest.fn(() => mockLyrics);

jest.mock('@shopify/flash-list', () => ({ FlashList: 'List' }));
jest.mock('react-native-reanimated', () => ({
    default: { View: 'View' },
    FadeInDown: { duration: jest.fn() },
}));
jest.mock('react-native', () => ({
    Pressable: 'Pressable',
    View: 'View',
    StyleSheet: { create: (s: unknown) => s },
}));
jest.mock('@/components/overlay', () => ({
    showToast: (message: string) => mockToast(message),
}));
jest.mock('@/components/ui/Icon', () => ({ Icon: 'Icon' }));
jest.mock('@/components/ui/Text', () => ({ Text: 'Text' }));
jest.mock('@/core/lyric', () => ({
    useLyric: () => mockLyricState(),
    useCurrentLyricLine: () => ({ index: 1 }),
    useLyricOffset: () => ({ effective: -0.5 }),
}));
jest.mock('@/core/player', () => ({
    player: { seekTo: (time: number) => mockSeek(time) },
    useDuration: () => 30,
}));
jest.mock('@/design', () => ({
    useColors: () => ({
        background: 'paper',
        coverVeil: 'black',
        danger: 'stamp',
    }),
    editorial: {},
    duration: {},
    borderWidth: {},
    layout: {},
    opacity: {},
    radius: {},
    space: {},
}));
jest.mock('@/i18n', () => ({ useT: () => (key: string) => key }));

let root: ReactTestRenderer;
function renderList() {
    act(() => {
        root = create(<FullLyrics title="山岚" onClose={mockClose} />);
    });
    const { data, renderItem, extraData } = root.root.findByType(
        'List' as never,
    ).props;
    expect(data).toHaveLength(2);
    return {
        row: (index: number) => renderItem({ item: data[index], index }).props,
        active: extraData,
    };
}
beforeEach(() => {
    jest.clearAllMocks();
});
afterEach(() => {
    act(() => root.unmount());
});

it('过滤署名后仍按原时间轴高亮，显示译文并按有效偏移跳转', () => {
    const { row, active } = renderList();
    expect(active).toBe(0);
    expect(row(0).children[1].props.children).toBe('Translation');
    act(() => row(1).onPress());
    expect(mockSeek).toHaveBeenCalledWith(7.5);
    expect(mockClose).not.toHaveBeenCalled();
    act(() => row(0).onPress());
    expect(mockClose).toHaveBeenCalledTimes(1);
    expect(mockSeek).toHaveBeenCalledTimes(1);
});

it('纯文本不伪造时间轴', () => {
    mockLyricState.mockReturnValueOnce({ ...mockLyrics, timed: false });
    const { row, active } = renderList();
    expect(active).toBe(-1);
    act(() => row(1).onPress());
    expect(mockSeek).not.toHaveBeenCalled();
});

it('没有歌词时只提示，不打开空白页', () => {
    mockLyricState.mockReturnValueOnce({
        ...mockLyrics,
        lines: [],
        status: 'unavailable',
    });
    const open = jest.fn();
    act(() => {
        root = create(<LyricPreview compact={false} onOpen={open} />);
    });
    act(() => root.root.findByType('Pressable' as never).props.onPress());
    expect(mockToast).toHaveBeenCalledWith('musicDetail.noLyric');
    expect(open).not.toHaveBeenCalled();
});

it('展开沿用纸面背景，仅当前行标记，收起不跳转进度', () => {
    const { row } = renderList();
    const sheet = root.root.findAllByType('View' as never)[0]!;
    expect(sheet.props.style).toContainEqual({ backgroundColor: 'paper' });
    expect(row(0).style).toContainEqual({ borderLeftColor: 'stamp' });
    expect(row(1).style).toContainEqual({ borderLeftColor: 'paper' });
    expect(row(0).children[0].props.color).toBe('text');
    const close = root.root.findByProps({
        accessibilityLabel: 'home.a11y.closeLyrics',
    });
    act(() => close.props.onPress());
    expect(mockClose).toHaveBeenCalledTimes(1);
    expect(mockSeek).not.toHaveBeenCalled();
});
