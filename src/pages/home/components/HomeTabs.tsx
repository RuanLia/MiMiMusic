import { useDrawerStatus } from '@react-navigation/drawer';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen } from '@/components/layout/Screen';
import { useHasBlockingOverlay } from '@/components/overlay';
import { player, useQueue } from '@/core/player';
import { EditorialScope } from '@/design';
import { firstNonBlank } from '@/utils/text';

import { queueMatches } from '../lib/queueMatches';

import { DiscoverPage } from './DiscoverPage';
import { FeedFooter, type HomeTab } from './FeedNavigation';
import { MinePage } from './MinePage';
import { PlayerHome } from './PlayerHome';

import type { MusicItem } from '@/types';

function HomeTabs() {
    const [tab, setTab] = useState<HomeTab>('music');
    const [source, setSource] = useState<{
        title: string;
        items: readonly MusicItem[];
    }>();
    const queue = useQueue();
    const drawer = useDrawerStatus();
    const blocked = useHasBlockingOverlay();
    const insets = useSafeAreaInsets();
    const name = useMemo(
        () =>
            source && queueMatches(source.items, queue)
                ? firstNonBlank(source.title)
                : undefined,
        [queue, source],
    );
    useFocusEffect(
        useCallback(() => {
            if (blocked || drawer === 'open' || tab === 'music') return;
            const back = BackHandler.addEventListener(
                'hardwareBackPress',
                () => {
                    setTab('music');
                    return true;
                },
            );
            return () => back.remove();
        }, [tab, drawer, blocked]),
    );

    const play = useCallback(
        (title: string, items: readonly MusicItem[], selected?: MusicItem) => {
            if (!items.length) return;
            setSource({ title, items });
            setTab('music');
            const request = selected
                ? player.replaceQueueAndPlay(selected, items)
                : player.playAll(items);
            // 失败提示及自动换源由原版播放器处理。
            request.catch(() => {});
        },
        [],
    );
    return (
        <EditorialScope>
            <Screen
                background={tab === 'music' ? 'coverVeil' : 'background'}
                edges={[]}
            >
                {tab === 'music' ? (
                    <PlayerHome
                        queueName={name}
                        blocked={blocked || drawer === 'open'}
                    />
                ) : (
                    <View
                        style={[
                            styles.page,
                            {
                                paddingTop: insets.top,
                                paddingLeft: insets.left,
                                paddingRight: insets.right,
                            },
                        ]}
                    >
                        {tab === 'discover' ? (
                            <DiscoverPage onPlay={play} />
                        ) : (
                            <MinePage onPlay={play} />
                        )}
                    </View>
                )}
                <FeedFooter
                    active={tab}
                    onChange={setTab}
                    bottom={insets.bottom}
                />
            </Screen>
        </EditorialScope>
    );
}
const styles = StyleSheet.create({ page: { flex: 1 } });
export { HomeTabs };
