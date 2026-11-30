# OpenCode 对话宽度调节

[English](README.md) · **简体中文**

拖动 OpenCode Desktop 消息栏的任一侧，就能把对话拉宽或收窄。消息和输入框会同步调整宽度并保持居中，切换会话或重开窗口后仍会使用你保存的宽度。

## 快速开始

已在 Windows 上的 **OpenCode Desktop 2.4.3** 验证。在终端执行：

```sh
opencode plugin add "github:LeakDog/opencode-conversation-width#main"
```

在 OpenCode Desktop 的 **设置 → 扩展 → 插件** 中确认 `opencode-conversation-width` 已启用。打开一个对话，在消息栏左右两侧的留白中找到可拖动的竖线。

## 操作方式

| 目的 | 操作 |
| --- | --- |
| 调整并保存宽度 | 拖动任一侧手柄，向外拉宽、向内收窄，松手保存。 |
| 取消本次拖动 | 松手前按 `Esc`。 |
| 恢复 OpenCode 的宽度预设 | 双击任一侧手柄，或聚焦手柄后按 `Enter`。 |
| 用键盘调整宽度 | 按 `Tab` 聚焦手柄，再按 `←` / `→` 调整；按 `Home` 调到最窄，按 `End` 调到最宽。 |

窗口或对话栏太窄时，手柄会隐藏。空间足够后，会恢复先前保存的宽度。

## 右侧栏宽度

拖动右侧栏分隔线，可调整所有已联动会话的共享宽度。右侧栏标签页旁的锁按钮只锁定或解锁当前会话。解锁后，当前会话使用 OpenCode 原生的宽度控制。

在 **设置 → 通用 → 右侧栏宽度** 可以更改未单独设置的会话是否默认联动，初始为开启。共享宽度和各会话的选择会分别保存。

## 从本地目录安装

如果命令行提示 `git dep preparation failed`，或你想直接加载本地副本，可以用这种方式。仓库已包含可直接加载的 `dist/gui-experimental.cjs`，无需构建。

```sh
git clone https://github.com/LeakDog/opencode-conversation-width.git
```

将克隆目录的绝对路径追加到全局 `~/.config/opencode/opencode.json(c)` 的 `plugins` 数组。把示例路径换成你的实际路径，并保留已有条目：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["C:/Projects/opencode-conversation-width"]
}
```

## 常见问题

- **找不到插件，或插件加载失败：** 切换到 OpenCode Desktop 自带的服务器，再检查 **设置 → 扩展 → 插件**。如果显示加载错误，可在那里选择 **重新加载**。
- **插件已启用，但看不到手柄：** 拉宽窗口，或关闭对话旁的面板，给消息栏腾出空间。
- **升级客户端后：** 插件使用 OpenCode 的[实验性 GUI SDK](https://opencode.ai/docs/build/plugins/gui)，并依赖会话布局。新版本的客户端可能需要更新插件。

## 从源码构建

在仓库根目录执行（已用 Node.js 26 验证）：

```sh
npm ci
npm run typecheck
npm run build:gui
```

请保留 `build:gui` 这个脚本名：即使仓库已有构建产物，名为 `build` 的脚本也会让 npm 在通过 Git 安装时进入依赖准备流程。
