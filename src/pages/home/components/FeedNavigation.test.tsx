import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { FeedFooter } from './FeedNavigation';

const mockToggle = jest.fn().mockResolvedValue(undefined);
const mockState = jest.fn(() => 'paused');
const mockQueue = jest.fn(() => [{}]);
const mockChange = jest.fn();
jest.mock('@react-navigation/native', () => ({
    DrawerActions: {},
    useNavigation: () => ({}),
}));
jest.mock('react-native', () => ({
    View: 'View',
    Pressable: 'Pressable',
    StyleSheet: { create: (s: unknown) => s },
}));
jest.mock('react-native-svg', () => ({
    __esModule: true,
    default: 'Svg',
    Circle: 'Circle',
    Path: 'Path',
}));
jest.mock('@/components/ui/Icon', () => ({ Icon: 'Icon' }));
jest.mock('@/components/ui/IconButton', () => ({ IconButton: 'IconButton' }));
jest.mock('@/components/ui/Text', () => ({ Text: 'Text' }));
jest.mock('@/design', () => ({
    editorial: {},
    borderWidth: {},
    iconSize: {},
    layout: {},
    opacity: {},
    radius: {},
    space: {},
    useColors: () => ({}),
}));
jest.mock('@/i18n', () => ({ useT: () => (key: string) => key }));
jest.mock('@/core/player', () => ({
    usePlaybackState: () => mockState(),
    useQueue: () => mockQueue(),
    PlaybackState: {
        Playing: 'playing',
        Paused: 'paused',
        Loading: 'loading',
        Buffering: 'buffering',
    },
    player: { togglePlayback: () => mockToggle() },
}));
let root: ReactTestRenderer;
function render(active: 'music' | 'discover' | 'mine') {
    act(() => {
        root = create(
            <FeedFooter active={active} bottom={0} onChange={mockChange} />,
        );
    });
    return root.root.findAllByType('Pressable' as never)[1]!;
}
beforeEach(() => {
    jest.clearAllMocks();
});
afterEach(() => act(() => root.unmount()));

it.each(['paused', 'playing', 'loading', 'buffering'])(
    '音乐页的 %s 状态显示正确播放键，点击不触发导航',
    state => {
        mockState.mockReturnValue(state);
        const button = render('music');
        expect(button.props.accessibilityRole).toBe('button');
        expect(button.props.accessibilityLabel).toBe(
            state === 'paused'
                ? 'musicDetail.a11y.play'
                : 'musicDetail.a11y.pause',
        );
        act(() => {
            button.props.onPress();
        });
        expect(mockToggle).toHaveBeenCalledTimes(1);
        expect(mockChange).not.toHaveBeenCalled();
    },
);
it.each(['discover', 'mine'] as const)('%s 页的中间按钮恢复音乐导航', tab => {
    const button = render(tab);
    expect(button.props.accessibilityRole).toBe('tab');
    act(() => button.props.onPress());
    expect(mockChange).toHaveBeenCalledWith('music');
    expect(mockToggle).not.toHaveBeenCalled();
});
it('空队列时播放按钮禁用', () => {
    mockQueue.mockReturnValueOnce([]);
    expect(render('music').props.disabled).toBe(true);
});
