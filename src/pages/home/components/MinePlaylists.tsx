import { useNavigation } from '@react-navigation/native';
import { StyleSheet, View } from 'react-native';

import { showToast } from '@/components/overlay';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ListItem } from '@/components/ui/ListItem';
import { Text } from '@/components/ui/Text';
import { LOCAL_PLAYLIST_TITLE_MAX_LENGTH, playlist } from '@/core/playlist';
import { editorial, layout, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { promptImportMediaFromPlugins } from '@/widgets/overlays/importMedia';
import { showTextPromptPanel } from '@/widgets/overlays/TextPromptPanel';

import type { LocalPlaylist } from '@/core/playlist';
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
                size="sm"
            >
                {t('home.mine.created')}
            </Text>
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

function PlaylistEntry({
    position,
    title,
    subtitle,
    onPress,
}: {
    position: number;
    title: string;
    subtitle: string;
    onPress: () => void;
}) {
    const colors = useColors();
    return (
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <ListItem
                onPress={onPress}
                accessibilityLabel={`${title}，${subtitle}`}
                leading={
                    <Text
                        font="editorial"
                        weight="black"
                        color="textSecondary"
                        style={styles.number}
                    >
                        {String(position).padStart(2, '0')}
                    </Text>
                }
                title={
                    <Text
                        size="editorialBody"
                        weight="medium"
                        numberOfLines={1}
                    >
                        {title}
                    </Text>
                }
                subtitle={
                    <Text size="xs" color="textSecondary" numberOfLines={1}>
                        {subtitle}
                    </Text>
                }
                trailing={
                    <Icon
                        name="chevron-right"
                        color="textSecondary"
                        size="sm"
                    />
                }
                trailingInline
            />
        </View>
    );
}

function MinePlaylistRow({
    item,
    position = 1,
}: {
    item: LocalPlaylist;
    position?: number;
}) {
    const t = useT();
    const navigation = useNavigation();
    const title =
        item.kind === 'favorite'
            ? t('home.mine.liked')
            : item.title.trim() || t('media.unknownTitle');
    return (
        <PlaylistEntry
            position={position}
            title={title}
            subtitle={t('media.songCount', { count: item.musicCount })}
            onPress={() =>
                navigation.navigate('PlaylistDetail', { id: item.id })
            }
        />
    );
}

function MineImportRow({ position }: { position: number }) {
    const t = useT();
    return (
        <PlaylistEntry
            position={position}
            title={t('home.mine.importPlaylist')}
            subtitle={t('home.mine.importHint')}
            onPress={() => promptImportMediaFromPlugins('playlist')}
        />
    );
}

function MinePlaylistHeader({
    favorite,
    empty,
}: {
    favorite?: LocalPlaylist;
    empty: boolean;
}) {
    const t = useT();
    return (
        <View>
            <PlaylistActions />
            {favorite ? <MinePlaylistRow item={favorite} position={1} /> : null}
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
        paddingHorizontal: editorial.gutter,
        minHeight: layout.listRowMinHeight,
    },
    heading: { flex: 1, minWidth: 0 },
    button: { paddingHorizontal: space.xs, minWidth: layout.hitTarget },
    row: {
        marginHorizontal: editorial.gutter - layout.screenGutter,
        borderBottomWidth: editorial.rule,
    },
    number: { width: editorial.rowNumberWidth },
    empty: { paddingVertical: space.xl, textAlign: 'center' },
});
export { MinePlaylistHeader, MinePlaylistRow, MineImportRow };
