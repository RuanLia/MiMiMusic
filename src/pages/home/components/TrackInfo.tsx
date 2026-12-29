import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, View } from 'react-native';

import { showToast } from '@/components/overlay';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { localMusic, useLocalCollections } from '@/core/localMusic';
import { player, RepeatMode, useRepeatMode } from '@/core/player';
import { playlist, useIsFavorite } from '@/core/playlist';
import { usePlugin } from '@/core/plugin';
import { editorial, layout, opacity, space } from '@/design';
import { useT } from '@/i18n';
import { stash } from '@/infra/stash';
import { isLocalPlatform, isSameMediaRef } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';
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
    source,
}: {
    item: MusicItem;
    compact: boolean;
    source?: string;
}) {
    const t = useT();
    return (
        <View style={source && !compact ? styles.playerInfo : styles.info}>
            <View style={styles.columns}>
                <View style={styles.credits}>
                    <Text
                        size="editorialKicker"
                        color="textSecondary"
                        style={source ? styles.label : undefined}
                    >
                        {t('home.editorial.artist')}
                    </Text>
                    {isLocalPlatform(item.platform) ? (
                        <LocalCredits item={item} />
                    ) : (
                        <PluginCredits item={item} />
                    )}
                </View>
                {source ? (
                    <View style={styles.credits}>
                        <Text
                            size="editorialKicker"
                            color="textSecondary"
                            style={styles.label}
                        >
                            {t('home.editorial.source')}
                        </Text>
                        <Text
                            weight="medium"
                            color="coverText"
                            numberOfLines={1}
                        >
                            {source}
                        </Text>
                    </View>
                ) : null}
            </View>
            <Actions item={item} compact={compact} />
        </View>
    );
}
const styles = StyleSheet.create({
    info: { gap: space.md },
    playerInfo: { gap: editorial.actionGap },
    columns: { flexDirection: 'row', gap: editorial.metaColumnGap },
    label: { letterSpacing: editorial.kickerTracking },
    credits: { flex: 1, minWidth: 0, gap: space.xs },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    shrink: { flexShrink: 1 },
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
