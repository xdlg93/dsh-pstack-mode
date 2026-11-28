# pstack mode

给 DeepSeek Harness 增加一个名为 **pstack** 的 agent preset。装上它，新会话可以直接以 pstack 的工作方式开始，不必每次先打 `/poteto-mode`。

## 它做了什么

- **persona**：把 pstack 的路由规则写进系统提示——先复述目标、做决定时点名原则、非平凡任务走 `poteto-mode` 技能和它的 playbook、用 `subagent` 加文件路径委派、对着真实产物验证。
- **完整工具集**：bash、文件读写与搜索、后台任务、定时任务、goal、plan mode、上下文压缩、子 agent 与 workflow、提问、todo、web、office、present。它不是裁剪过的 agent。
- **技能目录保持共享**：技能来自 `dsh-pstack` 这个 bundle，由它在 Host 层注册。本 bundle 自己不带技能。

## 安装

1. 先装 [dsh-pstack](https://github.com/xdlg93/dsh-pstack)。没有它，模式能选但没有 pstack 技能。
2. 在 **Plugins → Discover → Add index source** 添加 `https://xdlg93.github.io/dsh-pstack/index.json`，然后安装 **pstack mode**。
3. 开一个新会话，在模型/推理档位旁的预设菜单里选 **pstack**。

安装不会改变已经打开的会话——会话保留它启动时的 preset revision，必须新开一个。

## 它不做什么

- 不安装技能，那是 `dsh-pstack` 的职责。
- 不锁定模型。技能默认继承会话模型，只有角色需要时才在调用处传 `provider`/`model`。
- 不默认开启 plan mode，`/plan` 在模式内仍可用。

## 实现

`cordis.patch.yml` 插入一条 `@deepseek-ai/dsh-agent-preset` 声明，`id` 为 `pstack`。插件列表照抄内置的 `standard` preset，只替换 persona。没有运行时代码，本 bundle 就是一条声明加一份文档。

因为是照抄的清单，将来 DSH 给 `standard` 加插件时，这个 preset 不会自动跟上，需要在这里同步。这是刻意的——一个会悄悄长出新工具的模式，不是你验证过的那个模式。

## 许可

MIT。pstack 版权归 Lauren Tan，本仓库只是围绕移植版技能声明了一个 preset。
