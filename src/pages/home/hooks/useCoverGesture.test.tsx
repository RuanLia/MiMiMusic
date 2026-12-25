import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { useCoverGesture } from './useCoverGesture';

import type { MusicItem } from '@/types';

type Event = { translationY: number; velocityY: number; canceled: boolean };
const mockHandlers = {
    swipe: jest.fn<void, [Event]>(),
    tap: jest.fn<void, []>(),
    double: jest.fn<void, []>(),
};
const mockNext = jest.fn(() => Promise.resolve());
const mockPrev = jest.fn(() => Promise.resolve());
const mockToggle = jest.fn(() => Promise.resolve());
const mockLike = jest.fn(() => Promise.resolve());
const mockCurrent = jest.fn(() => true);
const mockFavorite = jest.fn(() => false);
const mockEnabled = jest.fn();

jest.mock('react-native-gesture-handler', () => ({
    usePanGesture: (config: {
        enabled: boolean;
        onDeactivate: (e: Event) => void;
    }) => {
        mockEnabled(config.enabled);
        return mockHandlers.swipe.mockImplementation(config.onDeactivate);
    },
    useTapGesture: (config: {
        numberOfTaps?: number;
        enabled: boolean;
        onActivate: () => void;
    }) => {
        mockEnabled(config.enabled);
        (config.numberOfTaps === 2
            ? mockHandlers.double
            : mockHandlers.tap
        ).mockImplementation(config.onActivate);
    },
    useExclusiveGestures: jest.fn(),
}));
jest.mock('react-native-reanimated', () => ({
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: jest.fn(),
    withSpring: jest.fn(),
    withTiming: jest.fn(),
    withSequence: jest.fn(),
}));
jest.mock('react-native-worklets', () => ({
    scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) =>
        fn(...args),
}));
jest.mock('@/components/overlay', () => ({ showToast: jest.fn() }));
jest.mock('@/design', () => ({ duration: { base: 250 }, space: { md: 12 } }));
jest.mock('@/core/player', () => ({
    useCanSkipInQueue: () => true,
    player: {
        isCurrent: () => mockCurrent(),
        skipToNext: () => mockNext(),
        skipToPrevious: () => mockPrev(),
        togglePlayback: () => mockToggle(),
    },
}));
jest.mock('@/core/playlist', () => ({
    FAVORITE_PLAYLIST_ID: 'favorite',
    playlist: {
        isFavorite: () => mockFavorite(),
        addMusicToLocalPlaylist: () => mockLike(),
    },
}));

const track = { id: '1', platform: 'test' } as MusicItem;
function Probe({ enabled = true }: { enabled?: boolean }) {
    useCoverGesture(track, jest.fn(), enabled);
    return null;
}
let root: ReactTestRenderer;
beforeEach(() => {
    jest.clearAllMocks();
    act(() => {
        root = create(<Probe />);
    });
});
afterEach(() => act(() => root.unmount()));

it('两次快速上滑各进队一次，取消不切，切歌中不响应封面点击', async () => {
    const up = { translationY: -180, velocityY: -700, canceled: false };
    mockHandlers.swipe(up);
    mockHandlers.swipe(up);
    mockHandlers.swipe({ ...up, canceled: true });
    mockHandlers.tap();
    expect(mockToggle).not.toHaveBeenCalled();
    expect(mockNext).toHaveBeenCalledTimes(2);
    await Promise.resolve();
    mockHandlers.tap();
    expect(mockToggle).toHaveBeenCalledTimes(1);
    mockHandlers.swipe({ ...up, translationY: 180, velocityY: 700 });
    expect(mockPrev).toHaveBeenCalledTimes(1);
});

it('双击只加入收藏，已有收藏或曲目过期不再写入', async () => {
    mockHandlers.double();
    await Promise.resolve();
    mockFavorite.mockReturnValueOnce(true);
    mockHandlers.double();
    mockCurrent.mockReturnValueOnce(false);
    mockHandlers.double();
    expect(mockLike).toHaveBeenCalledTimes(1);
    expect(mockToggle).not.toHaveBeenCalled();
});

it('歌词、抽屉或面板打开时停用全部首页手势', () => {
    mockEnabled.mockClear();
    act(() => root.update(<Probe enabled={false} />));
    expect(mockEnabled.mock.calls).toEqual([[false], [false], [false]]);
});
