import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Image } from '@/components/ui/Image';
import { Text } from '@/components/ui/Text';
import {
    BUILTIN_DARK_PACK_ID,
    BUILTIN_LIGHT_PACK_ID,
    resolveBackgroundImageUri,
} from '@/core/theme';
import {
    editorial,
    editorialNavigation,
    radius,
    resolveThemeColors,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';

import type { IconName } from '@/components/ui/icons.generated';
import type { ThemePack } from '@/core/theme';

type ThemePackBadge = 'current' | 'day' | 'night';

interface ThemePackCardProps {
    pack: ThemePack;
    name: string;
    width: number;
    badges: readonly ThemePackBadge[];
    badgeIcon?: IconName;
    onPress(): void;
    onLongPress(): void;
    accessibilityLabel: string;
}

const THEME_PACK_CARD_HEIGHT = editorial.themeCardHeight;

function ThemePackCard({
    pack,
    name,
    width,
    badges,
    badgeIcon,
    onPress,
    onLongPress,
    accessibilityLabel,
}: ThemePackCardProps) {
    const colors = useColors();
    const t = useT();
    const background = pack.background;
    const backgroundUri =
        background && resolveBackgroundImageUri(background.fileName);
    const builtin =
        pack.id === BUILTIN_LIGHT_PACK_ID || pack.id === BUILTIN_DARK_PACK_ID;
    const preview = builtin
        ? editorialNavigation[pack.scheme]
        : resolveThemeColors(
              pack.scheme,
              pack.colors,
              background?.surfaceOpacity ?? null,
          );
    const badge = badges.length > 1 ? 'both' : badges[0];
    return (
        <Pressable
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ selected: !!badge }}
            style={[
                styles.card,
                {
                    width,
                    backgroundColor: colors.surface,
                    borderColor: badge ? colors.text : colors.border,
                    borderWidth: badge ? editorial.heavyRule : editorial.rule,
                },
            ]}
        >
            <View
                style={[
                    styles.preview,
                    {
                        backgroundColor: preview.background,
                        borderColor: preview.border,
                    },
                ]}
                importantForAccessibility="no"
            >
                {background && backgroundUri ? (
                    <>
                        <Image
                            source={backgroundUri}
                            style={StyleSheet.absoluteFill}
                            transition={0}
                            pointerEvents="none"
                        />
                        <View
                            pointerEvents="none"
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    backgroundColor: preview.background,
                                    opacity: 1 - background.visibility,
                                },
                            ]}
                        />
                    </>
                ) : (
                    <>
                        <View
                            style={[
                                styles.line,
                                { backgroundColor: preview.text },
                            ]}
                        />
                        <View
                            style={[
                                styles.line,
                                styles.short,
                                { backgroundColor: preview.coverBorder },
                            ]}
                        />
                        <View
                            style={[
                                styles.line,
                                styles.accent,
                                {
                                    backgroundColor: builtin
                                        ? preview.danger
                                        : preview.primary,
                                },
                            ]}
                        />
                    </>
                )}
            </View>
            <Text size="editorialBody" weight="bold" numberOfLines={1}>
                {name}
            </Text>
            {badge ? (
                <View
                    style={[
                        styles.badge,
                        {
                            borderColor: colors.danger,
                            backgroundColor: colors.background,
                        },
                    ]}
                    importantForAccessibility="no"
                >
                    <Text size="editorialStamp" color="danger" weight="black">
                        {t(`appearance.theme.badge.${badge}`)}
                    </Text>
                    {badgeIcon ? (
                        <Icon name={badgeIcon} size="xs" color="danger" />
                    ) : null}
                </View>
            ) : null}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        height: THEME_PACK_CARD_HEIGHT,
        padding: editorial.themeCardInset,
        borderRadius: editorial.themeCardRadius,
        gap: editorial.rowPadding,
        overflow: 'hidden',
    },
    preview: {
        height: editorial.themePreviewHeight,
        borderRadius: radius.md,
        borderWidth: editorial.rule,
        padding: space.md,
        gap: editorial.themePreviewGap,
        overflow: 'hidden',
    },
    line: { height: editorial.themePreviewLine, borderRadius: radius.full },
    short: { width: '62%' },
    accent: { width: '34%' },
    badge: {
        position: 'absolute',
        top: editorial.themeCardInset,
        right: editorial.themeCardInset,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        paddingHorizontal: editorial.drawerStampInset,
        paddingVertical: editorial.drawerStampPadding,
        borderWidth: editorial.heavyRule,
        borderRadius: editorial.stampRadius,
        transform: [{ rotate: editorial.stampRotation }],
    },
});

export { ThemePackCard, THEME_PACK_CARD_HEIGHT };
export type { ThemePackBadge };
