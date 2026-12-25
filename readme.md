<div align="center">

<img src="./src/assets/images/app-icon.png" width="120" alt="咪咪静听图标">

# 咪咪静听

个人 Android 音乐播放器，面向手机使用。

[English](./readme-en.md) · [更新记录](./changelog.md)

</div>

## 改造内容

- 首页分为「发现」「音乐」「我的」，启动后直接进入音乐页。
- 在音乐页上下滑动切歌，点击封面播放或暂停，双击封面收藏。
- 点击歌词进入全屏歌词，点歌词行可跳转播放位置。
- 「我的」页集中查看歌单、下载、播放历史和本地音乐。
- 可自定义侧栏头像与显示名称，设置会在重启后保留。

## 实机截图

截图来自 Android 实机验收，使用本地演示曲目。

| 正在播放 | 全屏歌词 |
|---|---|
| <img src="./.imgs/mimi-shots/player.png" width="300" alt="音乐页与播放控件"> | <img src="./.imgs/mimi-shots/lyrics.png" width="300" alt="全屏歌词与歌词跳转"> |

| 我的 | 默认侧栏 |
|---|---|
| <img src="./.imgs/mimi-shots/mine.png" width="300" alt="歌单、下载、历史和本地音乐入口"> | <img src="./.imgs/mimi-shots/drawer.png" width="300" alt="咪咪静听默认侧栏"> |

| 自定义资料 |
|---|
| <img src="./.imgs/mimi-shots/custom-profile.png" width="300" alt="自定义头像和侧栏名称"> |

## 插件与音乐

应用不内置在线音源。在线搜索与播放需要用户自行安装兼容插件；本地音乐无需插件。安装插件前请自行确认来源可信。

## 从源码构建

需要 Node.js 22（≥ 22.22.1）、JDK 17 和 Android SDK（版本见 `android/build.gradle`）。

```bash
git submodule update --init --recursive
npm ci
npm start          # 保持开发服务器运行
npm run android    # 另开终端运行
```

## 许可与来源

本项目基于 [MusicFree](https://github.com/maotoumao/MusicFree) 改造，使用 AGPL-3.0 许可证。按原项目约定保留出处并仅作非商业用途，详见 [LICENSE](./LICENSE)。
