import { mediaKey } from '@/utils/media';

import type { MediaRef } from '@/types';

// 随机播放会重排，播放器也会去重；只有成员一致才可用本次选择的来源名。
function queueMatches(source: readonly MediaRef[], queue: readonly MediaRef[]) {
    if (!queue.length || queue.length > source.length) return false;
    const keys = new Set(source.map(mediaKey));
    return (
        keys.size === queue.length &&
        queue.every(item => keys.has(mediaKey(item)))
    );
}

export { queueMatches };
