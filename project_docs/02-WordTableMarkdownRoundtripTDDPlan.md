# Word 表格 Markdown 往返转换修复计划与复盘

> **状态：已完成并发布**
>
> 已在 `0.5.4` 完成实现、验证和发布；实现提交为 `cf8c024`。

## 背景

Word 转 Markdown 时，DOCX 表格经 Mammoth 输出为 HTML `<table>`，原转换器只做基础 HTML 标签剥离，导致表格结构被压平成文本。修复后又暴露 Markdown 转 Word 表格解析问题：空单元格被过滤、转义管道符被误拆列，以及某些非表格管道行/畸形块语法会导致解析器不前进，最终触发 `Invalid array length`。

## 目标

1. Word -> Markdown：表格输出为 GitHub Flavored Markdown 表格。
2. Markdown -> Word：保留空占位单元格，支持 `\|` 单元格内容，不丢行列。
3. Markdown -> Word：解析器必须保证每轮前进，不能因畸形 Markdown 进入无限循环。
4. 失败时输出可转发诊断日志，但不泄露 Markdown 正文或表格内容。

## TDD 过程

### Red

- `wordToMarkdown.tables.test.ts`
  - HTML `<table>` 应转为 Markdown 表格。
  - Mammoth 常见 `<td><p>...</p></td>` 不应产生多余 `<br>`。
- `markdownToWord.tableEnhancements.test.ts`
  - Word 派生 Markdown 表格中的空占位单元格必须保留。
  - `A\|B` 不应被拆成两列。
  - 非合法表格的 `| ...` 行必须被消费，不能卡住解析器。
  - 畸形块语法应作为有限段落内容解析。
  - 诊断日志不得包含 Markdown 正文。

### Green

- Word -> Markdown 增加 HTML 表格提取与 Markdown 表格格式化。
- Markdown -> Word 表格行切分改为逐字符扫描，保留空单元格并处理转义管道符。
- `parseMarkdown()` 增加 no-progress 防护：若 `parseParagraph()` 没有推进行号，强制按普通段落消费当前行。
- 转换失败时返回 `diagnosticLog`，命令层写入 `OneClick Markdown Converter` Output Channel。

### Refactor

- 表格解析和诊断逻辑保持在现有转换器内，避免为本次窄修复引入新架构。
- 诊断只输出阶段、文件名、行数、token 统计、表格维度和 stack，不输出正文内容。

## 验证

- 真实文件 `/Users/ming/Library/CloudStorage/OneDrive-HDDevTeam/单位/2026/20260427“双一流”建设项目申报书-数智融合综合赋能平台.md`：
  - 解析阶段 1ms 完成。
  - 解析出 156 个 token、3 个表格。
  - 3 个表格行列一致。
  - 完整 Markdown -> Word 转换成功，输出 docx 大小 33594 bytes。
- `node esbuild.js` 已更新 `dist/extension.js`。

## 发布说明

版本：`0.5.4`

主要修复：

- Word 转 Markdown 表格不再被压平成普通文本。
- Markdown 转 Word 表格保留空单元格与转义管道符。
- 修复 Markdown 解析器不前进导致的 `Invalid array length`。
- 增加不泄露正文的 Markdown -> Word 诊断日志。

## 经验沉淀

- VS Code 扩展调试必须确认当前运行的是 `dist/extension.js`，修源码后要重新打包。
- `@vscode/test-cli` 启动完整 Extension Host，适合最终验证，不适合每个小步都跑。
- 对手写 Markdown parser，任何循环都必须有 no-progress 防护。
- 面对敏感文档，日志只能记录结构化元数据，不能记录正文。

