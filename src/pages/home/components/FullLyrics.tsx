import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useCurrentLyricLine, useLyric, useLyricOffset } from '@/core/lyric';
import { player, useDuration } from '@/core/player';
import { editorial, layout, opacity, space, useColors } from '@/design';
import { useT } from '@/i18n';

import { isLyricText } from '../lib/previewLines';

import type { LyricLine } from '@/types';

const RESUME_FOLLOW_MS = 3600;

function FullLyrics({
    title,
    onClose,
}: {
    title: string;
    onClose: () => void;
}) {
    const colors = useColors();
    const t = useT();
    const { lines, timed } = useLyric();
    const { index } = useCurrentLyricLine();
    const { effective } = useLyricOffset();
    const duration = useDuration();
    const rows = useMemo(() => lines.filter(isLyricText), [lines]);
    const current = timed ? lines[index] : undefined;
    const active = current ? rows.indexOf(current) : -1;
    const list = useRef<FlashListRef<LyricLine>>(null);
    const [height, setHeight] = useState(0);
    const [ready, setReady] = useState(false);
    const [manual, setManual] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const stopFollowing = useCallback(() => {
        clearTimeout(timer.current);
        setManual(true);
    }, []);
    const resumeLater = useCallback(() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setManual(false), RESUME_FOLLOW_MS);
    }, []);
    useEffect(() => () => clearTimeout(timer.current), []);
    useEffect(() => {
        if (!ready || !height || manual || !timed || !rows.length) return;
        // 首尾留半屏，让第一句和最后一句也能居中；多行译文按实际行高定位。
        list.current?.scrollToIndex({
            index: Math.max(active, 0),
            viewPosition: 0.5,
            animated: true,
        });
    }, [active, manual, height, ready, rows, timed]);

    const blank = (
        <Pressable
            accessible={false}
            onPress={onClose}
            style={{ height: timed ? height / 2 : space.lg }}
        />
    );
    return (
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
            <View
                style={[
                    styles.heading,
                    { borderBottomColor: colors.coverBorder },
                ]}
            >
                <Text
                    font="editorial"
                    weight="bold"
                    size="lg"
                    numberOfLines={1}
                    style={styles.title}
                >
                    {title}
                </Text>
                <Pressable
                    style={({ pressed }) => [
                        styles.close,
                        pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={t('home.a11y.closeLyrics')}
                    onPress={onClose}
                >
                    <Text size="sm" weight="bold">
                        {t('home.feed.collapseLyrics')}
                    </Text>
                    <Icon name="chevron-down" size="sm" color="text" />
                </Pressable>
            </View>
            <View
                style={[
                    styles.viewport,
                    { borderBottomColor: colors.coverBorder },
                ]}
                onLayout={e => setHeight(e.nativeEvent.layout.height)}
            >
                <FlashList
                    ref={list}
                    data={rows}
                    extraData={active}
                    onLoad={() => setReady(true)}
                    showsVerticalScrollIndicator={false}
                    maintainVisibleContentPosition={{ disabled: true }}
                    ListHeaderComponent={blank}
                    ListFooterComponent={blank}
                    onScrollBeginDrag={stopFollowing}
                    onScrollEndDrag={resumeLater}
                    onMomentumScrollEnd={resumeLater}
                    renderItem={({ item, index: row }) => {
                        const selected = row === active;
                        const near =
                            active >= 0 && Math.abs(row - active) === 1;
                        const position = item.time + effective;
                        const seek =
                            timed &&
                            !selected &&
                            duration > 0 &&
                            Number.isFinite(position);
                        return (
                            <Pressable
                                style={[
                                    styles.line,
                                    {
                                        borderLeftColor: selected
                                            ? colors.danger
                                            : colors.background,
                                    },
                                ]}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                accessibilityHint={t(
                                    seek
                                        ? 'musicDetail.a11y.seekToLine'
                                        : 'home.a11y.closeLyrics',
                                )}
                                onPress={() => {
                                    if (!seek) return onClose();
                                    clearTimeout(timer.current);
                                    setManual(false);
                                    player
                                        .seekTo(
                                            Math.min(
                                                duration,
                                                Math.max(0, position),
                                            ),
                                        )
                                        .catch(() => {});
                                }}
                            >
                                <Text
                                    font="editorial"
                                    weight={selected ? 'black' : 'medium'}
                                    size={
                                        selected
                                            ? '2xl'
                                            : near || !timed
                                            ? 'lg'
                                            : 'editorialBody'
                                    }
                                    color={
                                        selected || !timed
                                            ? 'text'
                                            : 'textSecondary'
                                    }
                                    lineHeight="normal"
                                >
                                    {item.text}
                                </Text>
                                {item.translation ? (
                                    <Text
                                        size="sm"
                                        lineHeight="normal"
                                        color="textSecondary"
                                    >
                                        {item.translation}
                                    </Text>
                                ) : null}
                            </Pressable>
                        );
                    }}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    sheet: { flex: 1, paddingHorizontal: editorial.gutter },
    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderBottomWidth: editorial.rule,
    },
    title: { flex: 1 },
    viewport: {
        flex: 1,
        overflow: 'hidden',
        borderBottomWidth: editorial.rule,
    },
    line: {
        borderLeftWidth: editorial.indicator,
        paddingLeft: space.md,
        gap: space.xs,
        paddingVertical: space.sm,
        minHeight: layout.hitTarget,
        justifyContent: 'center',
    },
    pressed: { opacity: opacity.pressed },
    close: {
        flexDirection: 'row',
        gap: space.xs,
        alignItems: 'center',
        minWidth: layout.hitTarget,
        justifyContent: 'flex-end',
        minHeight: layout.hitTarget,
    },
});

export { FullLyrics };
