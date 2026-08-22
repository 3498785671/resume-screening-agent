# 简历筛选 Agent

一个基于 AI 的智能简历筛选 Web 应用：上传 PDF / Word 简历或粘贴文本，根据自定义岗位要求（技能、经验、学历 + 权重）自动解析并打分，输出匹配度排名、技能匹配明细与筛选理由，并支持导出 Excel / CSV。

## 功能特性

- **简历导入**：支持上传 PDF、Word(.docx) 文件，或文本粘贴批量导入（多份之间用一行 `---` 分隔），中文/英文简历均可解析
- **岗位配置**：自定义岗位的必备技能、加分技能、最低经验年限、最低学历，以及「技能 / 经验 / 学历」三维评分权重
- **AI 自动筛选**：调用 DeepSeek 大模型解析简历并逐份打分，实时展示处理进度
- **结果可视化**：匹配度排名、关键技能匹配明细、各维度评分、筛选理由摘要、关键词高亮、逐份详情
- **导出**：一键导出 Excel / CSV
- **响应式**：适配桌面端与移动端
- **持久化**：数据与配置保存在浏览器本地（localStorage），刷新不丢失；首次打开自动载入演示数据

## 技术栈

- React 18+ · Vite · TypeScript
- React Router（HashRouter）
- DeepSeek API（`deepseek-v4-flash`）
- pdfjs-dist（PDF 解析）· mammoth（Word 解析）· SheetJS（Excel 导出）
- 纯前端 SPA，无后端依赖

## 快速开始

### 环境要求

- Node.js 18+（推荐 20+）
- npm 9+

### 安装与运行

```bash
# 1. 安装依赖
npm install

# 2. 配置 API Key
cp .env.example .env
# 编辑 .env，填入你的 DeepSeek API Key
# VITE_DEEPSEEK_API_KEY=sk-xxxxxxxx

# 3. 启动开发服务器
npm run dev
```

打开浏览器访问 `http://localhost:5173`。

### 构建

```bash
npm run build     # 产物输出到 dist/
npm run preview   # 本地预览构建产物
```

## 使用流程

1. **岗位配置**：新建岗位，填写技能要求、经验年限、学历与评分权重（或点「载入演示数据」快速体验）
2. **简历导入**：上传 PDF/Word 或粘贴文本
3. **筛选结果**：点击「开始筛选」，AI 逐份解析并评分，查看排名与明细，按需导出

## 部署

本项目为纯静态站点，构建产物（`dist/`）可部署到任意静态托管平台（如腾讯云 EdgeOne Pages、CloudBase 静态托管、GitHub Pages、Vercel 等）。

> 部署时需在构建阶段注入环境变量 `VITE_DEEPSEEK_API_KEY`，或在构建前本地准备好 `.env`。

## 安全提示

- 本应用为纯前端实现，API Key 会被打包进前端产物（浏览器可直接看到）。**请勿公开分享部署链接或使用高额度 Key**，建议使用独立、限额的测试 Key。
- `xlsx`（SheetJS）依赖存在上游已知安全公告（原型污染 / ReDoS，暂无修复版本）。本项目仅使用其「写入 / 导出」路径、不解析不可信文件，实际风险极低。

## License

MIT
