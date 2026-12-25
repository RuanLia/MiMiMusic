import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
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
    useCanSkipInQueue,
    useCurrentMusic,
    usePlaybackState,
    useQueue,
} from '@/core/player';
import { usePlugins } from '@/core/plugin';
import { duration, iconSize, layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { isLocalPlatform, mediaKey } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';
import { useLocalMusicCover } from '@/widgets/hooks/useLocalMusicCover';
import { Backdrop } from '@/widgets/player/Backdrop';
import { Progress } from '@/widgets/player/Progress';

import { useCoverGesture } from '../hooks/useCoverGesture';

import { FeedHeader } from './FeedNavigation';
import { FullLyrics } from './FullLyrics';
import { LyricPreview } from './LyricPreview';
import { RecordSleeve } from './RecordSleeve';
import { TrackInfo } from './TrackInfo';

import type { MusicItem } from '@/types';

const enterNext = FadeInDown.duration(duration.base);
const enterPrevious = FadeInUp.duration(duration.base);

function EmptyPlayer({ size }: { size: number }) {
    const t = useT();
    const colors = useColors();
    const navigation = useNavigation();
    const plugins = usePlugins();
    const queue = useQueue();
    const first = queue[0];
    const local = Platform.OS === 'android';
    return (
        <ScrollView contentContainerStyle={styles.empty}>
            {size > iconSize['3xl'] ? (
                <RecordSleeve
                    size={size}
                    artwork={firstNonBlank(first?.artwork)}
                />
            ) : null}
            <Text size="2xl" weight="bold" color="coverText" numberOfLines={2}>
                {firstNonBlank(first?.title) ?? t('home.feed.empty')}
            </Text>
            {!first ? (
                <Text
                    size="md"
                    color="coverTextSecondary"
                    lineHeight="relaxed"
                    style={styles.prompt}
                >
                    {t(
                        plugins.length || !local
                            ? 'home.feed.pickSource'
                            : 'home.feed.noPlugins',
                    )}
                </Text>
            ) : null}
            <Pressable
                accessibilityRole="button"
                style={[styles.start, { backgroundColor: colors.coverText }]}
                onPress={() => {
                    if (first) player.play().catch(() => {});
                    else navigation.navigate(local ? 'LocalMusic' : 'Library');
                }}
            >
                <Icon
                    name={first ? 'play' : local ? 'folder-open' : 'list-music'}
                    color="coverVeil"
                />
                <Text weight="bold" color="coverVeil">
                    {t(
                        first
                            ? 'common.play'
                            : local
                            ? 'localMusic.title'
                            : 'media.type.playlist',
                    )}
                </Text>
            </Pressable>
        </ScrollView>
    );
}

function Song({
    item,
    artwork,
    queueName,
    wide,
    compact,
    direction,
    onSwipe,
    blocked,
}: {
    item: MusicItem;
    artwork?: string;
    queueName?: string;
    wide: boolean;
    compact: boolean;
    direction: number;
    onSwipe: (dir: number) => void;
    blocked: boolean;
}) {
    const t = useT();
    const [size, setSize] = useState(0);
    const playing = usePlaybackState() === PlaybackState.Playing;
    const canSkip = useCanSkipInQueue();
    const key = mediaKey(item);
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
                <FeedHeader />
                <Animated.View
                    style={[styles.song, wide ? styles.wide : null, style]}
                >
                    {expanded ? (
                        <FullLyrics onClose={close} />
                    ) : (
                        <GestureDetector gesture={gesture}>
                            <View
                                accessible
                                accessibilityRole="button"
                                accessibilityLabel={t(
                                    playing
                                        ? 'musicDetail.a11y.pause'
                                        : 'musicDetail.a11y.play',
                                )}
                                accessibilityHint={t('home.a11y.coverGestures')}
                                onAccessibilityTap={toggle}
                                style={styles.stage}
                                onLayout={e => {
                                    const { width, height } =
                                        e.nativeEvent.layout;
                                    setSize(
                                        Math.max(
                                            0,
                                            Math.floor(
                                                Math.min(
                                                    width,
                                                    (height - space.sm) / 0.94,
                                                    layout.playerContentMaxWidth,
                                                ),
                                            ),
                                        ),
                                    );
                                }}
                            >
                                {size > 0 ? (
                                    <View>
                                        <Animated.View
                                            key={mediaKey(item)}
                                            entering={
                                                direction < 0
                                                    ? enterPrevious
                                                    : enterNext
                                            }
                                        >
                                            <RecordSleeve
                                                artwork={artwork}
                                                size={size}
                                            />
                                        </Animated.View>
                                        <Animated.View
                                            pointerEvents="none"
                                            style={[styles.burst, feedback]}
                                        >
                                            <Icon
                                                name="heart-filled"
                                                color="danger"
                                                size={iconSize['3xl'] * 2}
                                            />
                                        </Animated.View>
                                    </View>
                                ) : null}
                            </View>
                        </GestureDetector>
                    )}
                    <View style={wide ? styles.side : undefined}>
                        {!expanded ? (
                            <LyricPreview
                                compact={compact}
                                onOpen={() => setLyricKey(key)}
                            />
                        ) : null}
                        <TrackInfo
                            key={mediaKey(item)}
                            item={item}
                            compact={compact}
                            queueName={queueName}
                            showHint={
                                !expanded && canSkip && !direction && !compact
                            }
                        />
                        <Progress key={`progress:${mediaKey(item)}`} inline />
                    </View>
                </Animated.View>
            </View>
        </GestureDetector>
    );
}

function PlayerHome({
    queueName,
    blocked,
}: {
    queueName?: string;
    blocked: boolean;
}) {
    const { width, height } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const wide =
        width > height &&
        width - insets.left - insets.right >= layout.playerContentMaxWidth;
    const compact =
        height - insets.top - insets.bottom < layout.playerContentMaxWidth;
    const item = useCurrentMusic();
    const localArt = useLocalMusicCover(
        item && isLocalPlatform(item.platform) && !item.artwork
            ? item
            : undefined,
    );
    const artwork = firstNonBlank(item?.artwork, localArt);
    const colors = useColors();
    const [direction, setDirection] = useState(0);
    const emptySize = Math.min(
        width * 0.52,
        height * 0.26,
        layout.playerContentMaxWidth / 2,
    );
    return (
        <View style={styles.root}>
            <Backdrop key={item ? mediaKey(item) : 'empty'} artwork={artwork} />
            {!artwork ? (
                <LinearGradient
                    pointerEvents="none"
                    colors={[
                        colord(colors.coverAccent).alpha(0.24).toRgbString(),
                        colors.coverVeil,
                    ]}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0.9, y: 0 }}
                    end={{ x: 0.35, y: 0.82 }}
                />
            ) : null}
            <View
                style={[
                    styles.content,
                    wide ? styles.landscape : null,
                    { paddingTop: insets.top },
                ]}
            >
                {item ? (
                    <Song
                        item={item}
                        blocked={blocked}
                        queueName={queueName}
                        artwork={artwork}
                        wide={wide}
                        compact={compact}
                        direction={direction}
                        onSwipe={setDirection}
                    />
                ) : (
                    <>
                        <FeedHeader />
                        <EmptyPlayer size={emptySize} />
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
    landscape: { maxWidth: layout.playerContentMaxWidth * 2 },
    song: {
        flex: 1,
        paddingHorizontal: layout.screenGutter + space.xs,
        paddingBottom: space.sm,
        gap: space.sm,
        overflow: 'hidden',
    },
    wide: { flexDirection: 'row', gap: space.xl },
    side: { flex: 1, justifyContent: 'center', gap: space.sm },
    stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    burst: {
        ...StyleSheet.absoluteFill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    empty: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: space['2xl'],
        gap: space.lg,
    },
    prompt: { textAlign: 'center' },
    start: {
        borderRadius: radius.full,
        minHeight: layout.hitTarget,
        paddingHorizontal: space.xl,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
    },
});

export { PlayerHome };
