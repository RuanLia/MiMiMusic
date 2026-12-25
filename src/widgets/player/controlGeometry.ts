import { iconButtonShellPad } from '@/components/ui/iconButtonGeometry';
import { layout } from '@/design';

const PLAYER_PLAY_SIZE_REGULAR = 64;
const PLAYER_PLAY_SIZE_COMPACT = 56;
const PLAYER_PLAY_SIZE_DENSE = layout.hitTarget;

// 五键共用的最小行宽，首尾各让出一个按钮壳的内边距。
const playControlsMinWidth = (playSize: number) =>
    4 * layout.hitTarget + playSize - 2 * iconButtonShellPad('lg');

export {
    PLAYER_PLAY_SIZE_REGULAR,
    PLAYER_PLAY_SIZE_COMPACT,
    PLAYER_PLAY_SIZE_DENSE,
    playControlsMinWidth,
};
