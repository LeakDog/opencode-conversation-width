# OpenCode Conversation Width

[简体中文](README.zh-CN.md)

Resize conversations in OpenCode Desktop by dragging either edge of the message column, as in DeepSeek Harness. The messages and composer resize together and stay centered.

## Install

Tested with **OpenCode Desktop 2.4.3**. The plugin uses the [experimental GUI SDK](https://opencode.ai/docs/build/plugins/gui) and depends on the conversation layout in that version. Future Desktop releases may require an update.

```sh
opencode plugin add github:LeakDog/opencode-conversation-width#main
```

In OpenCode Desktop, go to **Settings → Extensions → Plugins** and check that `opencode-conversation-width` is enabled. Then open a conversation with messages.

### Install from a local directory

```sh
git clone https://github.com/LeakDog/opencode-conversation-width.git
```

Add the clone's absolute path to the `plugins` array in your global `~/.config/opencode/opencode.json(c)`, keeping any existing entries:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["C:/Projects/opencode-conversation-width"]
}
```

The repository includes `dist/gui-experimental.cjs`, so no build is needed. Use this installation method if the CLI reports `git dep preparation failed`.

## Use

- Drag either handle outward to widen the conversation or inward to narrow it. Release to save the width across sessions and windows, or press `Esc` during the drag to cancel.
- Double-click either handle to restore OpenCode's current width preset. With a handle focused via `Tab`, use the arrow keys to adjust, `Home` or `End` to move to the minimum or maximum, and `Enter` to reset.
- The handles hide when the window or conversation pane is too narrow. Your saved width is kept for when there is room again.

## Build from source

Run these commands from the repository root (tested with Node.js 26):

```sh
npm ci
npm run typecheck
npm run build:gui
```

Keep the script named `build:gui`: a script named `build` makes npm try to build from source during Git installation, even when the bundle is already committed.
