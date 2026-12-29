import { DrawerActions, useNavigation } from '@react-navigation/native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { MediaCover } from '@/components/ui/MediaCover';
import { Spinner } from '@/components/ui/Spinner';
import { Text } from '@/components/ui/Text';
import { editorial, layout, opacity, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { stash } from '@/infra/stash';
import { mediaKey } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';

import {
    useDiscoverPlayback,
    type DiscoverPlay,
} from '../hooks/useDiscoverPlayback';
import { useDiscoverSources } from '../hooks/useDiscoverSources';

import type { DiscoverEntry } from '../lib/discover';

function DiscoverPage({ onPlay }: { onPlay: DiscoverPlay }) {
    const navigation = useNavigation();
    const t = useT();
    const colors = useColors();
    const { playlists, charts } = useDiscoverSources();
    const playback = useDiscoverPlayback(onPlay);
    const search = () => {
        playback.cancel();
        navigation.navigate('SearchPage');
    };

    return (
        <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        >
            <View style={[styles.header, { borderBottomColor: colors.text }]}>
                <IconButton
                    icon="menu"
                    size="lg"
                    edgeAlign="start"
                    accessibilityLabel={t('home.a11y.openDrawer')}
                    onPress={() => {
                        playback.cancel();
                        navigation.dispatch(DrawerActions.openDrawer());
                    }}
                />
                <Text
                    font="editorial"
                    size="sm"
                    weight="black"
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
                    {t('home.editorial.discoverIssue')}
                </Text>
                <IconButton
                    icon="search"
                    size="lg"
                    edgeAlign="end"
                    accessibilityLabel={t('home.searchPrompt')}
                    onPress={search}
                />
            </View>
            <Text
                accessibilityRole="header"
                font="editorial"
                size="editorialName"
                weight="black"
                lineHeight="display"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={editorial.nameMinScale}
                style={styles.title}
            >
                {t('home.nav.discover')}
            </Text>
            <Pressable
                accessibilityRole="button"
                onPress={search}
                style={({ pressed }) => [
                    styles.search,
                    { borderColor: colors.coverBorder },
                    pressed && styles.pressed,
                ]}
            >
                <Icon name="search" color="text" size="md" />
                <Text
                    size="editorialCaption"
                    color="textSecondary"
                    style={styles.fill}
                >
                    {t('home.discovery.search')}
                </Text>
            </Pressable>
            <DiscoverSection
                kind="playlist"
                source={playlists}
                playback={playback}
            />
            <DiscoverSection kind="chart" source={charts} playback={playback} />
        </ScrollView>
    );
}

function DiscoverSection({
    kind,
    source,
    playback,
}: {
    kind: DiscoverEntry['kind'];
    source: ReturnType<typeof useDiscoverSources>['playlists'];
    playback: ReturnType<typeof useDiscoverPlayback>;
}) {
    const t = useT();
    const navigation = useNavigation();
    const colors = useColors();
    const grid = kind === 'playlist';
    const title = grid
        ? t('home.discovery.playlists')
        : t('home.discovery.charts');
    const { entries, loading, failed, hasSource } = source;
    const showAll = () => {
        playback.cancel();
        if (grid) {
            navigation.navigate('RecommendPlaylists');
        } else {
            navigation.navigate('TopList');
        }
    };
    return (
        <View style={styles.section}>
            <Pressable
                accessibilityRole="button"
                onPress={showAll}
                style={({ pressed }) => [
                    styles.heading,
                    pressed && styles.pressed,
                ]}
            >
                <Text
                    size="editorialKicker"
                    weight="bold"
                    color="textSecondary"
                    style={styles.number}
                >
                    {grid ? '01' : '02'}
                </Text>
                <Text
                    font="editorial"
                    size="editorialHeading"
                    weight="black"
                    style={styles.sectionTitle}
                >
                    {title}
                </Text>
                <View
                    style={[
                        styles.rule,
                        { backgroundColor: colors.coverBorder },
                    ]}
                />
                <Text size="xs" color="primary" weight="medium">
                    {t('home.discovery.seeAll')}
                </Text>
                <Icon name="chevron-right" size="sm" color="textSecondary" />
            </Pressable>
            {entries.length > 0 ? (
                <>
                    <Text
                        size="sm"
                        color="textSecondary"
                        lineHeight="normal"
                        style={styles.hint}
                    >
                        {grid
                            ? t('home.discovery.playlistsHint')
                            : t('home.discovery.chartsHint')}
                    </Text>
                    <View style={grid ? styles.grid : undefined}>
                        {entries.map((entry, index) => (
                            <DiscoverCard
                                key={mediaKey(entry.item)}
                                entry={entry}
                                rank={index + 1}
                                playback={playback}
                            />
                        ))}
                    </View>
                </>
            ) : loading ? (
                <View style={styles.loading}>
                    <Spinner size="md" color="primary" />
                    <Text color="textSecondary">{t('common.loading')}</Text>
                </View>
            ) : failed ? (
                <Pressable
                    accessibilityRole="button"
                    onPress={source.retry}
                    style={styles.loading}
                >
                    <Text color="textSecondary">
                        {t('feedback.loadFailed')}
                    </Text>
                    <Text color="primary">{t('common.retry')}</Text>
                </Pressable>
            ) : (
                <Text size="sm" lineHeight="relaxed" color="textSecondary">
                    {hasSource
                        ? t('home.discovery.empty')
                        : t('home.discovery.noSource')}
                </Text>
            )}
        </View>
    );
}

function DiscoverCard({
    entry,
    rank,
    playback,
}: {
    entry: DiscoverEntry;
    rank: number;
    playback: ReturnType<typeof useDiscoverPlayback>;
}) {
    const { item, kind } = entry;
    const playlist = kind === 'playlist';
    const navigation = useNavigation();
    const colors = useColors();
    const t = useT();
    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    const meta =
        typeof item.worksNum === 'number' && item.worksNum > 0
            ? t('media.songCount', { count: item.worksNum })
            : firstNonBlank(item.description);
    const busy = playback.pending === `${kind}:${mediaKey(item)}`;
    const details = () => {
        playback.cancel();
        const ticket = stash(item);
        if (playlist) {
            navigation.navigate('PluginPlaylistDetail', { ticket });
        } else {
            navigation.navigate('TopListDetail', { ticket });
        }
    };
    return (
        <View
            style={
                playlist
                    ? styles.cell
                    : [styles.chart, { borderBottomColor: colors.border }]
            }
        >
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('common.play')} ${title} · ${
                    item.platform
                }`}
                accessibilityState={{ busy }}
                disabled={busy}
                onPress={() => playback.play(entry)}
                style={({ pressed }) => [
                    playlist ? styles.card : styles.chartMain,
                    pressed && styles.pressed,
                ]}
            >
                {playlist ? (
                    <View
                        style={[
                            styles.artwork,
                            { borderColor: colors.surface },
                        ]}
                    >
                        <MediaCover
                            source={firstNonBlank(item.artwork, item.coverImg)}
                            fallbackIcon="list-music"
                            radius={radius.none}
                        />
                        <View
                            style={[
                                styles.badge,
                                { backgroundColor: colors.surface },
                            ]}
                        >
                            {busy ? (
                                <Spinner color="coverText" size="sm" />
                            ) : (
                                <Icon name="play" color="coverText" size="sm" />
                            )}
                        </View>
                    </View>
                ) : (
                    <Text
                        font="editorial"
                        size="2xl"
                        color="primary"
                        weight="black"
                        style={styles.rank}
                    >
                        {String(rank).padStart(2, '0')}
                    </Text>
                )}
                <View style={playlist ? styles.caption : styles.fill}>
                    <Text
                        font="editorial"
                        size="editorialBody"
                        weight="bold"
                        numberOfLines={playlist ? 2 : 1}
                    >
                        {title}
                    </Text>
                    <Text
                        size="xs"
                        color="textSecondary"
                        numberOfLines={1}
                        style={styles.meta}
                    >
                        {item.platform}
                        {meta ? ` · ${meta}` : null}
                    </Text>
                </View>
                {!playlist ? (
                    busy ? (
                        <Spinner size="sm" color="primary" />
                    ) : (
                        <Text size="sm" color="textSecondary">
                            {t('common.play')}
                        </Text>
                    )
                ) : null}
            </Pressable>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${title} · ${t('home.discovery.details')}`}
                onPress={details}
                style={({ pressed }) => [
                    styles.details,
                    playlist && styles.cardDetails,
                    pressed && styles.pressed,
                ]}
            >
                <Text size="xs" color="primary">
                    {t('home.discovery.details')}
                </Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    content: {
        width: '100%',
        maxWidth: layout.listContentMaxWidth,
        alignSelf: 'center',
        paddingHorizontal: editorial.gutter,
        paddingBottom: space.xl,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: layout.appBarHeight,
        gap: space.sm,
        borderBottomWidth: editorial.heavyRule,
    },
    brand: { flex: 1, letterSpacing: editorial.kickerTracking },
    issue: { maxWidth: '46%', letterSpacing: editorial.issueTracking },
    title: {
        marginTop: space.lg,
        marginBottom: space.md,
        letterSpacing: editorial.nameTracking,
    },
    fill: { flex: 1, minWidth: 0 },
    search: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: layout.controlHeight.lg,
        gap: space.sm,
        borderTopWidth: editorial.rule,
        borderBottomWidth: editorial.rule,
        paddingVertical: space.sm,
    },
    section: { marginTop: space.xl },
    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: layout.hitTarget,
        gap: space.xs,
    },
    number: { letterSpacing: editorial.issueTracking, marginRight: space.xs },
    sectionTitle: { flexShrink: 1 },
    rule: { flexGrow: 1, height: editorial.rule, marginHorizontal: space.sm },
    hint: { marginBottom: space.md },
    loading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        minHeight: layout.listRowMinHeight,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -space.sm,
        rowGap: space.lg,
    },
    cell: { width: '50%', paddingHorizontal: space.sm },
    card: { gap: space.sm },
    artwork: {
        width: '100%',
        aspectRatio: editorial.coverAspect,
        borderWidth: editorial.coverBorder,
        borderRadius: editorial.coverRadius,
        overflow: 'hidden',
        justifyContent: 'center',
    },
    badge: {
        position: 'absolute',
        right: space.sm,
        bottom: space.sm,
        padding: space.sm,
        borderRadius: editorial.coverRadius,
    },
    caption: {
        paddingRight: layout.hitTarget,
        minHeight: layout.hitTarget,
        justifyContent: 'center',
    },
    meta: { marginTop: space.xs },
    chart: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        borderBottomWidth: editorial.rule,
    },
    chartMain: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: layout.listRowMinHeight + space.lg,
    },
    rank: { width: editorial.rowNumberWidth, fontVariant: ['tabular-nums'] },
    details: {
        minWidth: layout.hitTarget,
        minHeight: layout.hitTarget,
        justifyContent: 'center',
        alignItems: 'flex-end',
    },
    cardDetails: {
        position: 'absolute',
        right: space.sm,
        bottom: 0,
        width: layout.hitTarget,
    },
    pressed: { opacity: opacity.pressed },
});

export { DiscoverPage };
