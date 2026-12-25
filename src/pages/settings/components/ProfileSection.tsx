import { useState } from 'react';
import { Image, Keyboard, StyleSheet, View } from 'react-native';

import { showToast } from '@/components/overlay';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import {
    config,
    DEFAULT_DISPLAY_NAME,
    DISPLAY_NAME_MAX_LENGTH,
    saveProfile,
    useConfig,
} from '@/core/config';
import { borderWidth, layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { pickFile } from '@/infra/documentPicker';
import { ProfileAvatar, ProfileBadge } from '@/widgets/Profile';

function ProfileSection() {
    const t = useT();
    const colors = useColors();
    const storedName = useConfig('app.displayName');
    const storedAvatar = useConfig('app.avatarPath');
    const [name, setName] = useState<string>();
    const [avatar, setAvatar] = useState<string | null>();
    const [busy, setBusy] = useState<'pick' | 'save'>();
    const displayName = name ?? storedName ?? DEFAULT_DISPLAY_NAME;
    const canReset = avatar === undefined ? !!storedAvatar : avatar !== null;
    const changed = displayName !== storedName || avatar !== undefined;

    async function chooseAvatar() {
        Keyboard.dismiss();
        setBusy('pick');
        try {
            const file = await pickFile({ types: ['image/*'] });
            if (file) {
                // 先确认能解码，再替换预览，避免误选损坏图片后覆盖原头像。
                await Image.getSize(file.uri);
                setAvatar(file.uri);
            }
        } catch {
            showToast(t('settings.profile.pickFailed'), { type: 'error' });
        } finally {
            setBusy(undefined);
        }
    }

    async function save() {
        Keyboard.dismiss();
        setBusy('save');
        try {
            await saveProfile(config, displayName, avatar);
            setName(undefined);
            setAvatar(undefined);
            showToast(t('feedback.saved'), { type: 'success' });
        } catch {
            showToast(t('settings.profile.saveFailed'), { type: 'error' });
        } finally {
            setBusy(undefined);
        }
    }

    return (
        <Section title={t('settings.profile.section')}>
            <View
                style={[
                    styles.card,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    },
                ]}
            >
                <View style={styles.row}>
                    <ProfileAvatar draft={avatar} large />
                    <View style={styles.actions}>
                        <Button
                            size="sm"
                            onPress={chooseAvatar}
                            loading={busy === 'pick'}
                            disabled={!!busy}
                        >
                            {t('settings.profile.chooseAvatar')}
                        </Button>
                        <Button
                            variant="outline"
                            tone="neutral"
                            size="sm"
                            disabled={!!busy || !canReset}
                            onPress={() =>
                                setAvatar(storedAvatar ? null : undefined)
                            }
                        >
                            {t('settings.profile.resetAvatar')}
                        </Button>
                    </View>
                </View>
                <Text weight="medium">{t('settings.profile.name')}</Text>
                <Input
                    value={displayName}
                    onChangeText={setName}
                    maxLength={DISPLAY_NAME_MAX_LENGTH}
                    disabled={!!busy}
                    accessibilityLabel={t('settings.profile.name')}
                    placeholder={DEFAULT_DISPLAY_NAME}
                    clearable
                />
                <Text size="sm" color="textSecondary" lineHeight="normal">
                    {t('settings.profile.hint', { name: DEFAULT_DISPLAY_NAME })}
                </Text>
                <View style={styles.row}>
                    <ProfileBadge />
                    <Text size="sm" color="textSecondary" style={styles.hint}>
                        {t('settings.profile.badgeHint')}
                    </Text>
                </View>
                <Button
                    onPress={save}
                    loading={busy === 'save'}
                    disabled={!!busy || !changed}
                >
                    {t('common.save')}
                </Button>
            </View>
        </Section>
    );
}

const styles = StyleSheet.create({
    card: {
        marginHorizontal: layout.screenGutter,
        padding: space.lg,
        gap: space.md,
        borderRadius: radius.xl,
        borderWidth: borderWidth.hairline,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
    actions: { alignItems: 'flex-start', gap: space.sm, flex: 1 },
    hint: { flex: 1 },
});

export { ProfileSection };
