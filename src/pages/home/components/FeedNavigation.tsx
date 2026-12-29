import { DrawerActions, useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import {
    PlaybackState,
    player,
    usePlaybackState,
    useQueue,
} from '@/core/player';
import {
    editorial,
    borderWidth,
    iconSize,
    layout,
    opacity,
    radius,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';

type HomeTab = 'discover' | 'music' | 'mine';
const tabs = ['discover', 'music', 'mine'] as const;

function FeedHeader({
    issue,
    search = true,
}: {
    issue?: string;
    search?: boolean;
}) {
    const navigation = useNavigation();
    const colors = useColors();
    const t = useT();
    return (
        <View style={[styles.header, { borderBottomColor: colors.text }]}>
            <IconButton
                icon="menu"
                size="lg"
                tone="coverText"
                accessibilityLabel={t('home.a11y.openDrawer')}
                onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
            />
            <View style={styles.masthead}>
                <Text
                    font="editorial"
                    size="sm"
                    weight="black"
                    numberOfLines={1}
                    style={styles.brand}
                >
                    {t('home.editorial.brand')}
                </Text>
                {issue ? (
                    <Text
                        size="editorialKicker"
                        color="textSecondary"
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        style={styles.issue}
                    >
                        {issue}
                    </Text>
                ) : null}
            </View>
            {search ? (
                <IconButton
                    icon="search"
                    size="lg"
                    tone="coverText"
                    accessibilityLabel={t('home.searchPrompt')}
                    onPress={() => navigation.navigate('SearchPage')}
                />
            ) : null}
        </View>
    );
}

function TabIcon({ tab, color }: { tab: HomeTab; color: string }) {
    if (tab === 'mine')
        return <Icon name="user-round" size="lg" color={color} />;
    return (
        <Svg
            width={iconSize.lg}
            height={iconSize.lg}
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {tab === 'discover' ? (
                <>
                    <Circle cx={12} cy={12} r={10} />
                    <Path d="M16.5 7.5 14 14l-6.5 2.5L10 10Z" />
                </>
            ) : (
                <>
                    <Path d="M9 18V5l12-2v13" />
                    <Circle cx={6} cy={18} r={3} />
                    <Circle cx={18} cy={16} r={3} />
                </>
            )}
        </Svg>
    );
}

function CenterPlayback() {
    const t = useT();
    const colors = useColors();
    const state = usePlaybackState();
    const empty = useQueue().length === 0;
    const playing =
        state === PlaybackState.Playing ||
        state === PlaybackState.Loading ||
        state === PlaybackState.Buffering;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(
                playing ? 'musicDetail.a11y.pause' : 'musicDetail.a11y.play',
            )}
            accessibilityState={{ disabled: empty }}
            disabled={empty}
            onPress={() => player.togglePlayback().catch(() => {})}
            style={({ pressed }) => [
                styles.entry,
                pressed || empty ? styles.pressed : null,
            ]}
        >
            <View
                style={[
                    styles.disc,
                    {
                        borderColor: colors.coverText,
                        backgroundColor: colors.coverText,
                    },
                ]}
            >
                <Icon
                    name={playing ? 'pause' : 'play'}
                    size="lg"
                    color="coverVeil"
                />
            </View>
        </Pressable>
    );
}

function FeedFooter({
    active,
    onChange,
    bottom,
}: {
    active: HomeTab;
    onChange: (tab: HomeTab) => void;
    bottom: number;
}) {
    const t = useT();
    const colors = useColors();
    const immersive = active === 'music';
    const foreground = immersive ? 'coverText' : 'text';
    const muted = immersive ? 'coverTextSecondary' : 'textSecondary';
    return (
        <View
            style={[
                styles.footer,
                {
                    paddingBottom: bottom + space.xs,
                    backgroundColor: immersive
                        ? colors.coverVeil
                        : colors.surface,
                    borderTopColor: immersive
                        ? colors.coverBorder
                        : colors.border,
                },
            ]}
        >
            {tabs.map(tab => {
                if (immersive && tab === 'music')
                    return <CenterPlayback key={tab} />;
                const selected = active === tab;
                const label = t(`home.nav.${tab}`);
                return (
                    <Pressable
                        key={tab}
                        accessibilityRole="tab"
                        accessibilityLabel={label}
                        accessibilityState={{ selected }}
                        onPress={() => onChange(tab)}
                        style={({ pressed }) => [
                            styles.entry,
                            pressed ? styles.pressed : null,
                        ]}
                    >
                        <TabIcon
                            tab={tab}
                            color={
                                selected
                                    ? immersive
                                        ? colors.coverAccent
                                        : colors.primary
                                    : colors[muted]
                            }
                        />
                        <Text
                            color={selected ? foreground : muted}
                            weight={selected ? 'bold' : 'medium'}
                            size="xs"
                        >
                            {label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    disc: {
        width: layout.hitTarget + space.md,
        height: layout.hitTarget + space.md,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: borderWidth.hairline * 2,
    },
    masthead: { flex: 1, minWidth: 0, gap: space.xs },
    brand: { letterSpacing: editorial.kickerTracking },
    issue: { letterSpacing: editorial.issueTracking },
    header: {
        borderBottomWidth: editorial.heavyRule,
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: space.md,
        alignItems: 'center',
        minHeight: layout.listRowDenseMinHeight,
    },
    footer: {
        flexDirection: 'row',
        borderTopWidth: borderWidth.hairline,
        paddingTop: space.xs,
        paddingHorizontal: layout.screenGutter,
    },
    entry: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.xs,
        minHeight: layout.listRowMinHeight,
    },
    pressed: { opacity: opacity.pressed },
});
export { FeedHeader, FeedFooter };
export type { HomeTab };
