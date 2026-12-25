import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, View } from 'react-native';

import { showToast } from '@/components/overlay';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useAudioEffectAvailable } from '@/core/audioEffect';
import { localMusic, useLocalCollections } from '@/core/localMusic';
import {
    player,
    RepeatMode,
    usePreferredQuality,
    useRepeatMode,
} from '@/core/player';
import { playlist, useIsFavorite } from '@/core/playlist';
import { usePlugin } from '@/core/plugin';
import {
    borderWidth,
    layout,
    opacity,
    radius,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';
import { stash } from '@/infra/stash';
import { isLocalPlatform, isSameMediaRef } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';
import { useOpenAudioEffect } from '@/widgets/hooks/useOpenAudioEffect';
import { showMusicItemOptionsPanel } from '@/widgets/overlays/MusicItemOptionsPanel';
import { showPlayQueuePanel } from '@/widgets/overlays/PlayQueuePanel';

import type { IconName } from '@/components/ui/icons.generated';
import type { MusicItem } from '@/types';

function Credits({
    item,
    artistLink,
    albumLink,
}: {
    item: MusicItem;
    artistLink?: () => void;
    albumLink?: () => void;
}) {
    const t = useT();
    const artist = firstNonBlank(item.artist);
    const album = firstNonBlank(item.album);
    return (
        <View style={styles.row}>
            <Text
                numberOfLines={1}
                style={styles.shrink}
                weight="medium"
                color="coverText"
                accessibilityRole={artistLink ? 'link' : undefined}
                onPress={artistLink}
            >
                {artist ?? t('media.unknownArtist')}
            </Text>
            {album ? (
                <>
                    <Text color="coverTextSecondary">·</Text>
                    <Text
                        numberOfLines={1}
                        style={styles.shrink}
                        color="coverTextSecondary"
                        accessibilityRole={albumLink ? 'link' : undefined}
                        onPress={albumLink}
                    >
                        {album}
                    </Text>
                </>
            ) : null}
        </View>
    );
}

function LocalCredits({ item }: { item: MusicItem }) {
    const nav = useNavigation();
    const albums = useLocalCollections('albums');
    const belongs = (view: 'artists' | 'albums', key: string) =>
        localMusic
            .getCollectionMusic(view, key)
            .some(m => isSameMediaRef(m, item));
    const artist = firstNonBlank(item.artist);
    const album =
        firstNonBlank(item.album) &&
        albums.find(a => a.album === item.album && belongs('albums', a.key));
    return (
        <Credits
            item={item}
            artistLink={
                artist && belongs('artists', item.artist)
                    ? () =>
                          nav.navigate('LocalCollectionDetail', {
                              view: 'artists',
                              collectionKey: item.artist,
                              title: artist,
                          })
                    : undefined
            }
            albumLink={
                album
                    ? () =>
                          nav.navigate('LocalCollectionDetail', {
                              view: 'albums',
                              collectionKey: album.key,
                              title: album.album,
                          })
                    : undefined
            }
        />
    );
}

function detailId(value: unknown) {
    return typeof value === 'number' && Number.isFinite(value)
        ? String(value)
        : firstNonBlank(value);
}

function PluginCredits({ item }: { item: MusicItem }) {
    const nav = useNavigation();
    const plugin = usePlugin(item.platform);
    const artistId = detailId(item.artistId);
    const albumId = detailId(item.albumId);
    const { platform, artist, album } = item;
    return (
        <Credits
            item={item}
            artistLink={
                artistId &&
                firstNonBlank(artist) &&
                plugin?.supportedMethods.has('getArtistWorks')
                    ? () =>
                          nav.navigate('ArtistDetail', {
                              ticket: stash({
                                  platform,
                                  id: artistId,
                                  name: artist,
                              }),
                          })
                    : undefined
            }
            albumLink={
                albumId && plugin?.supportedMethods.has('getAlbumInfo')
                    ? () =>
                          nav.navigate('PluginAlbumDetail', {
                              ticket: stash({
                                  platform,
                                  id: albumId,
                                  title: album,
                                  artist,
                              }),
                          })
                    : undefined
            }
        />
    );
}

const modes = {
    [RepeatMode.Queue]: { icon: 'repeat', key: 'queue' },
    [RepeatMode.Shuffle]: { icon: 'shuffle', key: 'shuffle' },
    [RepeatMode.Single]: { icon: 'repeat-1', key: 'loop' },
} as const;

function Actions({ item, compact }: { item: MusicItem; compact: boolean }) {
    const t = useT();
    const favorite = useIsFavorite(item);
    const mode = modes[useRepeatMode()];
    const button = (
        icon: IconName,
        label: string,
        action: () => void,
        description = label,
        selected?: boolean,
    ) => (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={description}
            accessibilityState={{ selected }}
            onPress={action}
            style={({ pressed }) => [
                styles.action,
                pressed ? styles.pressed : null,
            ]}
        >
            <Icon
                name={icon}
                size={compact ? 'md' : 'xl'}
                color={selected ? 'danger' : 'coverText'}
            />
            <Text
                size="xs"
                color={selected ? 'danger' : 'coverText'}
                numberOfLines={1}
                adjustsFontSizeToFit
            >
                {label}
            </Text>
        </Pressable>
    );
    return (
        <View style={styles.actions}>
            {button(
                favorite ? 'heart-filled' : 'heart',
                t('home.feed.like'),
                () =>
                    playlist.toggleFavorite(item).catch(() =>
                        showToast(t('feedback.operationFailed'), {
                            type: 'error',
                        }),
                    ),
                t('home.feed.like'),
                favorite,
            )}
            {button(
                mode.icon,
                t(`home.mode.${mode.key}`),
                () => player.toggleRepeatMode().catch(() => {}),
                t(`media.repeatMode.${mode.key}`),
            )}
            {button(
                'list-music',
                t('home.mode.list'),
                () => showPlayQueuePanel(),
                t('musicDetail.a11y.queue'),
            )}
            {button('ellipsis-vertical', t('common.more'), () =>
                showMusicItemOptionsPanel({
                    item,
                    source: { kind: 'generic' },
                    nowPlaying: true,
                }),
            )}
        </View>
    );
}

function TrackInfo({
    item,
    compact,
    queueName,
    showHint,
}: {
    item: MusicItem;
    compact: boolean;
    queueName?: string;
    showHint: boolean;
}) {
    const colors = useColors();
    const t = useT();
    const local = isLocalPlatform(item.platform);
    const quality = usePreferredQuality();
    const effects = useAudioEffectAvailable();
    const openEffects = useOpenAudioEffect();
    const tag = [styles.tag, { backgroundColor: colors.coverBorder }];
    return (
        <View style={compact ? styles.short : styles.info}>
            <View style={styles.row}>
                <Text
                    color="coverTextSecondary"
                    size="xs"
                    numberOfLines={1}
                    style={styles.queue}
                >
                    {queueName
                        ? t('home.feed.queueName', { name: queueName })
                        : t('musicDetail.a11y.queue')}
                </Text>
                {showHint ? (
                    <View style={styles.row} pointerEvents="none">
                        <Icon
                            name="chevron-up"
                            size="sm"
                            color="coverTextSecondary"
                        />
                        <Text size="xs" color="coverTextSecondary">
                            {t('home.feed.swipe')}
                        </Text>
                    </View>
                ) : null}
            </View>
            <View style={styles.row}>
                <Text
                    size={compact ? 'xl' : '2xl'}
                    lineHeight="tight"
                    weight="bold"
                    color="coverText"
                    style={styles.shrink}
                    numberOfLines={1}
                >
                    {firstNonBlank(item.title) ?? t('media.unknownTitle')}
                </Text>
                {!local ? (
                    <Text size="xs" color="coverText" style={tag}>
                        {t(`media.quality.${quality}`)}
                    </Text>
                ) : null}
                {effects ? (
                    <Pressable
                        accessibilityRole="button"
                        hitSlop={space.sm}
                        style={tag}
                        onPress={openEffects}
                    >
                        <Text size="xs" color="coverText">
                            {t('musicDetail.tools.audioEffect')}
                        </Text>
                    </Pressable>
                ) : null}
            </View>
            <View style={styles.row}>
                <View style={styles.shrink}>
                    {local ? (
                        <LocalCredits item={item} />
                    ) : (
                        <PluginCredits item={item} />
                    )}
                </View>
                <View
                    style={[styles.source, { borderColor: colors.coverBorder }]}
                >
                    <View
                        style={[
                            styles.dot,
                            { backgroundColor: colors.coverAccent },
                        ]}
                    />
                    <Text
                        size="xs"
                        color="coverTextSecondary"
                        numberOfLines={1}
                        style={styles.shrink}
                    >
                        {local ? t('home.feed.local') : item.platform}
                    </Text>
                </View>
            </View>
            <Actions item={item} compact={compact} />
        </View>
    );
}
const styles = StyleSheet.create({
    info: { gap: space.sm },
    short: { gap: space.xs },
    queue: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    tag: {
        paddingHorizontal: space.sm,
        paddingVertical: space.xs,
        borderRadius: radius.sm,
    },
    shrink: { flexShrink: 1 },
    source: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        paddingHorizontal: space.sm,
        borderWidth: borderWidth.hairline,
        borderRadius: radius.full,
        maxWidth: '38%',
    },
    dot: { width: space.xs, height: space.xs, borderRadius: radius.full },
    actions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    action: {
        width: layout.listRowMinHeight,
        minHeight: layout.hitTarget,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.xs,
    },
    pressed: { opacity: opacity.pressed },
});
export { TrackInfo };
