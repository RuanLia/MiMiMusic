import { useDrawerStatus } from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { showToast } from '@/components/overlay';
import { useT } from '@/i18n';
import { mediaKey } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';

import { loadQueue, type DiscoverEntry } from '../lib/discover';

import type { MusicItem } from '@/types';

type DiscoverPlay = (
    title: string,
    items: readonly MusicItem[],
    selected?: MusicItem,
) => void;

function useDiscoverPlayback(onPlay: DiscoverPlay) {
    const t = useT();
    const client = useQueryClient();
    const navigation = useNavigation();
    const drawer = useDrawerStatus();
    const active = useRef<AbortController | null>(null);
    const [pending, setPending] = useState<string>();
    const cancel = useCallback(() => {
        active.current?.abort();
        active.current = null;
        setPending(undefined);
    }, []);

    // 首页内切 tab 会卸载，进其它路由只失焦，打开抽屉仍有焦点。
    useLayoutEffect(() => {
        if (drawer === 'open') {
            cancel();
        }
        const blur = navigation.addListener('blur', cancel);
        const subscription = AppState.addEventListener('change', state => {
            if (state !== 'active') {
                cancel();
            }
        });
        return () => {
            blur();
            subscription.remove();
            active.current?.abort();
        };
    }, [cancel, drawer, navigation]);

    async function play(entry: DiscoverEntry) {
        active.current?.abort();
        const request = new AbortController();
        active.current = request;
        setPending(`${entry.kind}:${mediaKey(entry.item)}`);
        try {
            const songs = await loadQueue(client, entry, request.signal);
            if (request.signal.aborted || !navigation.isFocused()) {
                return;
            }
            if (songs.length === 0) {
                showToast(t('home.discovery.noTracks'));
                return;
            }
            onPlay(
                firstNonBlank(entry.item.title) ?? t('media.unknownTitle'),
                songs,
            );
        } catch {
            if (!request.signal.aborted && navigation.isFocused()) {
                showToast(t('feedback.loadFailed'), { type: 'error' });
            }
        } finally {
            if (!request.signal.aborted) {
                cancel();
            }
        }
    }

    return { pending, play, cancel };
}

export { useDiscoverPlayback };
export type { DiscoverPlay };
