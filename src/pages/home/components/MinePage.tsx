import { DrawerActions, useNavigation } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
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
import { editorial, layout, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { mediaKey } from '@/utils/media';
import { MusicRow } from '@/widgets/MusicRow';
import { showMusicItemOptionsPanel } from '@/widgets/overlays/MusicItemOptionsPanel';

import {
    MineImportRow,
    MinePlaylistHeader,
    MinePlaylistRow,
} from './MinePlaylists';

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
    const colors = useColors();
    const t = useT();
    const navigation = useNavigation();
    const displayName = useConfig('app.displayName');
    const recent = useHistory().length;
    const liked = useLocalPlaylists()[0]?.musicCount ?? 0;
    return (
        <View>
            <View style={styles.masthead}>
                <Text
                    font="editorial"
                    size="sm"
                    weight="black"
                    color="primary"
                    numberOfLines={1}
                    style={styles.brand}
                >
                    {t('home.editorial.brand')}
                </Text>
                <Text
                    size="editorialKicker"
                    color="textSecondary"
                    numberOfLines={1}
                    style={styles.issue}
                >
                    {t('home.editorial.libraryIssue')}
                </Text>
                <IconButton
                    icon="menu"
                    accessibilityLabel={t('home.a11y.openDrawer')}
                    onPress={() =>
                        navigation.dispatch(DrawerActions.openDrawer())
                    }
                />
            </View>
            <View style={styles.profile}>
                <Text
                    size="editorialKicker"
                    color="textSecondary"
                    style={styles.kicker}
                >
                    {t('home.editorial.library')}
                </Text>
                <Text
                    font="editorial"
                    size="editorialName"
                    weight="black"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    adjustsFontSizeToFit
                    minimumFontScale={editorial.nameMinScale}
                    lineHeight="display"
                    style={styles.name}
                >
                    {displayName}
                </Text>
                <View style={[styles.stamp, { borderColor: colors.danger }]}>
                    <Text size="editorialKicker" weight="black" color="danger">
                        {t('home.drawer.badge')}
                    </Text>
                </View>
                <View
                    style={[styles.contents, { borderTopColor: colors.text }]}
                >
                    {[
                        [t('home.feed.recent'), recent],
                        [t('home.editorial.liked'), liked],
                    ].map(([label, count]) => (
                        <View key={label} style={styles.contentsRow}>
                            <Text size="editorialCaption">{label}</Text>
                            <View
                                style={[
                                    styles.leader,
                                    { borderBottomColor: colors.coverBorder },
                                ]}
                            />
                            <Text
                                size="editorialCaption"
                                weight="bold"
                                style={styles.count}
                            >
                                {t('media.songCount', { count: Number(count) })}
                            </Text>
                        </View>
                    ))}
                </View>
            </View>
        </View>
    );
}

// 昵称随列表滚动，仅 Tab 吸顶；控制行单独分池。
const stickyTabs = [0];
function MineList<T extends LocalPlaylist | MusicItem>({
    tabBar,
    actions,
    items,
    rowKey,
    renderRow,
    footer,
}: {
    tabBar: ReactElement;
    actions: ReactElement;
    items: readonly T[];
    rowKey: (item: T) => string;
    footer?: ReactElement;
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
            ListFooterComponent={footer}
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

function Playlists({ tabBar }: PanelProps) {
    const playlists = useLocalPlaylists();
    // core 保证「我喜欢」固定居首；本地入口仅留 Tab，导入仅在列表末尾。
    const custom = useMemo(() => playlists.slice(1), [playlists]);
    return (
        <MineList
            tabBar={tabBar}
            items={custom}
            actions={
                <MinePlaylistHeader
                    favorite={playlists[0]}
                    empty={!custom.length}
                />
            }
            rowKey={item => item.id}
            renderRow={(item, index) => (
                <MinePlaylistRow item={item} position={index + 2} />
            )}
            footer={<MineImportRow position={custom.length + 2} />}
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
                items={tabs.map((key, index) => ({
                    key,
                    label: `${String(index + 1).padStart(2, '0')} ${t(
                        `home.mine.${key}`,
                    )}`,
                }))}
                fontSize="sm"
            />
        </View>
    );
    return (
        <View style={[styles.page, { backgroundColor: colors.background }]}>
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
    masthead: {
        minHeight: layout.listRowMinHeight,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        marginHorizontal: editorial.gutter,
        borderBottomWidth: editorial.heavyRule,
    },
    brand: { letterSpacing: editorial.kickerTracking },
    issue: {
        flex: 1,
        textAlign: 'right',
        letterSpacing: editorial.issueTracking,
    },
    profile: {
        paddingHorizontal: editorial.gutter,
        paddingTop: space.md,
        paddingBottom: space.sm,
        gap: space.sm,
    },
    kicker: { letterSpacing: editorial.kickerTracking },
    stamp: {
        alignSelf: 'flex-end',
        transform: [{ rotate: editorial.stampRotation }],
        borderWidth: editorial.heavyRule,
        borderRadius: editorial.stampRadius,
        paddingVertical: space.xs,
        paddingHorizontal: space.sm,
        marginBottom: space.xs,
    },
    name: { minWidth: 0, letterSpacing: editorial.nameTracking },
    contents: { borderTopWidth: editorial.heavyRule, paddingTop: space.xs },
    contentsRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: space.sm,
        paddingVertical: space.xs,
    },
    leader: {
        flex: 1,
        borderBottomWidth: editorial.rule,
        borderStyle: 'dotted',
    },
    count: { fontVariant: ['tabular-nums'] },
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
