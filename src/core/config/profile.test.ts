import { copyFile, stat, unlink } from '@dr.pogodin/react-native-fs';

import { resolveAvatarUri, saveProfile } from './profile';
import { configDefaults, configRules } from './types';

jest.mock('@dr.pogodin/react-native-fs', () => ({
    DocumentDirectoryPath: '/documents',
    mkdir: jest.fn(),
    copyFile: jest.fn(),
    stat: jest.fn(async () => ({ isFile: () => true })),
    unlink: jest.fn(),
}));
jest.mock('uuid', () => ({ v4: () => '12345678-9012-4321-8123-123456789012' }));

const previous = 'avatar-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.jpg';
const next = 'avatar-12345678901243218123123456789012.png';
const config = { get: jest.fn(), set: jest.fn() };

beforeEach(() => {
    jest.clearAllMocks();
    config.get.mockReturnValue(previous);
});

it('名称去首尾空白，单独改名不碰头像', async () => {
    await saveProfile(config, '  音乐  ');
    expect(config.set.mock.calls).toEqual([['app.displayName', '音乐']]);
    expect(copyFile).not.toHaveBeenCalled();
    expect(unlink).not.toHaveBeenCalled();
    expect(configRules['app.displayName']('名'.repeat(20))).toBe(true);
    expect(configRules['app.displayName']('名'.repeat(21))).toBe(false);
});

it('空名称与重置头像恢复默认，仅清理私有副本', async () => {
    await saveProfile(config, '  ', null);
    expect(configDefaults['app.displayName']).toBe('青青音乐');
    expect(config.set).toHaveBeenCalledWith('app.displayName', '青青音乐');
    expect(config.set).toHaveBeenCalledWith('app.avatarPath', undefined);
    expect(unlink).toHaveBeenCalledWith(`/documents/profile/${previous}`);
});

it('保存头像只记录私有目录下生成的相对文件名', async () => {
    await saveProfile(config, '音乐', 'file:///cache/photo%201.PNG');
    expect(copyFile).toHaveBeenCalledWith(
        '/cache/photo 1.PNG',
        `/documents/profile/${next}`,
    );
    expect(config.set).toHaveBeenCalledWith('app.avatarPath', next);
    expect(resolveAvatarUri(next)).toBe(`file:///documents/profile/${next}`);
    expect(unlink).toHaveBeenCalledTimes(1);
    expect(unlink).toHaveBeenCalledWith(`/documents/profile/${previous}`);
});

it('复制失败不覆盖配置或删除原头像', async () => {
    jest.mocked(copyFile).mockRejectedValueOnce(new Error('copy failed'));
    await expect(
        saveProfile(config, '音乐', 'file:///cache/test.png'),
    ).rejects.toThrow('copy failed');
    expect(config.set).not.toHaveBeenCalled();
    expect(unlink).not.toHaveBeenCalledWith(`/documents/profile/${previous}`);
});

it.each([
    '../photo.jpg',
    '/sdcard/photo.jpg',
    'file:///documents/profile/photo.jpg',
    `${previous}/..`,
    `${previous}%2f..`,
    'other.jpg',
])('拒绝渲染或删除不可信路径 %s', async value => {
    config.get.mockReturnValue(value);
    expect(resolveAvatarUri(value)).toBeUndefined();
    await saveProfile(config, '音乐', null);
    expect(stat).not.toHaveBeenCalled();
    expect(unlink).not.toHaveBeenCalled();
});
