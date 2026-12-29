<div align="center">

<img src="./src/assets/images/app-icon.png" width="120" alt="咪咪静听图标">

# 咪咪静听

个人 Android 音乐播放器，面向手机使用。

[English](./readme-en.md) · [更新记录](./changelog.md) · [源码 v1.0.3](https://github.com/RuanLia/MiMiMusic/tree/v1.0.3)

</div>

## 改造内容

- B2 编辑杂志风格：发现、音乐、我的、全屏歌词、设置侧栏和二级设置页统一使用纸面与深青排版。
- 首页分为「发现」「音乐」「我的」，启动后直接进入音乐页。
- 在音乐页上下滑动切歌，点击封面播放或暂停，双击封面收藏。
- 点击歌词进入全屏歌词，点歌词行可跳转播放位置。
- 「我的」页集中查看歌单、下载、播放历史和本地音乐。
- 可自定义侧栏头像与显示名称，设置会在重启后保留。

## 实机截图

以下为 B2 版本在小米 Android 真机上的验收截图。个人资料已遮盖，歌词以原创示例文字替换。

| 音乐 | 全屏歌词 |
|---|---|
| <img src="./.imgs/mimi-shots/player.png" width="300" alt="B2 音乐页的大字歌名、相纸封面和播放控件"> | <img src="./.imgs/mimi-shots/lyrics.png" width="300" alt="米白纸面全屏歌词与朱红当前行标记"> |

| 发现 · 推荐歌单 | 发现 · 榜单 |
|---|---|
| <img src="./.imgs/mimi-shots/discover.png" width="300" alt="发现页刊头、搜索和双栏歌单"> | <img src="./.imgs/mimi-shots/charts.png" width="300" alt="发现页编号榜单"> |

| 设置侧栏 | 外观与主题 |
|---|---|
| <img src="./.imgs/mimi-shots/drawer.png" width="300" alt="B2 编号设置侧栏"> | <img src="./.imgs/mimi-shots/appearance.png" width="300" alt="B2 浅色与深色主题选择"> |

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
