import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { Image } from '@/components/ui/Image';
import { Text } from '@/components/ui/Text';
import {
    DEFAULT_DISPLAY_NAME,
    resolveAvatarUri,
    useConfig,
} from '@/core/config';
import { layout, mixSrgb, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';

interface ProfileAvatarProps {
    /** 预览草稿：undefined 沿用已保存头像，null 恢复默认。 */
    draft?: string | null;
    large?: boolean;
}

function ProfileAvatar({ draft, large }: ProfileAvatarProps) {
    const colors = useColors();
    const stored = useConfig('app.avatarPath');
    const uri = draft === undefined ? resolveAvatarUri(stored) : draft;
    const [failed, setFailed] = useState<string>();
    const size = layout.listRowMinHeight + (large ? space.lg : 0);
    const teal = mixSrgb(colors.success, colors.info, 0.4);
    return (
        <LinearGradient
            colors={[teal, mixSrgb(teal, colors.coverVeil, 0.55)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.avatar, { width: size, height: size }]}
        >
            {uri && uri !== failed ? (
                <Image
                    key={uri}
                    source={uri}
                    style={StyleSheet.absoluteFill}
                    onError={() => setFailed(uri)}
                />
            ) : (
                <Text
                    accessible={false}
                    size={large ? '3xl' : '2xl'}
                    weight="bold"
                    color="coverText"
                >
                    {DEFAULT_DISPLAY_NAME[0]}
                </Text>
            )}
        </LinearGradient>
    );
}

function ProfileBadge() {
    const colors = useColors();
    const t = useT();
    return (
        <LinearGradient
            colors={[
                mixSrgb(colors.warning, colors.knob, 0.55),
                colors.warning,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.badge}
        >
            <Text color="onWarning" size="xs" weight="bold" numberOfLines={1}>
                {t('home.drawer.badge')}
            </Text>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    avatar: {
        borderRadius: radius.full,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    badge: {
        borderRadius: radius.full,
        paddingHorizontal: space.sm,
        paddingVertical: space.xs,
    },
});

export { ProfileAvatar, ProfileBadge };
