import { useCallback, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import {
    useExclusiveGestures,
    usePanGesture,
    useTapGesture,
} from 'react-native-gesture-handler';
import {
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { showToast } from '@/components/overlay';
import { player, useCanSkipInQueue } from '@/core/player';
import { FAVORITE_PLAYLIST_ID, playlist } from '@/core/playlist';
import { duration, space } from '@/design';
import { t } from '@/i18n';

import { swipeDirection } from '../lib/swipe';

import type { MusicItem } from '@/types';

function useCoverGesture(
    item: MusicItem,
    onSwipe: (direction: number) => void,
    enabled: boolean,
) {
    const { height } = useWindowDimensions();
    const canSkip = useCanSkipInQueue();
    const drag = useSharedValue(0);
    const pending = useRef(0);
    const burst = useSharedValue(0);
    const adding = useRef(false);
    const skip = useCallback(
        async (dir: number) => {
            pending.current += 1;
            try {
                onSwipe(dir);
                await (dir > 0 ? player.skipToNext() : player.skipToPrevious());
            } catch {
                // 失败提示由播放器统一处理。未发布新曲时退回原位。
            } finally {
                pending.current -= 1;
            }
        },
        [onSwipe],
    );
    const toggle = useCallback(() => {
        if (!pending.current && player.isCurrent(item))
            player.togglePlayback().catch(() => {});
    }, [item]);
    const like = useCallback(async () => {
        if (pending.current || !player.isCurrent(item) || adding.current)
            return;
        adding.current = true;
        try {
            if (!playlist.isFavorite(item)) {
                await playlist.addMusicToLocalPlaylist(
                    FAVORITE_PLAYLIST_ID,
                    item,
                );
            }
            if (!player.isCurrent(item)) return;
            burst.value = withSequence(
                withTiming(1, { duration: duration.fast }),
                withTiming(0, { duration: duration.slow }),
            );
        } catch {
            showToast(t('feedback.operationFailed'), { type: 'error' });
        } finally {
            adding.current = false;
        }
    }, [item, burst]);
    const pan = usePanGesture({
        enabled,
        activeOffsetY: [-space.md, space.md],
        failOffsetX: [-space.md, space.md],
        onUpdate: e => {
            'worklet';
            drag.value = e.translationY * (canSkip ? 0.8 : 0.12);
        },
        onDeactivate: e => {
            'worklet';
            const dir = swipeDirection(e.translationY, e.velocityY, height);
            if (e.canceled || !canSkip || !dir) {
                drag.value = withSpring(0, { damping: 24, stiffness: 240 });
                return;
            }
            // 每次松手只提交一条相对命令，原播放器在串行事务里决定落点。
            drag.value = withTiming(0, { duration: duration.base });
            scheduleOnRN(skip, dir);
        },
    });
    const double = useTapGesture({
        enabled,
        numberOfTaps: 2,
        maxDelay: duration.base,
        maxDistance: space.md,
        onActivate: () => {
            'worklet';
            scheduleOnRN(like);
        },
    });
    const tap = useTapGesture({
        enabled,
        maxDistance: space.md,
        onActivate: () => {
            'worklet';
            scheduleOnRN(toggle);
        },
    });
    // 页面只识别纵向拖动，单击和双击只挂在封面上。
    const gesture = useExclusiveGestures(double, tap);
    const style = useAnimatedStyle(() => ({
        transform: [{ translateY: drag.value }],
        opacity: Math.max(0.3, 1 - Math.abs(drag.value) / height),
    }));
    const feedback = useAnimatedStyle(() => ({
        opacity: burst.value,
        transform: [{ scale: 0.65 + burst.value * 0.55 }],
    }));
    return { pan, gesture, style, feedback, toggle };
}

export { useCoverGesture };
