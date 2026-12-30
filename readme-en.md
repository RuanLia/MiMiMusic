<div align="center">

<img src="./src/assets/images/app-icon.png" width="120" alt="MiMi Music icon">

# 咪咪静听

A personal music player for Android phones.

[简体中文](./readme.md) · [Changelog](./changelog.md) · [Source v1.0.3](https://github.com/RuanLia/MiMiMusic/tree/v1.0.3)

</div>

## What changed

- The B2 editorial design brings paper tones and deep teal typography to Discover, Music, Mine, full-screen lyrics, the sidebar and settings.
- The home screen has Discover, Music and Mine tabs, and opens on Music.
- Swipe vertically on Music to change tracks, tap the cover to play or pause, and double-tap it to favorite the track.
- Open full-screen lyrics and tap a line to seek.
- Find playlists, downloads, listening history and local music in Mine.
- Set a custom sidebar avatar and display name; the settings persist after restart.

## Device screenshots

Captured on a Xiaomi Android phone during B2 testing. Profile details and full-screen lyric text are blurred for privacy; the screenshots remain original device captures.

| Music | Full-screen lyrics |
|---|---|
| <img src="./.imgs/mimi-shots/player.png" width="300" alt="B2 player with a large title, print-style cover, and playback controls"> | <img src="./.imgs/mimi-shots/lyrics.png" width="300" alt="Full-screen lyrics on paper with a vermilion marker for the current line"> |

| Discover · Recommended playlists | Discover · Charts |
|---|---|
| <img src="./.imgs/mimi-shots/discover.png" width="300" alt="Discover masthead, search, and two-column playlists"> | <img src="./.imgs/mimi-shots/charts.png" width="300" alt="Numbered charts on Discover"> |

| Settings sidebar | Appearance and themes |
|---|---|
| <img src="./.imgs/mimi-shots/drawer.png" width="300" alt="Numbered B2 settings sidebar"> | <img src="./.imgs/mimi-shots/appearance.png" width="300" alt="B2 light and dark theme selection"> |

## Plugins and music

The app does not include online music sources. Online search and playback require a compatible plugin installed by the user. Local music works without plugins. Check a plugin's source before installing it.

## Build from source

Requirements: Node.js 22 (≥ 22.22.1), JDK 17 and Android SDK (see `android/build.gradle`).

```bash
git submodule update --init --recursive
npm ci
npm start          # keep the dev server running
npm run android    # run in a separate terminal
```

## License and attribution

This project is adapted from [MusicFree](https://github.com/maotoumao/MusicFree) and uses the AGPL-3.0 license. It retains upstream attribution and is for non-commercial use under the upstream project's terms. See [LICENSE](./LICENSE).
