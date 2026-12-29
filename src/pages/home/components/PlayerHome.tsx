import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
    BackHandler,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    useWindowDimensions,
    View,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import {
    PlaybackState,
    player,
    useCurrentMusic,
    usePlaybackState,
    useQueue,
} from '@/core/player';
import { usePlugins } from '@/core/plugin';
import {
    duration,
    editorial,
    iconSize,
    layout,
    opacity,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';
import { isLocalPlatform, mediaKey } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';
import { useLocalMusicCover } from '@/widgets/hooks/useLocalMusicCover';
import { Progress } from '@/widgets/player/Progress';

import { useCoverGesture } from '../hooks/useCoverGesture';

import { EditorialHero } from './EditorialHero';
import { FeedHeader } from './FeedNavigation';
import { FullLyrics } from './FullLyrics';
import { LyricPreview } from './LyricPreview';
import { TrackInfo } from './TrackInfo';

import type { MusicItem } from '@/types';

const enterNext = FadeInDown.duration(duration.base);
const enterPrevious = FadeInUp.duration(duration.base);

function Song({
    item,
    artwork,
    queueName,
    compact,
    direction,
    onSwipe,
    blocked,
}: {
    item: MusicItem;
    artwork?: string;
    queueName?: string;
    compact: boolean;
    direction: number;
    onSwipe: (dir: number) => void;
    blocked: boolean;
}) {
    const t = useT();
    const playing = usePlaybackState() === PlaybackState.Playing;
    const queue = useQueue();
    const key = mediaKey(item);
    const position =
        Math.max(
            0,
            queue.findIndex(track => mediaKey(track) === key),
        ) + 1;
    const source = isLocalPlatform(item.platform)
        ? t('localMusic.title')
        : item.platform;
    const byline = t('home.editorial.byline', {
        artist: firstNonBlank(item.artist) ?? t('media.unknownArtist'),
        source,
    });
    const [lyricKey, setLyricKey] = useState<string>();
    const expanded = lyricKey === key;
    useEffect(() => {
        if (lyricKey && !expanded) setLyricKey(undefined);
    }, [lyricKey, expanded]);
    const close = useCallback(() => setLyricKey(undefined), []);
    useFocusEffect(
        useCallback(() => {
            if (!expanded || blocked) return;
            const back = BackHandler.addEventListener(
                'hardwareBackPress',
                () => {
                    close();
                    return true;
                },
            );
            return () => back.remove();
        }, [blocked, close, expanded]),
    );
    const { pan, gesture, style, feedback, toggle } = useCoverGesture(
        item,
        onSwipe,
        !blocked && !expanded,
    );
    return (
        <GestureDetector gesture={pan}>
            <View style={styles.root}>
                <FeedHeader
                    issue={t('home.editorial.track', {
                        number: String(position).padStart(2, '0'),
                        source: queueName ?? source,
                    })}
                />
                <Animated.View style={[styles.song, style]}>
                    {expanded ? (
                        <FullLyrics
                            title={
                                firstNonBlank(item.title) ??
                                t('media.unknownTitle')
                            }
                            onClose={close}
                        />
                    ) : (
                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.paper}
                        >
                            <GestureDetector gesture={gesture}>
                                <View
                                    style={[
                                        styles.hero,
                                        compact && styles.compactHero,
                                    ]}
                                    accessibilityRole="button"
                                    accessibilityLabel={t(
                                        playing
                                            ? 'musicDetail.a11y.pause'
                                            : 'musicDetail.a11y.play',
                                    )}
                                    accessibilityHint={t(
                                        'home.a11y.coverGestures',
                                    )}
                                    onAccessibilityTap={toggle}
                                >
                                    <Animated.View
                                        style={styles.frame}
                                        key={key}
                                        entering={
                                            direction < 0
                                                ? enterPrevious
                                                : enterNext
                                        }
                                    >
                                        <EditorialHero
                                            title={
                                                firstNonBlank(item.title) ??
                                                t('media.unknownTitle')
                                            }
                                            artwork={artwork}
                                            byline={byline}
                                            compact={compact}
                                        />
                                    </Animated.View>
                                    <Animated.View
                                        pointerEvents="none"
                                        style={[styles.burst, feedback]}
                                    >
                                        <Icon
                                            name="heart-filled"
                                            color="danger"
                                            size={iconSize['3xl']}
                                        />
                                    </Animated.View>
                                </View>
                            </GestureDetector>
                            <View
                                style={[
                                    styles.lyric,
                                    compact && styles.compactLyric,
                                ]}
                            >
                                <LyricPreview
                                    compact={compact}
                                    onOpen={() => setLyricKey(key)}
                                />
                            </View>
                            <View style={styles.meta}>
                                <TrackInfo
                                    key={key}
                                    item={item}
                                    compact={compact}
                                    source={source}
                                />
                                <Progress key={`progress:${key}`} />
                            </View>
                        </ScrollView>
                    )}
                    {expanded ? (
                        <View style={styles.controls}>
                            <TrackInfo item={item} compact />
                            <Progress key={`progress:${key}`} />
                        </View>
                    ) : null}
                </Animated.View>
            </View>
        </GestureDetector>
    );
}

function EmptyPlayer() {
    const t = useT();
    const queue = useQueue();
    const first = queue[0];
    const navigation = useNavigation();
    const plugins = usePlugins();
    const local = Platform.OS === 'android';
    const colors = useColors();
    return (
        <View style={styles.empty}>
            <Text
                font="editorial"
                size="editorialTitleLong"
                weight="black"
                numberOfLines={2}
            >
                {firstNonBlank(first?.title) ?? t('home.feed.empty')}
            </Text>
            {!first ? (
                <Text color="textSecondary">
                    {t(
                        plugins.length || !local
                            ? 'home.feed.pickSource'
                            : 'home.feed.noPlugins',
                    )}
                </Text>
            ) : null}
            <Pressable
                accessibilityRole="button"
                onPress={() => {
                    if (first) player.play().catch(() => {});
                    else navigation.navigate(local ? 'LocalMusic' : 'Library');
                }}
                style={({ pressed }) => [
                    styles.start,
                    { borderColor: colors.border },
                    pressed && styles.pressed,
                ]}
            >
                <Text weight="bold">
                    {t(
                        first
                            ? 'common.play'
                            : local
                            ? 'localMusic.title'
                            : 'media.type.playlist',
                    )}
                </Text>
            </Pressable>
        </View>
    );
}

function PlayerHome({
    queueName,
    blocked,
}: {
    queueName?: string;
    blocked: boolean;
}) {
    const { height } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const compact =
        height - insets.top - insets.bottom < editorial.compactPlayerHeight;
    const item = useCurrentMusic();
    const localArt = useLocalMusicCover(
        item && isLocalPlatform(item.platform) && !item.artwork
            ? item
            : undefined,
    );
    const artwork = firstNonBlank(item?.artwork, localArt);
    const colors = useColors();
    const [direction, setDirection] = useState(0);
    return (
        <View
            style={[
                styles.root,
                {
                    backgroundColor: colors.background,
                    paddingTop: insets.top,
                    paddingLeft: insets.left,
                    paddingRight: insets.right,
                },
            ]}
        >
            <View style={styles.content}>
                {item ? (
                    <Song
                        item={item}
                        blocked={blocked}
                        queueName={queueName}
                        artwork={artwork}
                        compact={compact}
                        direction={direction}
                        onSwipe={setDirection}
                    />
                ) : (
                    <>
                        <FeedHeader />
                        <EmptyPlayer />
                    </>
                )}
            </View>
        </View>
    );
}
const styles = StyleSheet.create({
    root: { flex: 1, overflow: 'hidden' },
    content: {
        flex: 1,
        width: '100%',
        maxWidth: layout.playerContentMaxWidth,
        alignSelf: 'center',
    },
    song: { flex: 1 },
    paper: {
        flexGrow: 1,
        justifyContent: 'space-between',
        paddingHorizontal: editorial.gutter,
        paddingBottom: space.md,
    },
    hero: {
        flexGrow: 1,
        minHeight: editorial.heroHeight,
        maxHeight: editorial.heroMaxHeight,
    },
    compactHero: { minHeight: editorial.compactHeroHeight },
    frame: { flexGrow: 1 },
    lyric: { marginTop: editorial.lyricGap },
    compactLyric: { marginTop: space.md },
    meta: { marginTop: editorial.metaGap, gap: space.sm },
    controls: {
        paddingHorizontal: editorial.gutter,
        paddingVertical: space.sm,
        gap: space.sm,
    },
    empty: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: editorial.gutter,
        gap: space.xl,
    },
    start: {
        minHeight: layout.hitTarget,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: editorial.rule,
    },
    burst: {
        ...StyleSheet.absoluteFill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pressed: { opacity: opacity.pressed },
});
export { PlayerHome };
