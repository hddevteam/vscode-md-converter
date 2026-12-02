# Markdown 转 Word 图片与 Mermaid 支持开发计划（TDD）

> **状态：未完成**
>
> 当前仍为开发计划。链接、图片和 Mermaid 的实际渲染、资源下载、失败降级、配置及对应测试均未实现；验收清单需保持未勾选状态。

## 1. 背景与目标

当前 `Markdown -> Word` 转换链路已支持标题、段落、列表、表格、引用、代码块等基础能力，但对以下内容仍缺少真正的文档级输出支持：

- Markdown 图片语法 `![alt](src)`
- Markdown 普通链接 `[text](url)` 的 Word 超链接落地
- Mermaid fenced code block（如 ```` ```mermaid ````）的图表渲染与嵌入

现状问题：

- 图片语法当前不会真正嵌入 `.docx`，只会被当作普通文本的一部分。
- Mermaid 代码块当前只会按普通代码块输出，无法在 Word 中生成图示。
- 普通链接也尚未真正渲染成 Word 超链接关系。

本计划的目标是以 **TDD（Red -> Green -> Refactor）** 方式，为 `Markdown -> Word` 转换器增加资源型内容支持，并确保不破坏既有转换能力。

### 目标

1. 支持将 Markdown 本地图片嵌入生成的 Word 文档。
2. 支持将 Markdown 远程图片下载后嵌入 Word 文档。
3. 支持将普通 Markdown 链接渲染为 Word 可点击超链接。
4. 支持将 Mermaid 图表渲染后嵌入 Word 文档。
5. 对图片加载失败、Mermaid 渲染失败等场景提供稳定降级，不影响整份文档输出。
6. 通过分阶段 TDD 保证每个阶段都可验证、可回归、可重构。

## 2. 非目标

以下内容不纳入 V1 范围：

- HTML `<img>` 标签支持
- reference-style image / link 的完整支持
- data URI/base64 图片支持
- GIF 动画保真输出
- Mermaid 高级主题定制、样式面板或用户可视化配置界面
- 段落中“文字 + 图片 + 文字”严格内联混排渲染
- 通用 Markdown AST 引擎全面替换当前解析器

## 3. 范围说明与关键假设

### V1 功能范围

- 本地图片：支持相对路径和绝对路径。
- 远程图片：支持 `http/https` 下载后嵌入。
- Mermaid：支持 fenced block 中的 `mermaid` 语言标记。
- 失败降级：资源或图表处理失败时，文档仍成功导出，并保留可理解的 fallback 文本。

### 关键假设

1. 当前依赖 `docx@9.5.1` 可承载 `ImageRun` 和 `ExternalHyperlink`，无需更换 Word 生成库。
2. 允许在当前扩展中增加少量新依赖（优先轻量依赖）。
3. Mermaid 本地渲染需要先做技术验证（spike）；若本地 SVG 渲染不稳定，需要保留 fallback 路径。
4. V1 优先保证稳定输出，不追求最复杂的 Markdown 语法兼容度。

## 4. 现状分析

### 已有实现

- 入口命令：`src/commands/convertMarkdownToWord.ts`
- 核心转换器：`src/converters/markdownToWord.ts`
- 配置读取：`src/utils/fileUtils.ts`
- i18n：`src/i18n/*`
- 现有测试：
  - `src/test/unit/converters/markdownToWord.*.test.ts`
  - `src/test/unit/commands/markdownToWord.integration.test.ts`

### 现有短板

- `parseInlineFormatting()` 目前只返回 `TextRun[]`，不适合承载链接、图片等富元素。
- `parseMarkdown()` 目前将 Mermaid 代码块视为普通 `CodeBlock`。
- token 渲染逻辑基本按同步流程组织，不适合异步图片下载/渲染。

## 5. 技术设计概览

### 5.1 建议新增/调整的模块

#### 需要修改

- `src/converters/markdownToWord.ts`
- `src/types/index.ts`
- `src/utils/fileUtils.ts`
- `src/i18n/en.ts`
- `src/i18n/zh-cn.ts`
- `src/i18n/index.ts`
- `package.json`
- `package.nls.json`
- `package.nls.zh-cn.json`
- `README.md`
- `README.zh-cn.md`
- `docs/index.html`

#### 建议新增

- `src/converters/markdownAssetResolver.ts`
- `src/converters/mermaidRenderer.ts`
- `src/test/unit/converters/markdownToWord.links.render.test.ts`
- `src/test/unit/converters/markdownToWord.images.render.test.ts`
- `src/test/unit/converters/markdownToWord.mermaid.render.test.ts`
- `src/test/unit/converters/markdownToWord.images.parsing.test.ts`
- `src/test/unit/converters/markdownToWord.mermaid.parsing.test.ts`

### 5.2 逻辑职责拆分

#### A. 解析层

将 Markdown 内容解析为更明确的 token / inline element，新增重点类型：

- `Image`
- `MermaidBlock`
- `Link`（inline）

#### B. 资源层

新增图片资源解析器，负责：

- 本地路径解析
- 远程资源下载
- buffer / mime / 尺寸信息归一化
- 错误转统一 fallback 信息

#### C. 渲染层

负责把 token 渲染为 `docx` 元素：

- `ExternalHyperlink`
- `ImageRun`
- fallback `Paragraph`

### 5.3 配置项建议

新增配置：

- `documentConverter.markdownToWordEmbedRemoteImages`（默认 `true`）
- `documentConverter.markdownToWordRenderMermaid`（默认 `true`）
- `documentConverter.markdownToWordImageMaxWidth`（默认 `600`）
- `documentConverter.markdownToWordKeepFallbackText`（默认 `true`）

## 6. TDD 开发原则

本功能必须采用严格 TDD 流程：

1. **Red**：先写失败测试，明确一个行为。
2. **Green**：只实现最小代码让该测试通过。
3. **Refactor**：在测试保护下整理结构、抽模块、改善命名与复用。

实施约束：

- 每一轮只解决一个清晰行为，不同时跨越多个大功能。
- 先写测试再写实现，不允许“实现完再回补测试”。
- 每个 phase 完成时必须运行相关测试。
- 每个 phase 尽量形成独立 commit。

## 7. 分阶段交付计划

## Phase 0：准备阶段（基线与测试辅助）

### 目标

建立可复用的 docx 检查辅助能力，确保后续测试易写、易读、易回归。

### Red

- 暂不新增业务失败测试，先补测试辅助函数与样例资源。

### Green

- 补测试工具函数：
  - 读取 `word/document.xml`
  - 读取 `word/_rels/document.xml.rels`
  - 列出 `word/media/*`
- 准备最小图片样例文件（建议放测试 temp 或 fixture 目录）。

### Refactor

- 统一测试 helper，避免各测试文件重复 zip 解压逻辑。

### 完成标准

- 后续测试文件均可复用统一 helper。

---

## Phase 1：链接支持（低风险热身阶段）

### 目标

先把普通 Markdown 链接转换为 Word 超链接，为“inline 富元素渲染”建立基础通路。

### 先写失败测试（Red）

新增测试：

1. `[OpenAI](https://openai.com)` 应在 `document.xml.rels` 中产生 hyperlink relation。
2. 链接文本应保留在 `document.xml` 中。
3. 普通文本段落不应因链接支持而结构损坏。

### 最小实现（Green）

- 在内联解析流程中识别基础链接语法。
- 渲染为 `ExternalHyperlink`。
- 暂不处理复杂嵌套样式。

### 重构（Refactor）

- 将现有 `parseInlineFormatting()` 向结构化 inline element 方向演进。

### 完成标准

- 链接测试通过。
- 既有 `markdownToWord` 相关测试不回归。

---

## Phase 2：本地图片支持

### 目标

支持本地图片嵌入 Word，包含存在与缺失两条路径。

### 先写失败测试（Red）

新增测试：

1. `![alt](./sample.png)` 应写入 `word/media/*`。
2. 图片资源存在时，`document.xml` 中应有 drawing/image 引用。
3. 图片缺失时：
	- 转换结果仍成功
	- 文档中出现 fallback 文本

### 最小实现（Green）

- 新增本地图片解析与读取。
- 先按“图片独立成段”策略输出。
- 先支持 `png/jpg/jpeg`。
- 默认按最大宽度限制缩放。

### 重构（Refactor）

- 抽出 `markdownAssetResolver.ts`。
- 将图片相关错误归一化为统一 fallback 数据结构。

### 完成标准

- 本地图片嵌入测试通过。
- 缺失图片降级测试通过。

---

## Phase 3：远程图片支持

### 目标

支持远程图片下载并嵌入 Word，同时保证网络失败不影响整份文档输出。

### 先写失败测试（Red）

新增测试：

1. mock 远程图片下载成功时，docx 中生成媒体文件。
2. mock 404/超时/非图片返回时：
	- 转换不失败
	- 出现 fallback 文本

### 最小实现（Green）

- 支持 `http/https` 资源拉取。
- 增加超时控制和基本 MIME 校验。
- 允许通过配置关闭远程图片嵌入。

### 重构（Refactor）

- 统一本地与远程图片资源接口。
- 优化错误信息和日志结构。

### 完成标准

- 远程图片成功/失败测试均通过。
- 无真实公网依赖（通过 mock 保证稳定性）。

---

## Phase 4：Mermaid 识别与失败降级

### 目标

先不追求图成功渲染，先确保 Mermaid block 被正确识别，并在渲染失败时优雅降级。

### 先写失败测试（Red）

新增测试：

1. ```` ```mermaid ```` block 应被识别为独立 Mermaid 类型。
2. Mermaid 渲染器失败时：
	- 整体转换成功
	- 文档中保留错误提示与/或原始 Mermaid 源码

### 最小实现（Green）

- 在代码块解析中识别 `language === 'mermaid'`。
- 引入 Mermaid 渲染接口，但初始可先返回失败，走 fallback。

### 重构（Refactor）

- 将 Mermaid 与普通代码块渲染逻辑彻底拆开。

### 完成标准

- Mermaid block 识别测试通过。
- Mermaid fallback 测试通过。

---

## Phase 5：Mermaid 真渲染

### 目标

将 Mermaid 文本渲染为图片并嵌入 Word。

### 先写失败测试（Red）

新增测试：

1. 合法 Mermaid 图表转换后，`word/media/*` 中存在生成图像资源。
2. 文档结构仍有效，转换结果成功。

### 最小实现（Green）

- 在 `mermaidRenderer.ts` 中实现 Mermaid -> SVG（或必要时 PNG）输出。
- 将渲染结果接入 `ImageRun`。

### 重构（Refactor）

- 提取渲染缓存/尺寸计算（如必要）。
- 统一 Mermaid 与普通图片的插图渲染路径。

### 完成标准

- Mermaid 成功渲染测试通过。
- Mermaid 失败降级路径不回归。

---

## Phase 6：配置、文档与发布同步

### 目标

将新能力补齐到配置、国际化、README、网站与变更记录。

### 先写失败测试（Red）

- 如配置读取逻辑存在单测，可新增配置默认值/读取测试。

### 最小实现（Green）

- 更新 `package.json` 配置项。
- 更新 `package.nls.json` / `package.nls.zh-cn.json`。
- 更新 i18n 文案。
- 更新 `README.md` / `README.zh-cn.md`。
- 更新 `docs/index.html` feature 描述。
- 更新 `CHANGELOG.md`。

### 重构（Refactor）

- 统一文案命名。
- 确保中英文描述一致。

### 完成标准

- 配置可读取、文案齐全、文档同步完成。

## 8. 自动化测试计划

### 8.1 单元测试

重点覆盖：

- Markdown 图片语法识别
- Mermaid block 识别
- 链接解析
- 本地/远程图片资源解析
- Mermaid 渲染失败 fallback

### 8.2 结构测试（docx XML / media）

重点覆盖：

- `document.xml`
- `document.xml.rels`
- `word/media/*`

### 8.3 集成测试

重点覆盖：

- 真实 Markdown 文件转换到 `.docx`
- 包含图片和 Mermaid 的混合文档
- 大文档不回归

### 8.4 回归测试范围

每阶段至少运行：

- 相关新增测试
- 现有 `markdownToWord` 相关测试集
- 编译与 lint

建议执行：

- `npm run compile`
- 相关测试文件或全量 `markdownToWord` 测试

## 9. 验收清单

- [ ] 普通 Markdown 链接在 Word 中可点击
- [ ] 本地图片可嵌入 Word 文档
- [ ] 远程图片可下载并嵌入 Word 文档
- [ ] 资源失败不影响整份文档输出
- [ ] Mermaid 图表可渲染并嵌入 Word 文档
- [ ] Mermaid 渲染失败时可优雅降级
- [ ] 现有 Markdown 转 Word 功能无明显回归
- [ ] 配置项、中英文文档、网站说明已同步更新

## 10. 风险与回滚

### 主要风险

1. **Mermaid 本地渲染稳定性不足**
	- 影响：无法稳定生成图表图片
	- 缓解：先实现 fallback，再做真实渲染；必要时延后 Mermaid 真渲染阶段

2. **远程图片带来超时或网络不确定性**
	- 影响：转换耗时增加或请求失败
	- 缓解：使用超时控制、mock 测试、失败降级

3. **inline 解析重构引入已有格式回归**
	- 影响：粗体/斜体/列表等已有能力受损
	- 缓解：保留现有测试并增加链接/图片回归覆盖

4. **依赖增加导致扩展包体积或兼容性问题**
	- 影响：安装或运行体验下降
	- 缓解：优先轻量依赖，Mermaid 先做 spike 验证

### 回滚策略

- 如 Mermaid 真渲染实现不稳定，可仅保留 Mermaid fallback 支持，不阻塞图片功能上线。
- 如远程图片问题较多，可通过配置关闭远程图片嵌入。
- 所有功能按 phase 小步提交，确保可按 commit 级别回滚。

## 11. 提交策略

建议至少按 phase 切 commit：

1. `test(markdown-word): add hyperlink rendering tests`
2. `feat(markdown-word): support hyperlinks in docx`
3. `test(markdown-word): add local image embedding tests`
4. `feat(markdown-word): embed local images into word`
5. `test(markdown-word): add remote image fallback tests`
6. `feat(markdown-word): support remote image embedding`
7. `test(markdown-word): add mermaid fallback coverage`
8. `feat(markdown-word): support mermaid fallback`
9. `test(markdown-word): add mermaid rendering tests`
10. `feat(markdown-word): render mermaid diagrams into word`
11. `docs(markdown-word): update docs and website`

## 12. 后续增强（Future Work）

- 支持 HTML `<img>`
- 支持 reference-style image / link
- 支持 SVG 更细粒度兼容策略
- 支持图片 caption 样式配置
- 支持真正的段落内图片混排
- 支持 Mermaid 主题或样式配置

## 13. 已确认决策

1. 本特性必须采用 **TDD** 实施，不走“先改实现再补测试”路径。
2. 优先级顺序为：**链接 -> 本地图片 -> 远程图片 -> Mermaid fallback -> Mermaid 真渲染**。
3. V1 以“稳定输出 + 失败降级”为第一优先级。
4. 文档、配置、网站说明需与功能上线同步更新。
5. 当前判断为 **无需后端接口变更**，属于本地扩展能力增强。
