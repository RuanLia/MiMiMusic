import { Pressable, StyleSheet, View } from 'react-native';

import { showToast } from '@/components/overlay';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { editorial, layout, opacity, space } from '@/design';
import { useT } from '@/i18n';
import { copyText } from '@/infra/clipboard';
import { appVersion } from '@/infra/device';

/** 复制版本时保留原项目标识，方便报障。 */
const APP_NAME = 'MusicFree';

function AppIdentity() {
    const t = useT();
    const copyVersion = () => {
        copyText(`${APP_NAME} ${appVersion}`)
            .then(() => {
                showToast(t('about.versionCopied'), { type: 'success' });
            })
            .catch(() => {
                showToast(t('feedback.operationFailed'), { type: 'error' });
            });
    };

    return (
        <View style={styles.root}>
            <Text
                font="editorial"
                size="editorialTimer"
                weight="black"
                numberOfLines={2}
                style={styles.name}
            >
                {t('home.editorial.brand')}
            </Text>
            <View style={styles.details}>
                <Pressable
                    onPress={copyVersion}
                    onLongPress={copyVersion}
                    accessibilityRole="button"
                    accessibilityLabel={t('about.a11y.version', {
                        version: appVersion,
                    })}
                    accessibilityHint={t('about.a11y.versionHint')}
                    style={({ pressed }) => [
                        styles.version,
                        pressed && { opacity: opacity.pressed },
                    ]}
                >
                    <Text size="editorialCaption" weight="bold">
                        {appVersion}
                    </Text>
                    <Icon name="copy" size="sm" color="textSecondary" />
                </Pressable>
                <Text size="editorialCaption" color="textSecondary">
                    {t('about.basedOn')}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { paddingHorizontal: editorial.gutter, paddingTop: space.xl },
    name: { letterSpacing: editorial.aboutTracking },
    details: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: space.md,
    },
    version: {
        minHeight: layout.hitTarget,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
    },
});

export { AppIdentity };
