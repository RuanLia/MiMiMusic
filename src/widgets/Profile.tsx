import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Image } from '@/components/ui/Image';
import { Text } from '@/components/ui/Text';
import {
    DEFAULT_DISPLAY_NAME,
    resolveAvatarUri,
    useConfig,
} from '@/core/config';
import { editorial, space, useColors } from '@/design';
import { useT } from '@/i18n';

interface ProfileAvatarProps {
    /** 设置页预览：undefined 沿用已保存头像，null 恢复默认。 */
    draft?: string | null;
    large?: boolean;
}

function ProfileAvatar({ draft, large }: ProfileAvatarProps) {
    const colors = useColors();
    const stored = useConfig('app.avatarPath');
    const displayName = useConfig('app.displayName') ?? DEFAULT_DISPLAY_NAME;
    const uri = draft === undefined ? resolveAvatarUri(stored) : draft;
    const [failed, setFailed] = useState<string>();
    const size = editorial.drawerAvatar + (large ? space.lg : 0);
    return (
        <View
            style={[
                styles.avatar,
                { width: size, height: size, backgroundColor: colors.text },
            ]}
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
                    size={large ? '3xl' : 'editorialInitial'}
                    weight="black"
                    font="editorial"
                    color="background"
                >
                    {Array.from(displayName)[0]}
                </Text>
            )}
        </View>
    );
}

function ProfileBadge() {
    const colors = useColors();
    const t = useT();
    return (
        <View style={[styles.badge, { borderColor: colors.danger }]}>
            <Text
                size="editorialStamp"
                weight="black"
                color="danger"
                style={styles.stampText}
                numberOfLines={1}
            >
                {t('home.drawer.badge')}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    avatar: {
        borderRadius: editorial.coverRadius,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    badge: {
        borderRadius: editorial.stampRadius,
        borderWidth: editorial.heavyRule,
        paddingHorizontal: editorial.drawerStampInset,
        paddingVertical: editorial.drawerStampPadding,
        transform: [{ rotate: editorial.drawerStampRotation }],
    },
    stampText: { letterSpacing: editorial.drawerStampTracking },
});

export { ProfileAvatar, ProfileBadge };
