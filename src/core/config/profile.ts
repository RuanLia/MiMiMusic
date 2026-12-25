import {
    copyFile,
    DocumentDirectoryPath,
    mkdir,
    stat,
    unlink,
} from '@dr.pogodin/react-native-fs';
import { v4 as uuid } from 'uuid';

import { localPathToUri, uriToLocalPath } from '@/utils/media';

import { configRules, DEFAULT_DISPLAY_NAME, type IConfig } from './types';

const AVATAR_DIR = `${DocumentDirectoryPath}/profile`;

function resolveAvatarUri(fileName: string | undefined): string | undefined {
    return configRules['app.avatarPath'](fileName)
        ? localPathToUri(`${AVATAR_DIR}/${fileName}`)
        : undefined;
}

async function removeAvatar(fileName: string | undefined) {
    // RNFS unlink 能递归删除目录，只允许删除本模块生成的直属文件。
    if (!configRules['app.avatarPath'](fileName)) {
        return;
    }
    const path = `${AVATAR_DIR}/${fileName}`;
    try {
        if ((await stat(path)).isFile()) {
            await unlink(path);
        }
    } catch {
        // 副本清理失败不影响已提交的配置。
    }
}

/** avatarDraft：undefined 保持原图，null 恢复默认，file:// 为选择器的临时副本。 */
async function saveProfile(
    config: Pick<IConfig, 'get' | 'set'>,
    name: string,
    avatarDraft?: string | null,
): Promise<void> {
    const displayName = name.trim() || DEFAULT_DISPLAY_NAME;
    if (!configRules['app.displayName'](displayName)) {
        throw new Error('音乐名称无效');
    }
    if (avatarDraft === undefined) {
        config.set('app.displayName', displayName);
        return;
    }

    const previous = config.get('app.avatarPath');
    let next: string | undefined;
    try {
        if (avatarDraft !== null) {
            if (!avatarDraft.startsWith('file:///')) {
                throw new Error('头像必须是本地图片');
            }
            const source = uriToLocalPath(avatarDraft);
            const ext =
                source.toLowerCase().match(/\.[a-z0-9]{1,8}$/)?.[0] ?? '';
            await mkdir(AVATAR_DIR);
            next = `avatar-${uuid().replace(/-/g, '')}${ext}`;
            await copyFile(source, `${AVATAR_DIR}/${next}`);
        }
        config.set('app.displayName', displayName);
        config.set('app.avatarPath', next);
    } catch (error) {
        await removeAvatar(next);
        throw error;
    }
    await removeAvatar(previous);
}

export { resolveAvatarUri, saveProfile };
