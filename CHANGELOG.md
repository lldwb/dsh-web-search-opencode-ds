# Changelog

本插件的改动记在这里；版本号遵循 `.` 分段语义（大版本 = 结构性/破坏性，中版本 = 新能力，
小版本 = 修复与文档）。本文件自 0.0.15 起建立，更早的版本记录见 `git log`（各版本有 tag）。

## 0.0.16 — 2026-12-18

### 契约对齐：provider 补齐 `ready` / `title` / 本地化 `description`

- `OpenCodeSearchProvider` 新增 `title`（`OpenCode (DeepSeek)`）、`description`（`en` / `zh`
  本地化说明，供官方「网页搜索」设置页的 provider 菜单显示）与异步 `ready(llmProvider)`。
- `ready()` 只检查配置与凭据是否存在（字面量 `apiKey`、环境变量、凭据服务 `describe()` 的
  `configured`，不读取/输出密钥值、不发网络请求）；配置无效时返回 `false`。
  `overrideOfficial: false` 时透传 `llmProvider` 并跟随官方 `deepseek-official` 的 `ready()`
  （无 `ready` 时退回其 `available()`）；官方提供方缺失或抛错返回 `false`。
- `available()` 保持原有乐观语义，官方 provider 选择逻辑与 `overrideOfficial: false` 的委托
  行为不变（未删除委托）。

### 浏览器半：配置表单迁到官方行配置槽 `plugins.row.config`

- `client.js` 删除 `plugins.item`（官方内置插件配置槽）注册，改为
  `plugins.row.config`，key 为 `dsh-web-search-opencode-ds#web-search-opencode-ds`
  （包名#行 id）。不再写 `id` / `order` / `label`，保留 `locale` 与
  `inject: () => card.inject()`。
- 组件沿用 `PluginConfigViewProps` 的 `view: 'summary' | 'page'`：summary 返回一句描述，
  page 渲染 `SettingsForm`；设置命名空间仍为 `web-search-opencode-ds`，凭据刷新、表单订阅与
  `whileServed` 生命周期不变。
- 新增 `test/client-slot.test.mjs`：断言 `plugins.item` 不再出现、槽位名/key/无 list 字段、
  face 动作与 `view` 两种渲染；`test/parse.test.mjs` 补充 `ready()`、委托 `ready()`、
  `title`/`description` 断言。

### 文档：对齐官方「网页搜索」设置页当前交互

- README 更新设置页入口（设置 → 插件 → 已安装 → 组合包 `dsh-web-search-opencode-ds` →
  `web-search-opencode-ds` 行的「配置」）；官方页面改为 Search/Fetch provider 双菜单
  （通过 `web/listProviders()` 列出 `OpenCode (DeepSeek)`），删除过时的「使用 Search API
  开关」及 order 40/41 描述；来源判定补充 `deepseek-search-api` 也不写
  `web/deepseek-search-llm-request` 的说明。

### 验证

- `node --test "test/**/*.test.mjs"`：全部通过（`parse.test.mjs` + `client-slot.test.mjs`）。
- devkit 静态门禁：`check-client-bundle.mjs`、`check-plugin-locale.mjs`、`check-tool-names.mjs`
  通过；`node --check index.js client.js` 通过。
- 真实 web 沙箱中的 UI 挂载验收未在本次执行（发布前统一验证）。

## 0.0.15 — 2026-11-27

### 建立 CHANGELOG
- 新增本文件；README 增加「变更历史」指针；`package.json` 的 `files` 收录 `CHANGELOG.md`。

## 0.0.14 — 2026-11-26

### 修复复核问题
- README 里「模型目录」那条改成不含具体模型名的现状表述：去掉会随目录变化的当日结论
  （某模型在目录里却不搜、某模型已被移除仍可搜等），保留「`/models` 里有 ≠ 真会搜索，以实际
  是否产生 Sources 为准」。

## 0.0.13 — 2026-11-26

### 文档
- 恢复配置表中 `apiVersion` 的真实默认值 `2023-06-01`（它是 Anthropic Messages 的 API 版本号，
  不是记录日期；门禁已支持协议版本常量形态，不再误判）。

## 0.0.12 — 2026-11-26

### README 只描述当前版本
- README 整理为只描述当前版本：删掉「实测验证结论」（含各日期小节与「由此得到的硬结论」）、
  按版本分节的历史叙述与过期的故障排查长表；章节去掉编号，改为陈述当前能力、安装、凭据配置、
  设置页、配置项参考、请求契约要点、自检与已知限制。
