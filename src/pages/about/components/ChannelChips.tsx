import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { editorial, layout, opacity, radius, space, useColors } from '@/design';

import type { IconName } from '@/components/ui/icons.generated';

interface ChannelChipProps {
    icon: IconName;
    /** 平台名（非账号名）：公众号与小红书账号同名，账号名已无法区分项目 */
    label: string;
    onPress: () => void;
    /** 补充说明按下之后会发生什么（离开 App / 开浮层） */
    accessibilityHint?: string;
}

/**
 * 渠道胶囊：作者的一个可去之处
 */
export function ChannelChip({
    icon,
    label,
    onPress,
    accessibilityHint,
}: ChannelChipProps) {
    const colors = useColors();
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={accessibilityHint}
            style={({ pressed }) => [
                styles.root,
                { borderColor: colors.border },
                pressed ? { opacity: opacity.pressed } : null,
            ]}
        >
            <Icon name={icon} size="sm" color="onPrimarySoft" />
            <Text size="sm" color="onPrimarySoft" numberOfLines={1}>
                {label}
            </Text>
        </Pressable>
    );
}

/** 胶囊行容器：左对齐到内容线，放不下自动换行 */
export function ChannelChipRow({ children }: { children: React.ReactNode }) {
    return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
    root: {
        minHeight: layout.hitTarget,
        borderWidth: editorial.rule,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        paddingHorizontal: space.md,
        borderRadius: radius.full,
    },
    // 上下距不对称：贴近上方身份行（同属「这个人」），与下方列表行拉开
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: space.sm,
        paddingHorizontal: editorial.gutter,
        paddingTop: space.xs,
        paddingBottom: space.md,
    },
});
