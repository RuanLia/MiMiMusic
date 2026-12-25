import { DrawerActions, useNavigation } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ContentUnavailable } from '@/components/ui/ContentUnavailable';
import { IconButton } from '@/components/ui/IconButton';
import { Tabs } from '@/components/ui/Tabs';
import { Text } from '@/components/ui/Text';
import { useConfig } from '@/core/config';
import { isDownloadSupported, useDownloadedList } from '@/core/download';
import { useHistory } from '@/core/history';
import { useLocalMusicList } from '@/core/localMusic';
import { useLocalPlaylists } from '@/core/playlist';
import { layout, mixSrgb, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { mediaKey } from '@/utils/media';
import { MusicRow } from '@/widgets/MusicRow';
import { showMusicItemOptionsPanel } from '@/widgets/overlays/MusicItemOptionsPanel';
import { ProfileAvatar, ProfileBadge } from '@/widgets/Profile';

import { MinePlaylistHeader, MinePlaylistRow } from './MinePlaylists';

import type { LocalPlaylist } from '@/core/playlist';
import type { MusicItem } from '@/types';

type MineTab = 'playlists' | 'downloads' | 'history' | 'local';
interface MinePageProps {
    onPlay: (
        title: string,
        items: readonly MusicItem[],
        selected?: MusicItem,
    ) => void;
}
interface PanelProps {
    tabBar: ReactElement;
    onPlay: MinePageProps['onPlay'];
}

const tabs: MineTab[] = ['playlists'];
if (isDownloadSupported) tabs.push('downloads');
tabs.push('history');
if (Platform.OS === 'android') tabs.push('local');

function MineProfile() {
    const navigation = useNavigation();
    const colors = useColors();
    const t = useT();
    const displayName = useConfig('app.displayName');
    const recent = useHistory().length;
    const liked = useLocalPlaylists()[0]?.musicCount ?? 0;
    return (
        <LinearGradient
            colors={[
                mixSrgb(colors.background, colors.primary, 0.18),
                colors.background,
                mixSrgb(colors.background, colors.success, 0.24),
            ]}
            start={{ x: 0, y: 0.1 }}
            end={{ x: 1, y: 0 }}
            style={styles.profile}
        >
            <View style={[styles.menu, { backgroundColor: colors.surface }]}>
                <IconButton
                    icon="menu"
                    size="lg"
                    accessibilityLabel={t('home.a11y.openDrawer')}
                    onPress={() =>
                        navigation.dispatch(DrawerActions.openDrawer())
                    }
                />
            </View>
            <ProfileAvatar large />
            <View style={styles.nameRow}>
                <Text
                    size="2xl"
                    weight="bold"
                    numberOfLines={1}
                    style={styles.name}
                >
                    {displayName}
                </Text>
                <ProfileBadge />
            </View>
            <Text size="sm" color="textSecondary">
                {t('home.mine.stats', {
                    recent: t('media.songCount', { count: recent }),
                    liked: t('media.songCount', { count: liked }),
                })}
            </Text>
        </LinearGradient>
    );
}

// 头像随列表滚动，仅 Tab 吸顶。控制行单独分池，不为歌曲列表逐项构造包装对象。
const stickyTabs = [0];
function MineList<T extends LocalPlaylist | MusicItem>({
    tabBar,
    actions,
    items,
    rowKey,
    renderRow,
}: {
    tabBar: ReactElement;
    actions: ReactElement;
    items: readonly T[];
    rowKey: (item: T) => string;
    renderRow: (item: T, index: number) => ReactElement;
}) {
    const rows = useMemo(
        () => ['tabs' as const, 'actions' as const, ...items],
        [items],
    );
    const renderItem = useCallback(
        ({ item, index }: { item: T | 'tabs' | 'actions'; index: number }) => {
            if (item === 'tabs') return tabBar;
            if (item === 'actions') return actions;
            return renderRow(item, index - 2);
        },
        [actions, renderRow, tabBar],
    );
    return (
        <FlashList
            data={rows}
            ListHeaderComponent={MineProfile}
            stickyHeaderIndices={stickyTabs}
            getItemType={item => (typeof item === 'string' ? item : 'row')}
            keyExtractor={item =>
                typeof item === 'string' ? item : `row:${rowKey(item)}`
            }
            renderItem={renderItem}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        />
    );
}

function Playlists({ tabBar, onPlay }: PanelProps) {
    const playlists = useLocalPlaylists();
    // core 保证「我喜欢」固定居首，和本地音乐、导入入口一并放在自建歌单上方。
    const custom = useMemo(() => playlists.slice(1), [playlists]);
    return (
        <MineList
            tabBar={tabBar}
            items={custom}
            actions={
                <MinePlaylistHeader
                    favorite={playlists[0]}
                    empty={!custom.length}
                    onPlay={onPlay}
                />
            }
            rowKey={item => item.id}
            renderRow={item => <MinePlaylistRow item={item} onPlay={onPlay} />}
        />
    );
}

const sources = {
    downloads: {
        kind: 'downloaded',
        route: 'DownloadManager',
        manage: 'downloadManager.title',
        empty: 'downloadManager.empty.completed',
        icon: 'download',
    },
    history: {
        kind: 'history',
        route: 'History',
        manage: 'home.mine.manageHistory',
        empty: 'history.empty',
        icon: 'history',
    },
    local: {
        kind: 'localLibrary',
        route: 'LocalMusic',
        manage: 'home.mine.manageLocal',
        empty: 'home.mine.noLocal',
        icon: 'folder-open',
    },
} as const;

function Songs({
    tab,
    items,
    tabBar,
    onPlay,
}: {
    onPlay: MinePageProps['onPlay'];
    tab: keyof typeof sources;
    items: readonly MusicItem[];
    tabBar: ReactElement;
}) {
    const navigation = useNavigation();
    const t = useT();
    const source = sources[tab];
    const title =
        tab === 'local' ? t('localMusic.title') : t(`home.mine.${tab}`);
    const manage = () => navigation.navigate(source.route);
    const play = useCallback(
        (selected: MusicItem) => onPlay(title, items, selected),
        [items, onPlay, title],
    );
    const more = useCallback(
        (item: MusicItem) => {
            showMusicItemOptionsPanel({ item, source: { kind: source.kind } });
        },
        [source],
    );
    const actions = items.length ? (
        <View style={styles.toolbar}>
            <Button
                icon="play"
                variant="ghost"
                size="sm"
                style={styles.action}
                onPress={() => onPlay(title, items)}
            >
                {`${t('playAllBar.playAll')} · ${t('media.songCount', {
                    count: items.length,
                })}`}
            </Button>
            <Button
                variant="ghost"
                size="sm"
                tone="neutral"
                style={styles.action}
                accessibilityLabel={t(source.manage)}
                onPress={manage}
            >
                {t('home.mine.manage')}
            </Button>
        </View>
    ) : (
        <ContentUnavailable
            icon={source.icon}
            title={t(source.empty)}
            description={
                tab === 'local' ? t('home.mine.localGuide') : undefined
            }
            action={{ label: t(source.manage), onPress: manage }}
            style={styles.empty}
        />
    );
    return (
        <MineList<MusicItem>
            tabBar={tabBar}
            items={items}
            actions={actions}
            rowKey={mediaKey}
            renderRow={(item, index) => (
                <MusicRow
                    item={item}
                    position={index + 1}
                    onPress={play}
                    onMore={more}
                />
            )}
        />
    );
}

// 仅订阅当前面板：本地库和已下载列表在 hook 内读取、排序。
function Downloads(props: PanelProps) {
    const downloads = useDownloadedList();
    const items = useMemo(
        () => downloads.map(entry => entry.item as MusicItem),
        [downloads],
    );
    return <Songs {...props} tab="downloads" items={items} />;
}

function Local(props: PanelProps) {
    const items = useLocalMusicList();
    return <Songs {...props} tab="local" items={items} />;
}

function History(props: PanelProps) {
    const items = useHistory();
    return <Songs {...props} tab="history" items={items} />;
}

const panels = {
    playlists: Playlists,
    downloads: Downloads,
    local: Local,
    history: History,
};

function MinePage({ onPlay }: MinePageProps) {
    const [tab, setTab] = useState<MineTab>('playlists');
    const t = useT();
    const colors = useColors();
    const Panel = panels[tab];
    const tabBar = (
        <View style={{ backgroundColor: colors.overlaySurface }}>
            <Tabs<MineTab>
                value={tab}
                onChange={setTab}
                items={tabs.map(key => ({ key, label: t(`home.mine.${key}`) }))}
            />
        </View>
    );
    return (
        <View style={styles.page}>
            <Panel onPlay={onPlay} tabBar={tabBar} />
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        width: '100%',
        maxWidth: layout.listMaxWidth,
        alignSelf: 'center',
    },
    content: { paddingBottom: space.xl },
    profile: {
        paddingHorizontal: space.xl,
        paddingTop: layout.appBarHeight + space.sm,
        paddingBottom: space.xl,
        alignItems: 'flex-start',
        gap: space.sm,
    },
    menu: {
        position: 'absolute',
        right: layout.screenGutter,
        top: space.md,
        borderRadius: radius.full,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        marginTop: space.sm,
    },
    name: { flexShrink: 1 },
    toolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: layout.screenGutter,
        minHeight: layout.listRowMinHeight,
    },
    action: { paddingHorizontal: 0 },
    empty: { flex: 0, paddingVertical: space['3xl'] },
});

export { MinePage };
