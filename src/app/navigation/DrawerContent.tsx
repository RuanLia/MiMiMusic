import {
    DrawerContentScrollView,
    type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { useAtomValue } from 'jotai';
import {
    Platform,
    Pressable,
    StyleSheet,
    useWindowDimensions,
    View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePressFade } from '@/components/hooks/usePressFade';
import { SubstrateLayer } from '@/components/layout/SubstrateLayer';
import { SubstrateScope } from '@/components/layout/SubstrateScope';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { DEFAULT_DISPLAY_NAME, useConfig } from '@/core/config';
import {
    EditorialScope,
    editorial,
    space,
    useColors,
    useBackgroundLayer,
} from '@/design';
import { localeAtom, LOCALE_NAMES, t, useT } from '@/i18n';
import { appVersion } from '@/infra/device';
import systemGates from '@/infra/systemGates';
import { useSleepTimerSummary } from '@/widgets/hooks/useSleepTimerSummary';
import { showLanguagePicker } from '@/widgets/overlays/languagePicker';
import { showSleepTimerPanel } from '@/widgets/overlays/SleepTimerPanel';
import { ProfileAvatar, ProfileBadge } from '@/widgets/Profile';

import type { IconName } from '@/components/ui/icons.generated';
import type { NavigationProp } from '@react-navigation/native';

type DrawerRoute =
    | 'PluginManager'
    | 'BackupRestore'
    | 'Appearance'
    | 'Settings'
    | 'About';

interface DrawerRowProps {
    icon: IconName;
    label: string;
    /** 尾部次要值（如定时关闭的剩余时间、关于的版本号）；不传则只有标签 */
    value?: string;
    onPress: () => void;
    /** 终止性动作：图标与标签转 danger 色（底色仍是中性 ripple） */
    danger?: boolean;
    number?: string;
}

/** 抽屉里的一行：图标 + 标签 + 可选尾值 */
function DrawerRow({
    icon,
    label,
    value,
    onPress,
    danger,
    number,
}: DrawerRowProps) {
    const colors = useColors();
    const { overlayStyle, onPressIn, onPressOut } = usePressFade();
    const color = danger ? 'danger' : 'text';
    return (
        <Pressable
            onPress={onPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={label}
            // 显式 label 会盖掉子树文本，尾部值得单独喂给读屏
            accessibilityValue={
                value !== undefined ? { text: value } : undefined
            }
            style={[
                styles.row,
                danger
                    ? styles.exit
                    : {
                          borderBottomWidth: editorial.rule,
                          borderBottomColor: colors.border,
                      },
            ]}
        >
            {/* 按压覆盖背景：铺满整行、淡入淡出、不拦截触摸 */}
            <Animated.View
                pointerEvents="none"
                style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: colors.ripple },
                    overlayStyle,
                ]}
            />
            {number ? (
                <Text
                    size="sm"
                    font="editorial"
                    weight="black"
                    color="textSecondary"
                    style={styles.number}
                >
                    {number}
                </Text>
            ) : null}
            <Icon
                name={icon}
                size="md"
                color={danger ? 'danger' : 'textSecondary'}
            />
            <Text
                size="editorialBody"
                weight={danger ? 'bold' : 'medium'}
                color={color}
                style={styles.rowLabel}
            >
                {label}
            </Text>
            {value !== undefined ? (
                <Text size="xs" color="textSecondary" style={styles.tail}>
                    {value}
                </Text>
            ) : null}
            {!danger ? (
                <Icon name="chevron-right" size="sm" color="textSecondary" />
            ) : null}
        </Pressable>
    );
}

/**
 * 定时关闭入口：尾值在倒计时期间每秒变，单独成组件把重渲关在这一行内
 * 同语言选择：开面板不关抽屉
 */
function SleepTimerDrawerRow() {
    const tr = useT();
    const summary = useSleepTimerSummary();
    return (
        <DrawerRow
            number="05"
            icon="timer"
            label={tr('sleepTimerPanel.title')}
            value={summary}
            onPress={() => showSleepTimerPanel()}
        />
    );
}

/** 目录分三组，Android 退出操作单独沉底。 */
function DrawerBody(props: DrawerContentComponentProps) {
    const colors = useColors();
    const displayName = useConfig('app.displayName') ?? DEFAULT_DISPLAY_NAME;
    const insets = useSafeAreaInsets();
    const background = useBackgroundLayer();
    const window = useWindowDimensions();
    // 订阅一次 locale：既驱动 t() 的重取，也给「语言」行取当前语言名
    const locale = useAtomValue(localeAtom);
    // 抽屉嵌在根 stack 内，跳其它路由取父导航；先关抽屉再跳，避免停留在新屏之上
    const rootNav =
        props.navigation.getParent<
            NavigationProp<ReactNavigation.RootParamList>
        >();
    const go = (route: DrawerRoute) => {
        props.navigation.closeDrawer();
        rootNav?.navigate(route);
    };
    // 抽屉面板按元素渲染：内容以独立作用域套用纸面语义色。
    return (
        <View style={styles.root}>
            {/* 壁纸按窗口裁切，纸面沿用主题配置的面色不透明度。 */}
            <SubstrateLayer width={window.width} height={window.height} />
            <View
                pointerEvents="none"
                style={[
                    StyleSheet.absoluteFill,
                    {
                        backgroundColor: colors.background,
                        opacity: background?.surfaceOpacity ?? 1,
                    },
                ]}
            />
            {/* 抽屉不在 Screen 内，得自己声明「坐在壁纸上」，否则文字拿不到兜底阴影 */}
            <SubstrateScope onSubstrate={background != null}>
                <DrawerContentScrollView
                    contentContainerStyle={[
                        styles.content,
                        { paddingStart: insets.left + editorial.gutter },
                    ]}
                >
                    <View
                        style={[
                            styles.brand,
                            { borderBottomColor: colors.border },
                        ]}
                    >
                        <View style={styles.masthead}>
                            <Text
                                size="editorialIndex"
                                weight="black"
                                font="editorial"
                                style={styles.index}
                            >
                                {t('home.drawer.brand')}
                            </Text>
                            <Text
                                size="editorialIndex"
                                color="textSecondary"
                                style={styles.index}
                            >
                                {t('home.drawer.contents')}{' '}
                                <Text
                                    size="editorialIndex"
                                    color="danger"
                                    style={styles.index}
                                >
                                    {t('home.drawer.index')}
                                </Text>
                            </Text>
                        </View>
                        <View
                            style={[
                                styles.heavyRule,
                                { backgroundColor: colors.text },
                            ]}
                        />
                        <View style={styles.identityRow}>
                            <ProfileAvatar />
                            <View style={styles.identity}>
                                <Text
                                    size="editorialProfile"
                                    weight="black"
                                    numberOfLines={1}
                                    font="editorial"
                                    style={styles.name}
                                >
                                    {displayName}
                                </Text>
                                <ProfileBadge />
                            </View>
                        </View>
                    </View>
                    <Text
                        size="editorialKicker"
                        color="textSecondary"
                        style={styles.groupTitle}
                    >
                        {t('home.drawer.configuration')}
                    </Text>
                    <DrawerRow
                        number="01"
                        icon="puzzle"
                        label={t('pluginManager.title')}
                        onPress={() => go('PluginManager')}
                    />
                    <DrawerRow
                        number="02"
                        icon="settings"
                        label={t('home.drawer.settings')}
                        onPress={() => go('Settings')}
                    />
                    {/* 呈现偏好 */}
                    <Text
                        size="editorialKicker"
                        color="textSecondary"
                        style={styles.groupTitle}
                    >
                        {t('home.drawer.preferences')}
                    </Text>
                    <DrawerRow
                        number="03"
                        icon="palette"
                        label={t('home.drawer.theme')}
                        onPress={() => go('Appearance')}
                    />
                    <DrawerRow
                        number="04"
                        icon="languages"
                        label={t('home.drawer.language')}
                        value={LOCALE_NAMES[locale]}
                        // 开面板不关抽屉：关抽屉会触发导航 onStateChange → closeBlockingOverlays
                        // 把刚开的面板一并清掉；面板盖在抽屉之上，dismiss 后抽屉仍在
                        onPress={() => showLanguagePicker()}
                    />
                    {/* 全局动作 + 应用自身：一个搬运它的数据，一个陈述它的身份 */}
                    <Text
                        size="editorialKicker"
                        color="textSecondary"
                        style={styles.groupTitle}
                    >
                        {t('home.drawer.application')}
                    </Text>
                    <SleepTimerDrawerRow />
                    <DrawerRow
                        number="06"
                        icon="database"
                        label={t('home.drawer.backupRestore')}
                        onPress={() => go('BackupRestore')}
                    />
                    <DrawerRow
                        number="07"
                        icon="info"
                        label={t('common.about')}
                        value={appVersion}
                        onPress={() => go('About')}
                    />

                    {/* iOS 的 exitApp 是 no-op。 */}
                    {Platform.OS === 'android' ? (
                        <View style={styles.bottom}>
                            <View
                                style={[
                                    styles.separator,
                                    { backgroundColor: colors.text },
                                ]}
                            />
                            <DrawerRow
                                icon="log-out"
                                label={t('home.drawer.exitApp')}
                                onPress={() => systemGates.exitApp()}
                                danger
                            />
                        </View>
                    ) : null}
                </DrawerContentScrollView>
            </SubstrateScope>
        </View>
    );
}

export function DrawerContent(props: DrawerContentComponentProps) {
    return (
        <EditorialScope darkAware>
            <DrawerBody {...props} />
        </EditorialScope>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        overflow: 'hidden',
        // 与 HomeDrawer 的 drawerStyle 同一个圆角：三层面色都是矩形，靠这里裁出右侧圆角
        borderTopRightRadius: editorial.sheetRadius,
        borderBottomRightRadius: editorial.sheetRadius,
    },
    // 撑满可视高度，让贴底区的 marginTop:auto 能把自己推到底
    content: {
        flexGrow: 1,
        paddingEnd: editorial.gutter,
    },
    brand: {
        alignItems: 'stretch',
        borderBottomWidth: editorial.rule,
        paddingTop: space.sm,
        paddingBottom: space.md,
    },
    masthead: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: space.xs,
    },
    index: { letterSpacing: editorial.drawerTracking },
    heavyRule: { height: editorial.heavyRule, marginTop: space.sm },
    identityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: editorial.drawerProfileGap,
        marginTop: editorial.drawerProfileGap,
    },
    groupTitle: {
        paddingTop: editorial.drawerSectionGap,
        letterSpacing: editorial.sectionTracking,
    },
    identity: {
        flex: 1,
        alignItems: 'flex-start',
        gap: editorial.drawerStampInset,
    },
    name: { letterSpacing: editorial.drawerNameTracking },
    number: { fontVariant: ['tabular-nums'] },
    tail: { maxWidth: '40%', fontVariant: ['tabular-nums'] },
    exit: { minHeight: editorial.sectionRowHeight },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: editorial.drawerRowHeight,
        // 按压覆盖层用 absoluteFill，需要本行作为定位参照
        overflow: 'hidden',
    },
    rowLabel: {
        flex: 1,
    },
    separator: {
        height: editorial.heavyRule,
        marginVertical: space.sm,
    },
    bottom: {
        marginTop: 'auto',
    },
});
