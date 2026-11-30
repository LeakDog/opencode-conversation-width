# OpenCode 对话宽度调节

[English](README.md)

像 DeepSeek Harness 一样，拖动 OpenCode Desktop 消息栏任一侧的手柄，即可调整对话宽度。消息和输入框会同步缩放并保持居中。

## 安装

已在 **OpenCode Desktop 2.4.3** 上验证。插件使用 [实验性 GUI SDK](https://opencode.ai/docs/build/plugins/gui)，并依赖该版本的会话布局；后续桌面版本可能需要重新适配。

```sh
opencode plugin add github:LeakDog/opencode-conversation-width#main
```

在 OpenCode Desktop 的 **设置 → 扩展 → 插件** 中确认 `opencode-conversation-width` 已启用，然后打开一个有消息的对话。

### 从本地目录安装

```sh
git clone https://github.com/LeakDog/opencode-conversation-width.git
```

将克隆目录的绝对路径追加到全局 `~/.config/opencode/opencode.json(c)` 的 `plugins` 数组，保留已有条目：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["C:/Projects/opencode-conversation-width"]
}
```

仓库已包含 `dist/gui-experimental.cjs`，可直接加载。如果命令行安装提示 `git dep preparation failed`，可改用这种方式。

## 使用

- 向外拖加宽，向内拖缩窄。松手后保存宽度，切换会话或重开窗口时继续使用；拖动中按 `Esc` 放弃本次调整。
- 双击任一侧手柄，恢复 OpenCode 当前的宽度预设。也可以用 `Tab` 聚焦手柄，再用方向键调整，按 `Home` 或 `End` 调到最窄或最宽，或按 `Enter` 恢复预设。
- 窗口或对话栏太窄时会隐藏手柄，空间恢复后重新显示。窗口变窄不会覆盖已保存的宽度。

## 从源码构建

在仓库根目录执行（已用 Node.js 26 验证）：

```sh
npm ci
npm run typecheck
npm run build:gui
```

请保留 `build:gui` 这个脚本名：即使仓库已提交构建产物，名为 `build` 的脚本也会让 npm 在通过 Git 安装时尝试从源码构建。
