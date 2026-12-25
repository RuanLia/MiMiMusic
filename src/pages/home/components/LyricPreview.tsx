import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { showToast } from '@/components/overlay';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useCurrentLyricLine, useLyric } from '@/core/lyric';
import {
    borderWidth,
    duration,
    layout,
    opacity,
    radius,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';

import { previewLines } from '../lib/previewLines';

const enter = FadeInDown.duration(duration.base);

const LyricPreview = memo(function LyricPreviewBase({
    compact,
    onOpen,
}: {
    compact: boolean;
    onOpen: () => void;
}) {
    const { lines, timed, status } = useLyric();
    const { index } = useCurrentLyricLine();
    const t = useT();
    const colors = useColors();
    const preview = previewLines(lines, timed ? index : 0);
    const [current, next] = preview.length ? preview : previewLines(lines, 0);
    return (
        <Pressable
            style={[styles.window, !compact && styles.spaced]}
            accessibilityRole="button"
            accessibilityHint={current ? t('home.a11y.openLyrics') : undefined}
            onPress={() => {
                if (current) onOpen();
                else
                    showToast(
                        t(
                            status === 'loading'
                                ? 'common.loading'
                                : 'musicDetail.noLyric',
                        ),
                    );
            }}
        >
            {current ? (
                <Animated.View
                    key={index}
                    entering={enter}
                    style={styles.lines}
                >
                    <Text
                        size={compact ? 'lg' : 'xl'}
                        weight="bold"
                        color="coverText"
                        numberOfLines={1}
                        lineHeight="normal"
                    >
                        {current}
                    </Text>
                    <Text
                        size={compact ? 'xs' : 'sm'}
                        color="coverTextSecondary"
                        numberOfLines={1}
                        lineHeight="normal"
                        style={styles.next}
                    >
                        {next ?? ''}
                    </Text>
                </Animated.View>
            ) : (
                <Text color="coverTextSecondary" size="sm">
                    {status === 'loading'
                        ? t('common.loading')
                        : t('musicDetail.noLyric')}
                </Text>
            )}
            {current ? (
                <View
                    style={[styles.expand, { borderColor: colors.coverBorder }]}
                >
                    <Text size="xs" color="coverTextSecondary" weight="medium">
                        {t('home.feed.fullLyrics')}
                    </Text>
                    <Icon
                        name="chevron-right"
                        color="coverTextSecondary"
                        size="sm"
                    />
                </View>
            ) : null}
        </Pressable>
    );
});
const styles = StyleSheet.create({
    spaced: { marginBottom: space['2xl'] },
    window: {
        minHeight: layout.hitTarget,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        overflow: 'hidden',
    },
    lines: { flex: 1, gap: space.xs },
    expand: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderRadius: radius.full,
        borderWidth: borderWidth.hairline,
        paddingLeft: space.sm,
        paddingRight: space.xs,
        paddingVertical: space.xs,
    },
    next: { opacity: opacity.pressed },
});
export { LyricPreview };
