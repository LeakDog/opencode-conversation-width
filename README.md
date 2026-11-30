# OpenCode Conversation Width

给 OpenCode Desktop 的对话栏加上 DeepSeek Harness 式的宽度调节：拖动消息栏左侧或右侧的短线，消息和输入框会一起实时变宽或变窄，并保持居中。

## 使用

- 向外拖加宽，向内拖缩窄。松手后保存宽度，切换会话或重开窗口时继续使用；拖动中按 `Esc` 放弃本次调整。
- 双击任一侧手柄，恢复 OpenCode 当前的宽度预设。也可以用 `Tab` 聚焦手柄，按方向键调整、按 `Home` / `End` 调到最窄 / 最宽，或按 `Enter` 恢复预设。
- 窗口或对话栏太窄时会隐藏手柄，空间恢复后重新显示；窗口变窄不会覆盖已保存的宽度。

## 加载到 OpenCode Desktop

从 GitHub 获取插件，或直接使用已有的本地目录：

```powershell
git clone https://github.com/LeakDog/opencode-conversation-width.git
```

将本目录的绝对路径加入全局 `~/.config/opencode/opencode.json(c)` 的 `plugins` 数组，保留已有条目。例如：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["C:/Projects/opencode-conversation-width"]
}
```

保存后，在 OpenCode Desktop 的 **Settings → Extensions → Plugins** 确认 `opencode-conversation-width` 已启用，再打开一个有消息的对话。插件目录已包含可直接加载的 `dist/gui-experimental.cjs`。

如果使用 `opencode plugin add github:LeakDog/opencode-conversation-width` 遇到 `git dep preparation failed`，可用上面的克隆后配置本地目录方式。私有仓库需要 GitHub 访问权限。

适配目标为 OpenCode Desktop **2.4.3**。插件使用 [实验性 GUI SDK](https://opencode.ai/docs/build/plugins/gui)，并依赖该版本的会话布局；OpenCode 更新后可能需要重新适配。

## 从源码构建

在本目录执行（开发验证使用 Node.js 26）：

```powershell
npm ci
npm run typecheck
npm run build:gui
```

仓库已提交 GUI 构建产物。保留 `build:gui` 这个脚本名，以免 npm 把 Git 安装误判为需要从源码构建。
