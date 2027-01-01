# pstack mode

## 模式说明

按 pstack 的工程流程干活：先复述目标，再从 22 个 playbook 里选流程，用子 agent 分片，最后拿证据验收。

## 如何使用

选中 **pstack** 模式后，直接输入 `/poteto-mode` 加任务，例如：

```
/poteto-mode 修一下导出重复行，先复现再修，贴失败→通过的测试输出
```

需要单点某个技能时（这些不在 `/` 菜单里，直接说或让 poteto-mode 调用）：

| 用法 | 作用 |
|---|---|
| `/swarm` | 把任务切成 N 片并行跑，最后汇总一份报告 |
| `/arena` | 同一件事做 N 个方案，选底座再嫁接优点 |
| `/interrogate` | 多模型对抗评审，只保留跑出证据的发现 |
| `/poteto-help` | 不知道该用哪个技能时，让它指路 |


给 DeepSeek Harness 增加一个名为 **pstack** 的 agent preset。装上它，新会话可以直接以 pstack 的工作方式开始，不必每次先打 `/poteto-mode`，并且模式自带 pstack 技能。

## 它做了什么

- **persona**：把 pstack 的路由规则写进系统提示——先复述目标、做决定时点名原则、非平凡任务走 `poteto-mode` 技能和它的 playbook、用 `subagent` 加文件路径委派、对着真实产物验证。
- **完整工具集**：bash、文件读写与搜索、后台任务、定时任务、goal、plan mode、上下文压缩、子 agent、提问、todo、web、office、present。它不是裁剪过的 agent。
- **pstack 的 59 个技能随模式一起进会话**：preset 自带一个名为 `pstack-mode` 的技能 provider，读本 bundle 里的 `skills/` 目录。选中 **pstack** 预设就有 `/poteto-mode`、`/swarm`、`/arena`、`/interrogate` 和 24 条原则，不需要另外装一次。同一个 provider 还带上内置的 `dsh-doc` 技能，与内置 standard 预设保持一致。

## 安装

1. 在 **Plugins → Discover → Add index source** 添加 `https://xdlg93.github.io/dsh-pstack/index.json`，然后安装 **pstack mode**。
2. 开一个新会话，在模型/推理档位旁的预设菜单里选 **pstack**。

安装不会改变已经打开的会话——会话保留它启动时的 preset revision，必须新开一个。

## 兼容

`engines.dsh` 是一条区间：`>=0.2.1-rc.1 <0.5.0`。0.2.1 的 rc 到 0.4.x 声明兼容，0.5 不兼容。版本区间只回答「插件能不能加载」，不回答「preset 能不能挂载」，所以 preset 的插件清单在区间内每条线上都保持可挂载：

- `tool-document`、`progress-updates`、`tool-cua` 各自只在对应包能解析时才启用。`tool-document` 从 0.2.3-alpha.3 才有，`progress-updates` 从 0.4.0-alpha.1 才有，`dsh-tool-cua` 从 0.4.1-alpha.1 才有；在缺少这些包的版本上声明它们会让整份 preset 挂载失败。
- `tool-subagent` 同时写了 `modelSelection` / `modelDiscovery`（较新版本用）和 `modelSelectionSettings`（0.2.1 用）；每个版本忽略对方的键。

在 0.2.1-rc.1 上，pstack 模式没有那一版本来就没有的工具（`list_agents`、workflow 工具、document 工具、progress updates、cua），也没有 `dsh-doc` 技能。模式启动和路由需要的东西都在。

## 装与不装 dsh-pstack

本 bundle 没有任何包依赖。技能已经 vendored 进 `skills/`，取自 [dsh-pstack](https://github.com/xdlg93/dsh-pstack) 的 `v0.1.1` tag。安装时不联网、不拉任何包。npm 上的 `dsh-pstack` 属于另一个项目（`github.com/l246804/dsh-pstack`），技能布局是 `dist/pstack/skills`，本预设读不了，所以本 bundle 从不依赖那个名字。

单独再装 `dsh-pstack` 是可选的，也不会冲突：

| 已安装 | pstack 模式会话 | 标准模式会话 |
| --- | --- | --- |
| 只装 mode | 60 个技能，全部来自 mode 自己的 provider（59 个 pstack + `dsh-doc`） | 宿主技能，没有 pstack 技能 |
| mode + dsh-pstack | 同上 60 个，仍由 mode 的 provider 提供 | 59 个 pstack 技能，来自宿主 `dsh-pstack` provider |
| 只装 dsh-pstack | 不出现该预设 | 59 个 pstack 技能 |

两个 provider 名字不同（`pstack-mode` 与 `dsh-pstack`），不会争抢同名技能，所以每个技能在会话里只有一份。

mode 保留默认技能根，所以 pstack 模式会话同样能看到项目技能（`.dsh/skills`）、用户技能（`~/.dsh/skills`）和 `~/.agents/skills`。它的目录等于标准模式的目录加上 pstack 的 59 个技能。

## 它不做什么

- 不锁定模型。技能默认继承会话模型，只有角色需要时才在调用处传 `provider`/`model`。
- 不默认开启 plan mode，`/plan` 在模式内仍可用。

## 实现

两个补丁文件，因为 preset 行本身就是 entry 行：

- `cordis.patch.yml` 是 bundle 的宿主层，内容为空。把 `dsh-agent-preset` 行写在这里，会按 id 顶掉宿主的同名行，而不是挂进 preset 里。
- `presets/pstack.patch.yml` 声明 preset（`id: pstack`）。插件列表照抄内置 `standard`，只替换 persona；`skill-filesystem` 行读两个根目录：`@deepseek-ai/dsh-agent-preset` 包下的 `skills`（提供 `dsh-doc`）和本 bundle 自己的 `skills`。两条路径都用 `createRequire(baseUrl)` 相对 preset 自己的包解析，与内置预设的写法一致。

没有运行时代码，本 bundle 就是一条声明、一份 vendored 技能和一份文档。

因为是照抄的清单，DSH 改了 `standard` 不会自动传导到本 preset。两类改动后果不同：

| DSH 的改动 | 本仓库的表现 | 你怎么发现 |
| --- | --- | --- |
| 插件被改名或删除 | 旧行 import 失败，整个 preset 挂不上 | 预设菜单里没有 **pstack** |
| 插件被新增 | 模式悄悄停用旧的工具集 | 发现不了，只是少了个工具 |

`engines.dsh` 拦不住这两种：版本范围描述的是运行时，不是 preset 的内容。所以仓库带了一个检查，按**模块名**比对本 preset 与发布版 `standard`：

```bash
node scripts/check-preset-drift.mjs --dsh /path/to/deepseek-harness         # 源码树
node scripts/check-preset-drift.mjs --standard /path/to/standard.patch.yml  # 发布版
node scripts/check-preset-drift.mjs --base master=/path/to/standard.patch.yml
```

三个参数都可以重复，给多个就是同时对多个世界比对。`--standard` 标为 `published`，`--dsh` 标为 `master`，`--base` 显式指定标签——CI 用后者比对下载来的文件。比对按模块名而不是 id 路径，所以官方把几行收进分组、本 preset 摊平，不算 drift——同一个包在 `delegation/tool-subagent` 和在 `tool-subagent` 导入的是同一个东西。

本 preset 声明的每个模块，必须被**所有**比对基准提供。preset 挂载是全有全无的，只在一个世界里存在的行会让另一个世界挂载失败——这正是这个检查要抓的故障。这条规则不依赖省略表是否及时更新。

两个世界会不一致，而 preset 只能声明它们的交集。DSH `0.3.0` 从源码树里删掉了 `workflow` 工具，发布版还带着；`@deepseek-ai/dsh-progress-updates` 只在源码树里有。某一行在某个世界里不存在，在那个世界就是挂载失败，所以每一处这样的省略都登记在脚本的 `OMISSIONS` 表里，写明它缺席于哪个世界。这张表让交集变得可 review，而且它自己的理由过期时也会报：一旦 `absentFrom` 指名的那个世界开始提供该模块，检查就会提示该采纳了。

检查报五类问题：

| 类型 | 含义 |
| --- | --- |
| `stale` | 本 preset 声明了某个模块，但所有比对基准都不提供它 |
| `partial` | 本 preset 声明了某个模块，但只有部分比对基准提供它 |
| `unadopted` | 某个基准提供了它，本 preset 既没声明也没登记 |
| `registry-stale` | `OMISSIONS` 条目理由已不成立，或登记的模块又被声明了 |
| `note-stale` | `CONFIG_DIFFERENCES` 里记着某个模块，但 preset 里已没有它 |

本 bundle 有意改过配置的行登记在 `CONFIG_DIFFERENCES`。配置值不参与比对，因为这些差异正是设计的一部分。

`Preset drift` workflow 在每次 push、每次 PR、以及每天跑一次，同时比对两个世界：

- `published`：`engines.dsh` 范围内最新的已发布 DSH，从 npm 装。这是从市场装本 bundle 的用户实际运行的版本。
- `master`：从 GitHub `deepseek-ai/deepseek-harness` 的 `master` 分支拉 `packages/bundle/web-app/presets/standard.patch.yml`。这是开发者实际运行的树。

拉源码树失败会让整个 job 失败，这是有意的。跳过这个基准就只剩发布版比对，而那正是曾经「报绿、实际挂不上」的假绿。

检查报 drift 时，修法是从那一版的 `packages/bundle/web-app/presets/standard.patch.yml` 重新抄回受影响的行，保留三处有意差异，升版本号，再跑一次检查。

一个会悄悄长出新工具的模式，不是你验证过的那个模式——但一个因为别人改名就挂掉的模式，也不是你要的那个模式。

## 许可

MIT。pstack 版权归 Lauren Tan，本仓库只是围绕移植版技能声明了一个 preset。
