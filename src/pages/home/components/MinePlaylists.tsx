import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, View } from 'react-native';

import { showToast } from '@/components/overlay';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ListItem } from '@/components/ui/ListItem';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { localMusic } from '@/core/localMusic';
import { LOCAL_PLAYLIST_TITLE_MAX_LENGTH, playlist } from '@/core/playlist';
import { layout, mixSrgb, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { promptImportMediaFromPlugins } from '@/widgets/overlays/importMedia';
import { showTextPromptPanel } from '@/widgets/overlays/TextPromptPanel';

import type { LocalPlaylist } from '@/core/playlist';
import type { MusicItem } from '@/types';

type PlayPlaylist = (title: string, items: readonly MusicItem[]) => void;

function importPlaylist() {
    promptImportMediaFromPlugins('playlist');
}

function PlaylistActions() {
    const t = useT();
    const navigation = useNavigation();
    function create() {
        showTextPromptPanel<string>({
            title: t('home.playlists.createPlaylist'),
            placeholder: t('home.playlists.playlistName'),
            maxLength: LOCAL_PLAYLIST_TITLE_MAX_LENGTH,
            onSubmit: async name => {
                try {
                    const id = await playlist.createLocalPlaylist({
                        title: name.trim(),
                    });
                    return { ok: true, result: id };
                } catch {
                    showToast(t('feedback.operationFailed'), { type: 'error' });
                    return { ok: false };
                }
            },
        });
    }
    return (
        <View style={styles.actions}>
            <Text
                color="textSecondary"
                style={styles.heading}
                numberOfLines={1}
            >
                {t('home.mine.created')}
            </Text>
            <Button
                icon="download"
                variant="ghost"
                tone="neutral"
                size="sm"
                accessibilityLabel={t('importMedia.playlist')}
                style={styles.button}
                onPress={importPlaylist}
            >
                {t('home.mine.import')}
            </Button>
            <Button
                icon="plus"
                variant="ghost"
                tone="neutral"
                size="sm"
                accessibilityLabel={t('home.a11y.createPlaylist')}
                style={styles.button}
                onPress={create}
            >
                {t('home.mine.create')}
            </Button>
            <Button
                variant="ghost"
                size="sm"
                accessibilityLabel={t('home.mine.managePlaylists')}
                style={styles.button}
                onPress={() => navigation.navigate('Library')}
            >
                {t('home.mine.manage')}
            </Button>
        </View>
    );
}

function PlaylistIcon({
    name,
}: {
    name: 'heart-filled' | 'folder-open' | 'download';
}) {
    const colors = useColors();
    const accent =
        name === 'heart-filled'
            ? colors.primary
            : name === 'folder-open'
            ? colors.success
            : colors.info;
    return (
        <LinearGradient
            colors={[
                mixSrgb(accent, colors.coverVeil, 0.16),
                mixSrgb(accent, colors.coverVeil, 0.6),
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.icon}
        >
            <Icon name={name} color="coverText" size="lg" />
        </LinearGradient>
    );
}

function PlaylistEntry({
    item,
    title,
    subtitle,
    onPress,
    onDetails,
}: {
    item?: LocalPlaylist;
    title: string;
    subtitle: string;
    onPress: () => void;
    onDetails?: () => void;
}) {
    const t = useT();
    return (
        <ListItem
            onPress={onPress}
            accessibilityLabel={`${title}，${subtitle}`}
            leading={
                item && (item.artwork || item.kind !== 'favorite') ? (
                    <MediaCover
                        source={item.artwork}
                        size={layout.listRowMinHeight}
                        radius={radius.lg}
                        fallbackIcon={
                            item.kind === 'favorite' ? 'heart' : 'list-music'
                        }
                    />
                ) : (
                    <PlaylistIcon
                        name={
                            item
                                ? 'heart-filled'
                                : onDetails
                                ? 'folder-open'
                                : 'download'
                        }
                    />
                )
            }
            title={
                <Text size="md" weight="medium" numberOfLines={1}>
                    {title}
                </Text>
            }
            subtitle={
                <Text size="sm" color="textSecondary" numberOfLines={1}>
                    {subtitle}
                </Text>
            }
            trailing={
                onDetails ? (
                    <Button
                        variant="ghost"
                        size="sm"
                        style={styles.button}
                        onPress={onDetails}
                        accessibilityLabel={`${title} · ${t(
                            'home.mine.details',
                        )}`}
                    >
                        {t('home.mine.details')}
                    </Button>
                ) : undefined
            }
        />
    );
}

function MinePlaylistRow({
    item,
    onPlay,
}: {
    item: LocalPlaylist;
    onPlay: PlayPlaylist;
}) {
    const t = useT();
    const navigation = useNavigation();
    const title =
        item.kind === 'favorite'
            ? t('home.mine.liked')
            : item.title.trim() || t('media.unknownTitle');
    const details = () =>
        navigation.navigate('PlaylistDetail', { id: item.id });
    async function play() {
        // 摘要不带歌曲，点击才按歌单自身排序加载完整队列。
        let detail;
        try {
            detail = await playlist.loadLocalPlaylist(item.id);
        } catch {
            showToast(t('feedback.loadFailed'), { type: 'error' });
            return;
        }
        if (!detail) {
            showToast(t('playlistDetail.notFound'), { type: 'error' });
        } else if (!detail.musicList.length) {
            details();
        } else {
            onPlay(title, detail.musicList);
        }
    }
    return (
        <PlaylistEntry
            item={item}
            title={title}
            subtitle={t('media.songCount', { count: item.musicCount })}
            onPress={item.musicCount ? play : details}
            onDetails={details}
        />
    );
}

function MinePlaylistHeader({
    favorite,
    empty,
    onPlay,
}: {
    favorite?: LocalPlaylist;
    empty: boolean;
    onPlay: PlayPlaylist;
}) {
    const navigation = useNavigation();
    const t = useT();
    const openLocal = () => navigation.navigate('LocalMusic');
    const localTitle = t('localMusic.title');
    function playLocal() {
        const items = localMusic.getMusicList();
        if (items.length) onPlay(localTitle, items);
        else openLocal();
    }
    return (
        <View>
            <PlaylistActions />
            {favorite ? (
                <MinePlaylistRow item={favorite} onPlay={onPlay} />
            ) : null}
            {Platform.OS === 'android' ? (
                <PlaylistEntry
                    title={localTitle}
                    subtitle={t('home.mine.localHint')}
                    onPress={playLocal}
                    onDetails={openLocal}
                />
            ) : null}
            <PlaylistEntry
                title={t('home.mine.importPlaylist')}
                subtitle={t('home.mine.importHint')}
                onPress={importPlaylist}
            />
            {empty ? (
                <Text size="sm" color="textSecondary" style={styles.empty}>
                    {t('home.mine.noPlaylists')}
                </Text>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        paddingHorizontal: layout.screenGutter,
        minHeight: layout.listRowMinHeight,
    },
    heading: { flex: 1 },
    button: { paddingHorizontal: space.xs, minWidth: layout.hitTarget },
    icon: {
        width: layout.listRowMinHeight,
        height: layout.listRowMinHeight,
        borderRadius: radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    empty: { paddingVertical: space.xl, textAlign: 'center' },
});

export { MinePlaylistHeader, MinePlaylistRow };
