# Rokid Prism



**English** / [中文](#中文)


## What is Prism?

Prism lets you run AI coding agents where they work best — on your desktop — and stay in control from anywhere. Keep Claude Code, Codex, Hermes, or OpenClaw running on your Mac or PC, then pick up your phone or put on your Rokid glasses to check progress, continue the conversation, answer approval requests, or start new tasks.

The prism-rokid organization hosts the open-source part of that ecosystem: the **PluginBridge SDK** (this repository) and the **official agent plugins** that connect Prism to local agents.

**Naming inspiration**: Like a prism splitting light, Prism scatters your tasks and links them to your agents. And just as a spectrum holds countless bands of light, agents can be extended without limit through plugins.

## Features

- **Full visibility** — an Agent → project → thread tree with online / working status, plus usage stats such as token spend, remaining quota, and day streaks
- **Continue conversations remotely** — send messages and attachments, and follow the full conversation stream rendered with Markdown, tool calls, and step-by-step progress
- **Stay in control** — switch models, reasoning effort, and permission modes; interrupt a running task at any time
- **Approvals & planning** — resolve permission requests, manage queued messages, run agents in plan mode, and set or pause goals
- **Timely notifications** — Web Push alerts for approval requests and task completion
- **Multilingual** — English, 简体中文, 日本語

## Two ways to use Prism

- **Prism Panel (PWA)** — open <https://prism-panel.rokid.com> in a mobile or desktop browser and add it to your home screen. Install once, manage remote tasks from anywhere.
- **Rokid Glasses AIUI** — the recommended companion for Rokid glasses. Collaborate on remote tasks hands-free, any time and anywhere, right from your glasses.

## How it works

```mermaid
flowchart LR
    M["📱 Phone / Panel"]
    G["🕶️ Rokid Glasses (AIUI)"]
    C["Prism Cloud<br>(API + Realtime)"]
    H["Prism Hub<br>(desktop app)"]
    P["Plugin"]
    A["Native agent app<br>(Claude Code, Codex, ...)"]

    M --> C
    G --> C
    C <--> H
    H <--> P
    P <--> A
```

Your devices talk to the Prism cloud, the cloud talks to the Prism Hub running on your desktop, and the Hub drives each agent through a plugin. The cloud and desktop layers ship as part of the Prism product — **this organization open-sources and maintains the plugin layer**.

## The prism-rokid organization

| Repository | What it does |
| --- | --- |
| **prism-plugin-sdk** (this repository) | The PluginBridge SDK for building plugins — published as a Go module (`github.com/prism-rokid/prism-plugin-sdk`), an npm package (`@prism-rokid/pluginbridge-plugin-sdk`), and a PyPI package (`rokid-pluginbridge-plugin-sdk`). Also defines the plugin manifest schema and conformance suite. |
| [prism-plugin-claude-code](https://github.com/prism-rokid/prism-plugin-claude-code) | Official Claude Code plugin — protocol-native, speaking ACP to a local `claude` runtime |
| [prism-plugin-codex](https://github.com/prism-rokid/prism-plugin-codex) | Official Codex plugin — automates Codex Desktop to browse sessions, read history, and continue threads |
| [prism-plugin-hermes](https://github.com/prism-rokid/prism-plugin-hermes) | Official Hermes plugin — remote sessions via the Hermes gateway |
| [prism-plugin-openclaw](https://github.com/prism-rokid/prism-plugin-openclaw) | Official OpenClaw plugin — protocol-native against the OpenClaw gateway |

Plugins connect in one of two ways: **protocol-native** plugins talk to the agent through its own protocol (an API, RPC, or CLI), while **desktop-automation** plugins drive the agent's desktop app when no protocol is available. Plugins are distributed as GitHub Releases; the Hub discovers, installs, and updates them automatically.

### Publish through the Prism Plugin Registry

The Prism Plugin Registry lets a plugin published on GitHub be reviewed and, once approved, discovered by Prism Hub and Prism Panel. A plugin developer owns the source repository and GitHub Releases. Prism operates the Registry, its GitHub App, webhook endpoint, review process, and optional artifact backup.

#### 1. Install the GitHub App and request review

The **Prism Plugin Registry** GitHub App is not currently listed in GitHub Marketplace. To connect a repository, open [Prism Plugin Registry on GitHub](https://github.com/apps/prism-plugin-registry) and select **Install**. An administrator of the GitHub organization or repository should install the existing App and select only the plugin repository.

After installation, send the Prism maintainers the repository URL and the plugin ID from `pluginbridge-plugin.yaml` so the plugin can enter the review process. If your organization restricts GitHub App installations, ask an organization owner to complete the installation from the same link.

Plugin developers do **not** create a GitHub App, configure a webhook URL or webhook secret, generate an App private key, or receive a GitHub personal access token for this integration.

The App is maintained by Prism with these repository permissions:

- `Metadata: Read-only` and `Contents: Read-only`, to verify the published Release and its assets.
- `Checks: Read & write`, to report the review result on the Release tag.
- The `Release` webhook event, delivered directly from GitHub to the Prism Registry.

Repository access is limited to the selected plugin repository. The App does not need write access to source code, Actions, issues, pull requests, or repository settings.

#### 2. Publish a Release

Create an immutable GitHub Release that is neither a draft nor a prerelease. Its tag must be `v<semver>` (for example, `v1.2.3`) and its assets must include:

- `plugin-release.json`, conforming to [`conformance/plugin-release.schema.json`](conformance/plugin-release.schema.json).
- The platform installation archives named by `plugin-release.json`.
- A `plugin_id` and version that match the manifest and Release tag.

Use the reusable [`actions/create-release-metadata`](actions/create-release-metadata/action.yml)
in the release workflow to generate `plugin-release.json`. It copies the common display
fields from `pluginbridge-plugin.yaml` (`display_name`, `description`, `icon_url`, and
`icon_svg_url`) and emits empty strings for optional fields that are not configured yet.
Do not maintain a plugin-specific metadata generator. For local builds, the same generator
is available as `npm run create-release-metadata -- <artifacts-directory>` in the Node SDK.

Publishing the Release emits GitHub's `release.published` event. The Registry verifies the webhook signature, repository, tag, manifest, assets, and checksums. A valid event creates or updates a pending plugin and pending Release; it does not make the plugin public yet. A changed release must use a new version and a new tag. Do not replace assets for a published tag.

#### 3. Review and visibility

Prism reviews the plugin directory first, then each Release. Only an approved plugin with an approved stable Release appears in the Hub and Panel catalogs. The Registry publishes a **Prism Plugin Registry** Check on the Release tag after a review decision:

| Check result | Meaning | What to do |
| --- | --- | --- |
| `success` | The Release is approved and available to users. | No action required. |
| `failure` | The plugin or Release was not approved. | Open the Check details to read the reviewer reason, then publish a corrected new version. |
| `neutral` | A previously approved Release was withdrawn. | Do not use that version; publish a replacement Release if appropriate. |

#### Download and credential boundaries

GitHub Release is always the primary download source. Prism may create a verified, immutable OSS/CDN backup after publication; Hub uses it only when the GitHub asset cannot be fetched and still verifies the Registry-provided SHA-256 before installation.

Plugin developers upload only to GitHub Releases. They never receive or configure Registry administrator credentials, webhook secrets, GitHub App private keys, OSS credentials, or CDN credentials. Do not place any of those values in repository code, GitHub Actions secrets or variables, artifacts, or issue comments.

## About this SDK

The PluginBridge SDK is everything you need to build a Prism plugin in Go, TypeScript/Node.js, or Python. A plugin is a small program described by a `pluginbridge-plugin.yaml` manifest; the Prism Hub launches it and speaks the PluginBridge v4 protocol to it over JSON-lines stdio. All three SDKs expose the same `serve` entry point — you implement handlers with idiomatic language-native types, and the SDK converts them to the locked snake_case wire protocol.

| Language | Distribution | Install |
| --- | --- | --- |
| Go | `github.com/prism-rokid/prism-plugin-sdk` | `go get github.com/prism-rokid/prism-plugin-sdk@v0.1.1` |
| Node.js | `@prism-rokid/pluginbridge-plugin-sdk` | `npm install @prism-rokid/pluginbridge-plugin-sdk@0.1.1` |
| Python | `rokid-pluginbridge-plugin-sdk` | `pip install rokid-pluginbridge-plugin-sdk==0.1.1` |

```go
import pluginbridge "github.com/prism-rokid/prism-plugin-sdk"
```

```ts
import { serve } from "@prism-rokid/pluginbridge-plugin-sdk";
// CommonJS: const { serve } = require("@prism-rokid/pluginbridge-plugin-sdk");
```

```python
from pluginbridge import serve
```

### Repository layout

- `example/` — a minimal working Go plugin (`main.go` + manifest)
- `node/` — the TypeScript/Node.js SDK, with its own [README](node/README.md) and `node/example/`
- `python/` — the Python SDK, with its own [README](python/README.md), tests, and `python/example/`
- `conformance/` — the strict JSON Schemas for plugin manifests and release metadata, plus validation fixtures
- `actions/validate-official-manifest` — a reusable GitHub Action that enforces the official manifest rules in plugin release workflows
- `.agents/skills/prism-plugin-maintainer/` — the shared local diagnosis and contribution Skill
- `scripts/install-maintainer-skill.py` — copies the Skill into a new or existing plugin checkout
- `actions/create-release-metadata` — a reusable GitHub Action that generates the checked release metadata

### Node module formats

`@prism-rokid/pluginbridge-plugin-sdk` exports both ESM and CommonJS entry points.
Use `import` from ESM or `require` from CommonJS; TypeScript declarations are
shared. The `/desktop-automation-runtime` and `/cdp-runtime` subpaths remain
CommonJS for existing Codex and Hermes adapters.

### Manifest contract

[`conformance/manifest.schema.json`](conformance/manifest.schema.json) is the
strict JSON Schema for a PluginBridge v4 manifest. It permits legacy plugins
to omit icons, but official plugin release CI must require both `icon_url` and
`icon_svg_url`. The same official release check requires `schema_version: 1`
and `plugin_protocol_version: "4"`; the base schema leaves them optional only
for legacy and third-party compatibility.

- `icon_url`: optional absolute HTTPS bitmap URL (max 1024 characters).
- `icon_svg_url`: optional absolute HTTPS SVG URL (max 1024 characters).
- `runtime_dependencies.node`: optional semver range such as
  `>=22.0.0 <23.0.0`.
- `command`: can reference the Hub-managed Node binary only as
  `${runtime.node}`; it is never expanded by the SDK.

The SDK deliberately does not fetch, inline, inspect, or execute SVG files.

[`conformance/plugin-release.schema.json`](conformance/plugin-release.schema.json) defines the signed/checked release
metadata consumed by the Hub registry. Its display fields are optional for compatibility;
the shared generator always emits them, using empty strings when a plugin has not configured
an optional description or icon.

#### Packaged WebView on macOS

To expose a local window for sign-in or recovery, include `webview` in the
plugin's runtime modes. These manifest settings select it by default.

```yaml
runtime_modes: [webview]
default_runtime_mode: webview
```

Put `WebView.app` at the install archive root alongside the manifest. A package
with exactly one top-level `.app` can use that bundle's own name. Set
`CFBundleExecutable` in `Contents/Info.plist` to the filename of the
executable in `Contents/MacOS`.

A compatible Prism Hub shows **Open WebView** on the plugin card when
`webview` is selected, even if the adapter is unavailable. The plugin handles
sign-in and session state.

#### Shared ChatGPT desktop on macOS

For an agent surface inside the Hub-managed ChatGPT window, follow the
[shared desktop integration guide](docs/shared-chatgpt-desktop.md). It covers
manifest discovery, local binding, companion compatibility, conversation capabilities, and
end-to-end verification.

### Release

Tags of the form `v*` validate all three SDKs, build Go and Node artifacts,
and publish npm and PyPI through OIDC trusted publishing. Configure npm trusted
publisher and PyPI trusted publisher for this repository before tagging.

This repository's npm configuration defaults to the npmmirror registry for
dependency installation. The release workflow explicitly switches publishing
to the official npm registry, as required by npm Trusted Publishing.

## Local diagnosis and contribution Skill

Every official plugin repository includes [`prism-plugin-maintainer`](./.agents/skills/prism-plugin-maintainer/SKILL.md).
It guides an agent through inspecting open-source plugin code locally, reproducing
the problem, making a focused fix, and running the checks that support the result.
If the local checkout cannot establish a reliable fix, it prepares a complete,
sanitized Issue draft with the evidence and attempted diagnostics.

The Skill is agent guidance, not a background uploader or a runtime SDK feature.
Open the source checkout in an agent that discovers `.agents/skills`, or explicitly
ask your agent to read the linked `SKILL.md`. Local diagnosis uses your chosen
agent and its model provider under their existing data and usage settings; it
does not imply offline processing. Only provide the files and sanitized diagnostic
information needed for the task.

Installation, reading this README, or asking for a local fix does not grant
permission to publish. By default, the agent delivers a local fix or an Issue
draft. Before requesting authorization, it prepares the diff, actual check
results, target repository and branch, title, and sanitized body for review.
You may authorize one complete PR workflow (commit, push, and PR creation), or
explicitly authorize automatic Issue creation if local diagnosis cannot resolve
the problem. Existing authorization is reused within its scope; new targets or
operations require additional consent. GitHub authentication and repository
permissions are also required. Public repositories make submitted material
public; credentials, tokens, private paths, and unsanitized logs must never be
copied into a PR or Issue. You may decline or withdraw publication permission
and keep the local result.

When starting a new plugin from the Go, Node, or Python examples, run this from
the SDK source checkout (Python 3 required; the target directory must exist):

```bash
python3 scripts/install-maintainer-skill.py /path/to/new-plugin
python3 scripts/install-maintainer-skill.py --check /path/to/new-plugin
```

The installer creates the required directories and refuses to overwrite
different existing files. Review customizations before using `--update` to
refresh SDK-managed files; extra plugin-specific files are retained. Keep the
copied directory in the plugin repository so contributors receive the same
workflow without a separate SDK checkout. Installing the Go/npm/PyPI SDK package
alone does not install or activate repository Skills.

## Contributing

There are two great ways to help Prism support more agents, better:

### 1. Adapt a plugin when an agent updates

Agents move fast — a new release can change menus, UI, or behavior. If an agent you use has updated and its Prism plugin no longer keeps up, that's a perfect contribution: open an issue on the plugin's repository describing what changed, or submit a pull request adapting the plugin yourself.

### 2. Create a plugin for a new agent

Want Prism to support an agent that isn't covered yet? Create a new repository, build a plugin with this SDK, publish a release, and submit it to the Hub's plugin registry. Once registered, every Prism user can discover and install your plugin. The [manifest contract](#manifest-contract) above and the examples in `example/`, `node/example/`, and `python/example/` are the place to start.

Improvements to the SDK itself — new helpers, docs, bug fixes — are welcome here too: fork → branch → pull request.

**Pull requests**: please follow [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `chore:`) as the existing history does. All public repositories in the organization are MIT licensed, and contributions are accepted under the same license.

## License

[MIT](./LICENSE)

---

# 中文

**[English](#what-is-prism)** / **中文**



## Prism 是什么？

Prism 让你能从手机等移动设备连接桌面端Agent。让 Codex、Hermes 或 OpenClaw 在你的 Mac 或 PC 上持续工作，然后拿起手机、或戴上 Rokid 眼镜，随时随地查看进度、继续对话、处理审批，或发起新任务。

Prism-Rokid 组织托管这个生态的开源部分：**PluginBridge SDK**（本仓库）与连接 Prism 和本地智能体的**官方插件**。

**命名灵感**：像棱镜分光一样，将你的任务散射链接到各个智能体。而智能体就像光谱里的频段一样，可以通过插件的形式支持无限多。

## 产品功能

- **全局可见** — Agent → 项目 → 线程三层视图，在线 / 工作中状态一目了然，还有 token 用量、剩余额度、连续使用天数等用量统计
- **远程继续对话** — 发送消息与附件，完整对话流实时渲染，支持 Markdown、工具调用与逐步执行进度
- **掌控全局** — 切换模型、推理强度与权限模式，随时中断正在运行的任务
- **审批与规划** — 处理权限审批、管理排队消息、以计划模式运行智能体、设置或暂停目标
- **及时通知** — 审批请求与任务完成的 Web Push 提醒
- **多语言** — English、简体中文、日本語

## 两种使用方式

- **Prism Panel（PWA）** — 在手机或桌面浏览器打开 <https://prism-panel.rokid.com>，即可添加到主屏幕。一次安装，随处管理远程任务。
- **Rokid Glasses AIUI** — 推荐搭配 Rokid 眼镜使用。通过眼镜随时随地进行远程任务协作，解放双手。

## 工作原理

```mermaid
flowchart LR
    M["📱 Phone / Panel"]
    G["🕶️ Rokid Glasses (AIUI)"]
    C["Prism Cloud<br>(API + Realtime)"]
    H["Prism Hub<br>(desktop app)"]
    P["Plugin"]
    A["Native agent app<br>(Claude Code, Codex, ...)"]

    M --> C
    G --> C
    C <--> H
    H <--> P
    P <--> A
```

你的设备与 Prism 云端通信，云端与运行在桌面上的 Prism Hub 通信，Hub 再通过插件驱动各个智能体。云端与桌面端随 Prism 产品发布——**本组织开源并维护的是插件层**。

## prism-rokid 组织

| 仓库 | 作用 |
| --- | --- |
| **prism-plugin-sdk**（本仓库） | 构建插件的 PluginBridge SDK，以三种语言发布：Go module（`github.com/prism-rokid/prism-plugin-sdk`）、npm 包（`@prism-rokid/pluginbridge-plugin-sdk`）、PyPI 包（`rokid-pluginbridge-plugin-sdk`）。同时定义插件 manifest 规范与一致性测试套件。 |
| [prism-plugin-claude-code](https://github.com/prism-rokid/prism-plugin-claude-code) | Claude Code 官方插件 — 协议原生，通过 ACP 对接本地 `claude` 运行时 |
| [prism-plugin-codex](https://github.com/prism-rokid/prism-plugin-codex) | Codex 官方插件 — 通过桌面自动化操作 Codex Desktop，浏览会话、读取历史、继续线程 |
| [prism-plugin-hermes](https://github.com/prism-rokid/prism-plugin-hermes) | Hermes 官方插件 — 通过 Hermes 网关实现远程会话 |
| [prism-plugin-openclaw](https://github.com/prism-rokid/prism-plugin-openclaw) | OpenClaw 官方插件 — 协议原生，对接 OpenClaw 网关 |

插件以两种方式之一接入智能体：**协议原生**通过智能体自身的协议（API、RPC 或 CLI）通信；**桌面自动化**在没有开放协议时操作智能体的桌面应用。插件以 GitHub Releases 分发，Hub 会自动发现、安装并更新它们。

### 通过 Prism Plugin Registry 发布插件

Prism Plugin Registry 负责对 GitHub 上发布的插件进行审核，并让通过审核的插件被 Prism Hub 和 Prism Panel 发现。插件开发者负责源代码仓库和 GitHub Release；Registry、GitHub App、Webhook 接口、审核流程及可选的产物备份均由 Prism 平台维护。

#### 1. 安装 GitHub App 并申请审核

**Prism Plugin Registry** GitHub App 当前尚未上架 GitHub Marketplace。请直接打开 [GitHub 上的 Prism Plugin Registry](https://github.com/apps/prism-plugin-registry)，点击 **Install** 安装。GitHub 组织或仓库管理员应安装已有的 App，并且只选择该插件仓库。

安装完成后，请将仓库 URL 与 `pluginbridge-plugin.yaml` 中的插件 ID 提交给 Prism 维护者，以进入插件审核流程。如果组织策略限制 GitHub App 安装，请让组织 Owner 使用同一链接完成安装。

插件开发者**不需要**创建 GitHub App、配置 Webhook URL 或 Secret、生成 App 私钥，也不需要为本接入创建 GitHub PAT。

该 App 由 Prism 维护，仓库最小权限为：

- `Metadata: Read-only` 和 `Contents: Read-only`：用于验证已发布的 Release 与资产。
- `Checks: Read & write`：用于在 Release Tag 上写入审核结果。
- 订阅 `Release` Webhook 事件：由 GitHub 直接投递到 Prism Registry。

App 的仓库范围仅限被选择的插件仓库；不需要源代码、Actions、Issue、Pull Request 或仓库设置的写权限。

#### 2. 发布 Release

创建不可变的 GitHub Release，不能是 draft 或 prerelease。Tag 必须为 `v<semver>`，例如 `v1.2.3`，并上传以下资产：

- 符合 [`conformance/plugin-release.schema.json`](conformance/plugin-release.schema.json) 的 `plugin-release.json`。
- 由 `plugin-release.json` 声明的各平台安装包。
- 与 manifest、Release Tag 一致的 `plugin_id` 和版本号。

发布 Release 会触发 GitHub 的 `release.published` 事件。Registry 会验证 Webhook 签名、仓库、Tag、manifest、资产及校验和。校验成功后，插件和该 Release 会进入待审核状态，不会立即公开。已发布 Tag 的内容不得替换；需要修改时请发布新版本、新 Tag。

#### 3. 审核结果与可见性

Prism 先审核插件目录，再审核每个 Release。只有“已通过的插件”及其“已通过的 stable Release”才会出现在 Hub 和 Panel 目录中。审核完成后，Registry 会在 Release Tag 上写入 **Prism Plugin Registry** Check：

| Check 结果 | 含义 | 开发者应做什么 |
| --- | --- | --- |
| `success` | Release 已审核通过，可被用户安装。 | 无需操作。 |
| `failure` | 插件或 Release 未通过审核。 | 打开 Check 详情查看审核原因，修正后发布一个新版本。 |
| `neutral` | 已通过审核的 Release 已被下架。 | 不再使用该版本；必要时发布替代 Release。 |

#### 下载与凭据边界

GitHub Release 始终是首选下载源。Prism 可在发布后为已验证产物创建不可变的 OSS/CDN 备份；仅当 Hub 无法下载 GitHub 资产时才使用备份，且安装前仍会校验 Registry 提供的 SHA-256。

插件开发者只上传 GitHub Release，不会获得或配置 Registry 管理员凭据、Webhook Secret、GitHub App 私钥、OSS 凭据或 CDN 凭据。请勿将这些内容写入仓库代码、GitHub Actions 的 Secret 或变量、构建产物或 Issue 评论。

## SDK 简介

PluginBridge SDK 提供 Go、TypeScript/Node.js、Python 三种语言开发 Prism 插件所需的一切。一个插件是由 `pluginbridge-plugin.yaml` manifest 描述的小程序：Prism Hub 启动它，并通过 JSON-lines stdio 以 PluginBridge v4 协议通信。三种语言的 SDK 都提供相同的 `serve` 入口——你用各语言的原生类型实现处理函数，SDK 负责转换为锁定的 snake_case 线协议。

| 语言 | 包 | 安装 |
| --- | --- | --- |
| Go | `github.com/prism-rokid/prism-plugin-sdk` | `go get github.com/prism-rokid/prism-plugin-sdk@v0.1.1` |
| Node.js | `@prism-rokid/pluginbridge-plugin-sdk` | `npm install @prism-rokid/pluginbridge-plugin-sdk@0.1.1` |
| Python | `rokid-pluginbridge-plugin-sdk` | `pip install rokid-pluginbridge-plugin-sdk==0.1.1` |

仓库结构：`example/` 是最小可运行的 Go 插件；`node/`、`python/` 分别是各自语言的 SDK（含独立 README 与示例）；`conformance/` 是 manifest 与 release 元数据的严格 JSON Schema 及校验夹具；`actions/validate-official-manifest` 是供插件发布流程复用的官方 manifest 校验 Action。

manifest 契约、Node 模块格式、发布流程（OIDC trusted publishing）等技术细节见上方英文部分的 [About this SDK](#about-this-sdk)。macOS 插件的本地登录或恢复入口见 [WebView 打包约定](#packaged-webview-on-macos)。与 Codex 共用 ChatGPT 托管窗口的 Agent 见 [共享桌面接入规则](docs/shared-chatgpt-desktop.md)。

## 本地问题分析与贡献 Skill

每个官方插件仓库都默认包含
[`prism-plugin-maintainer`](./.agents/skills/prism-plugin-maintainer/SKILL.md)。它指导
智能体在本地阅读开源插件代码、复现问题、实施最小修复并运行与改动匹配的检查；
如果本地无法可靠解决，则整理包含环境、复现步骤、实际与期望结果、诊断证据和已尝试
方案的脱敏 Issue 草稿。

Skill 是智能体工作指引，不是后台上传器或 SDK 运行时功能。请在支持 `.agents/skills`
发现机制的智能体中打开源码仓库；其他客户端可直接要求智能体阅读上述 `SKILL.md`。
“本地分析”指基于本地源码开展工作，仍使用你选择的智能体和模型服务商，遵循其已有的
数据处理和用量设置，并不代表离线推理。只提供本任务必需的文件和脱敏诊断信息。

安装插件、阅读 README 或要求本地修复，都不构成公开提交许可。默认只交付本地修复或
Issue 草稿；申请发布许可前先准备可审阅的 diff、真实检查结果、目标仓库和分支、标题及
脱敏正文。用户可以一次授权“commit、推送独立分支并创建 PR”整条流程，也可以明确授权
“本地无法解决时自动创建 Issue”；智能体沿用范围内的已有授权，不重复询问，新增目标或
操作才补充确认。提交还需要用户已有的 GitHub 登录和仓库权限。公开仓库中的提交内容将
公开，PR 或 Issue 不得包含凭据、令牌、隐私路径和未经脱敏的原始日志。用户可拒绝或撤回
发布许可，保留本地结果。

新插件从 Go、Node 或 Python 示例初始化后，在 SDK 源码仓库内运行以下命令
（需要 Python 3，目标插件目录须已存在）：

```bash
python3 scripts/install-maintainer-skill.py /path/to/new-plugin
python3 scripts/install-maintainer-skill.py --check /path/to/new-plugin
```

工具会创建必要目录，默认拒绝覆盖已有的不同文件；审阅插件定制后，可用 `--update` 更新
SDK 管理的文件，额外的插件专用文件会保留。复制后的目录应随插件仓库提交，这样贡献者
即使没有单独的 SDK checkout，也能获得同一套流程。仅安装 Go/npm/PyPI SDK 依赖包不会
自动安装或启用仓库 Skill。

可直接给智能体这样的任务：“请阅读 `.agents/skills/prism-plugin-maintainer/SKILL.md`，
分析这个插件故障，先完成本地修复和验证，再给我审阅 PR 草稿；无法解决时给我 Issue
草稿。”希望自动提交时，再明确授权目标仓库以及允许的 PR 流程或 Issue 兜底操作。

## 如何贡献

想让 Prism 支持更多、更好的智能体？有两种参与方式：

### 1. 智能体更新时，为插件贡献适配

智能体迭代很快——一次版本更新就可能改变菜单、界面或行为。如果你在用的智能体更新了，而对应的 Prism 插件还没跟上，这就是一个完美的贡献机会：在插件仓库提一个 Issue 说明变化，或者直接提交 Pull Request 完成适配。

### 2. 为新智能体创建插件

希望 Prism 支持尚未覆盖的智能体？创建一个新仓库，用本 SDK 开发插件，发布 Release 并提交注册到 Hub 的插件目录。注册完成后，所有 Prism 用户都能发现并安装你的插件。上手请看 [About this SDK](#about-this-sdk) 与 `example/`、`node/example/`、`python/example/` 中的示例。

SDK 本身的改进——新的辅助函数、文档、缺陷修复——同样欢迎：fork → 分支 → Pull Request。

**Pull Request**：提交信息请遵循 [Conventional Commits](https://www.conventionalcommits.org)（`feat:`、`fix:`、`chore:`），与现有提交历史保持一致。本组织所有公开仓库均采用 MIT 协议，贡献同样按 MIT 授权。

## 协议

[MIT](./LICENSE)
