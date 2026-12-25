<h1><img src="logo.png" width="64" style="vertical-align: middle;"/> keyboard-app </h1>

[![Version](https://img.shields.io/github/tag/occamist/keyboard-app.svg)](https://github.com/occamist/keyboard-app/tags)
[![CI Build](https://github.com/occamist/keyboard-app/actions/workflows/tests.yaml/badge.svg)](https://github.com/occamist/keyboard-app/actions/workflows/tests.yaml)
[![License](https://img.shields.io/github/license/occamist/keyboard-app)](https://github.com/occamist/keyboard-app/blob/main/LICENSE)

Cross-platform on-screen keyboard for different languages, keyboard app supersedes [virtual-keyboard](https://github.com/occamist/virtual-keyboard)

![screenshot](screenshot.png)

### Getting Started

Grab the app from [the latest releases](https://github.com/occamist/keyboard-app/releases)

Or build locally from the source by yourself

```shell
git clone https://github.com/occamist/keyboard-app
pnpm install && pnpm tauri build 
```

### Development

```shell
nix-shell # only on Nix, provides the toolchain and system libraries
pnpm install
pnpm tauri dev
pnpm test && pnpm check
```

### Release

1. Wait for the tests to pass on `main`, the publish workflow doesn't run them
2. Bump the version in `package.json`, `src-tauri/tauri.conf.json` (names the release) and `src-tauri/Cargo.toml`
3. Update `Cargo.lock`, commit, tag and push. The tag publishes a public release

```shell
nix-shell --run 'cargo check --manifest-path src-tauri/Cargo.toml' # without Nix, run the quoted command
git commit -am "prepare for release vX.Y.Z"
git push
git tag vX.Y.Z
git push origin vX.Y.Z
```

### FAQs

- What are supported languages?

German, Italian, Korean, Lao, Thai, Turkish, Vietnamese

- What platforms are supported?

Linux (1st class), Windows, Macos

- Why Tauri?

Smallest bundles and easy to port across different platforms.

- Why not GTK or Qt++?

I value my sanity, thank you
