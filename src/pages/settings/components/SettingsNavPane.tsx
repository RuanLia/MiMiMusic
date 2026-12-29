import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { editorial, layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';

import type { SettingsSection, SettingsSectionKey } from '../lib/sections';

interface SettingsNavPaneProps {
    sections: readonly SettingsSection[];
    activeKey: SettingsSectionKey;
    onSelect(key: SettingsSectionKey): void;
}

/** 设置·平板横屏左栏分区目录。 */
export function SettingsNavPane({
    sections,
    activeKey,
    onSelect,
}: SettingsNavPaneProps) {
    const colors = useColors();
    const t = useT();
    return (
        <View
            style={[
                styles.pane,
                {
                    backgroundColor: colors.surface,
                    borderRightColor: colors.border,
                },
            ]}
        >
            <ScrollView
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                accessibilityRole="tablist"
            >
                {sections.map((section, index) => {
                    const selected = section.key === activeKey;
                    return (
                        <Pressable
                            key={section.key}
                            onPress={() => onSelect(section.key)}
                            accessibilityRole="tab"
                            accessibilityState={{ selected }}
                            accessibilityLabel={t(section.titleKey)}
                            style={[
                                styles.row,
                                { borderBottomColor: colors.border },
                                selected
                                    ? {
                                          backgroundColor: colors.primarySoft,
                                          borderLeftWidth: editorial.heavyRule,
                                          borderLeftColor: colors.danger,
                                      }
                                    : null,
                            ]}
                        >
                            {({ pressed }) => (
                                <>
                                    {pressed ? (
                                        <View
                                            pointerEvents="none"
                                            style={[
                                                styles.pressOverlay,
                                                {
                                                    backgroundColor:
                                                        colors.ripple,
                                                },
                                            ]}
                                        />
                                    ) : null}
                                    <Text
                                        size="sm"
                                        font="editorial"
                                        weight="black"
                                        color={
                                            selected
                                                ? 'danger'
                                                : 'textSecondary'
                                        }
                                    >
                                        {String(index + 1).padStart(2, '0')}
                                    </Text>
                                    <Icon
                                        name={section.icon}
                                        size="sm"
                                        color={
                                            selected
                                                ? 'onPrimarySoft'
                                                : 'textSecondary'
                                        }
                                    />
                                    <Text
                                        size="editorialBody"
                                        style={styles.label}
                                        weight={selected ? 'bold' : 'medium'}
                                        color={
                                            selected ? 'onPrimarySoft' : 'text'
                                        }
                                    >
                                        {t(section.titleKey)}
                                    </Text>
                                </>
                            )}
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    pane: { width: layout.navPaneWidth, borderRightWidth: editorial.rule },
    label: { flex: 1 },
    list: {
        paddingHorizontal: layout.gutter.compact,
        paddingVertical: space.md,
    },
    pressOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: radius.md,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: editorial.sectionRowHeight,
        paddingHorizontal: space.sm,
        borderBottomWidth: editorial.rule,
    },
});
