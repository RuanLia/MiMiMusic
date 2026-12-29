import { useRoute, type RouteProp } from '@react-navigation/native';
import { useAtom } from 'jotai';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { EditorialScope, layout, space } from '@/design';
import { useBackAction } from '@/hooks/useBackAction';
import { useContentColumn } from '@/hooks/useContentColumn';
import { useLayoutClass } from '@/hooks/useLayoutClass';
import { useT } from '@/i18n';

import { SettingsNavPane } from './components/SettingsNavPane';
import {
    PLAYBACK_SECTION,
    SETTINGS_SECTIONS,
    VISIBLE_SETTINGS_SECTIONS,
} from './lib/sections';
import { activeSectionAtom } from './store';

export type SettingsParams = { pickedDownloadDir?: string };

/** 设置页：手机单列、平板横屏保留分区目录。 */
export default function SettingsScreen() {
    const t = useT();
    const back = useBackAction();
    const layoutClass = useLayoutClass();
    const column = useContentColumn('reading');
    const paneColumn = useContentColumn('list');
    const [activeKey, setActiveKey] = useAtom(activeSectionAtom);
    const route =
        useRoute<
            RouteProp<{ Settings: SettingsParams | undefined }, 'Settings'>
        >();
    const pickedDownloadDir = route.params?.pickedDownloadDir;

    useEffect(() => {
        if (
            pickedDownloadDir !== undefined &&
            layoutClass === 'tabletLandscape'
        )
            setActiveKey('download');
    }, [pickedDownloadDir, layoutClass, setActiveKey]);

    const appBar = (
        <AppBar
            variant="editorial"
            edition="02"
            title={t('settings.title')}
            leading={back}
            contentWidth="reading"
        />
    );
    if (layoutClass === 'tabletLandscape') {
        const active =
            VISIBLE_SETTINGS_SECTIONS.find(
                section => section.key === activeKey,
            ) ?? PLAYBACK_SECTION;
        return (
            <EditorialScope darkAware secondary>
                <Screen edges={['bottom']}>
                    {appBar}
                    <View style={styles.panes}>
                        <SettingsNavPane
                            sections={VISIBLE_SETTINGS_SECTIONS}
                            activeKey={active.key}
                            onSelect={setActiveKey}
                        />
                        <ScrollView
                            key={active.key}
                            style={styles.pane}
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={[
                                styles.paneContent,
                                paneColumn,
                            ]}
                        >
                            <active.Component />
                        </ScrollView>
                    </View>
                </Screen>
            </EditorialScope>
        );
    }

    return (
        <EditorialScope darkAware secondary>
            <Screen edges={['bottom']}>
                {appBar}
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={
                        column ? [styles.content, column] : styles.content
                    }
                >
                    {SETTINGS_SECTIONS.map(section => (
                        <section.Component key={section.key} />
                    ))}
                </ScrollView>
            </Screen>
        </EditorialScope>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingBottom: space.xl,
        gap: space.lg,
        width: '100%',
        maxWidth: layout.listContentMaxWidth,
        alignSelf: 'center',
    },
    panes: { flex: 1, flexDirection: 'row' },
    pane: { flex: 1, minWidth: 0 },
    paneContent: { paddingTop: space.md, paddingBottom: space.xl },
});
