import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { showToast } from '@/components/overlay';
import { Text } from '@/components/ui/Text';
import { useCurrentLyricLine, useLyric } from '@/core/lyric';
import {
    duration,
    editorial,
    layout,
    opacity,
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
            style={({ pressed }) => [
                styles.window,
                { borderColor: colors.coverBorder },
                pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={
                current
                    ? `${current} · ${t('home.a11y.openLyrics')}`
                    : t('musicDetail.noLyric')
            }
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
                    <View style={styles.quote}>
                        <Text
                            font="editorial"
                            size="editorialLyric"
                            color="danger"
                            accessible={false}
                        >
                            “
                        </Text>
                        <Text
                            font="editorial"
                            size={compact ? 'lg' : 'editorialLyric'}
                            weight="medium"
                            numberOfLines={1}
                            style={styles.current}
                        >
                            {current}
                        </Text>
                    </View>
                    <Text
                        size="editorialCaption"
                        color="textSecondary"
                        numberOfLines={1}
                    >
                        {next ?? ''}
                    </Text>
                </Animated.View>
            ) : (
                <Text color="textSecondary" size="sm">
                    {t(
                        status === 'loading'
                            ? 'common.loading'
                            : 'musicDetail.noLyric',
                    )}
                </Text>
            )}
        </Pressable>
    );
});
const styles = StyleSheet.create({
    window: {
        minHeight: layout.hitTarget,
        borderTopWidth: editorial.rule,
        borderBottomWidth: editorial.rule,
        paddingTop: editorial.lyricTop,
        paddingBottom: editorial.lyricBottom,
        overflow: 'hidden',
    },
    lines: { gap: space.sm },
    quote: { flexDirection: 'row', alignItems: 'baseline' },
    current: { flex: 1, minWidth: 0 },
    pressed: { opacity: opacity.pressed },
});
export { LyricPreview };
