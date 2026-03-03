# CutPro

**基于 DAG 的多 Agent 流水线，将剧本自动转化为 AI 视频提示词。**

CutPro 通过 9 个专职 LLM Agent 的分层协作，自动完成从剧本到分镜的全流程。输入剧本，输出结构化的图像/视频提示词，可直接用于任何 AI 生成工具。

[English](./README.md)

---

## 工作原理

流水线以 DAG（有向无环图）形式运行，分为五个执行层。无依赖关系的 Agent 并行执行，有依赖的 Agent 等待上游结果就绪后再启动。

```
剧本输入
    ↓
[script_analyst]          — 提取场景、角色、对白、情感弧线
    ↓
[casting_director]  [scenic_designer]  [clip_master]    — 并行
    ↓
[storyboard_artist]       — 每场景生成 2–5 个分镜面板
    ↓
[cinematographer]  [acting_director]  [art_director]    — 并行
    ↓
[prompt_compiler]         — 融合所有输出 → 最终提示词
```

每个 Agent 的输出均经过 Zod schema 校验，再传入下一层。最终的 `prompt_compiler` 为确定性编译器（无 LLM 调用），将角色视觉锚点、场景设计、镜头语言、表演指导融合为每个面板的 `image_prompt`、`video_prompt`、`negative_prompt`。

---

## 核心特性

- **DAG 执行引擎** — 拓扑排序，最多 5 节点并发，指数退避自动重试
- **9 个专职 Agent** — 各自独立的提示词模板、输出 schema 和重试预算
- **27 个双语提示词模板** — 全流程支持中英文
- **实时可视化** — SSE 事件流驱动浏览器 DAG 状态实时更新
- **执行断点续传** — 每个节点输出持久化到数据库，支持暂停与恢复
- **LLM 提供商抽象** — 通过环境变量切换 OpenAI 或 OpenRouter

---

## 技术栈

| 层级 | 技术 |
|---|---|
| 前端 | Next.js 15、React 19、Tailwind CSS 4 |
| 后端 | Next.js API Routes、BullMQ Worker |
| 数据库 | MySQL 8（Prisma 6） |
| 队列 / 缓存 | Redis 7、BullMQ |
| LLM | OpenAI SDK（`@ai-sdk/openai`）、OpenRouter |
| 数据校验 | Zod 3 |
| 运行时 | TypeScript 5.7、Node.js |

---

## 快速开始

### 环境要求

- Node.js 20+
- Docker（运行 MySQL 和 Redis）
- OpenAI API Key 或 OpenRouter API Key

### 安装步骤

```bash
# 1. 克隆仓库
git clone https://github.com/your-username/cutpro.git
cd cutpro

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env，填写 OPENAI_API_KEY 和数据库连接信息

# 3. 启动 MySQL 和 Redis
docker compose up -d

# 4. 安装依赖
npm install

# 5. 初始化数据库
npx prisma db push

# 6. 启动开发服务器 + Worker
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

### 生产部署

```bash
npm run build
npm run start
```

---

## 使用方式

### Web 界面

1. 在 Dashboard 创建项目。
2. 进入 **Script** 页面，粘贴剧本内容。
3. 点击 **Run Pipeline** — 自动跳转到 Pipeline 页面，实时观察 DAG 各节点执行状态。
4. 执行完成后，每个分镜面板的编译提示词即可使用。

### API 调用

```bash
# 创建项目
curl -X POST http://localhost:3000/api/projects \
  -H 'Content-Type: application/json' \
  -d '{"title": "我的影片", "locale": "zh"}'

# 触发流水线
curl -X POST http://localhost:3000/api/pipeline/trigger \
  -H 'Content-Type: application/json' \
  -d '{
    "projectId": "<project-id>",
    "scriptContent": "场景一：咖啡馆 白天\n...",
    "locale": "zh"
  }'

# 订阅执行事件（SSE）
curl -N http://localhost:3000/api/pipeline/<executionId>/status

# 暂停 / 恢复
curl -X POST http://localhost:3000/api/pipeline/<executionId>/pause
curl -X POST http://localhost:3000/api/pipeline/<executionId>/resume
```

---

## 项目结构

```
src/
├── app/
│   ├── (dashboard)/          # Next.js 页面（项目列表、剧本、流水线）
│   └── api/                  # REST 接口（projects、pipeline）
└── lib/
    ├── agents/               # Agent 注册表、执行引擎、Zod Schema
    ├── dag/                  # DAG 执行器、图依赖解析、流水线工厂
    ├── prompt-registry/      # 提示词目录与渲染器
    ├── prompt-compiler/      # 确定性四层提示词融合器
    ├── prompts/              # 27 个 .txt 提示词模板（双语）
    ├── ai-runtime/           # LLM 调用封装
    ├── provider-router/      # OpenAI / OpenRouter 路由
    ├── workers/              # BullMQ Worker 进程
    └── task/                 # 任务队列服务
prisma/
└── schema.prisma             # 数据库 Schema
docs/
└── p0-pipeline-tuning-guide.md
```

---

## Agent 说明

| Agent | 层级 | 类型 | 职责 |
|---|---|---|---|
| `script_analyst` | 0 | LLM | 解析剧本，提取场景、角色、节拍 |
| `casting_director` | 1 | LLM | 构建角色视觉档案与身份锚点 |
| `scenic_designer` | 1 | LLM | 设计场景灯光、色调、氛围 |
| `clip_master` | 1 | LLM | 将剧本切分为镜头片段序列 |
| `storyboard_artist` | 2 | LLM | 每场景生成 2–5 个分镜面板 |
| `cinematographer` | 3 | LLM | 添加镜头类型、运镜方式、景深 |
| `acting_director` | 3 | LLM | 指定表情、肢体语言、口型标记 |
| `art_director` | 3 | LLM | 定义艺术风格、质量标签、负向提示词 |
| `prompt_compiler` | 4 | 编译器 | 融合所有层级输出为最终提示词 |

---

## 环境变量

完整说明见 `.env.example`：

| 变量 | 说明 |
|---|---|
| `OPENAI_API_KEY` | OpenAI API 密钥 |
| `OPENROUTER_API_KEY` | OpenRouter API 密钥（可选） |
| `LLM_PROVIDER` | `openai` 或 `openrouter` |
| `LLM_MODEL` | 模型名称（如 `gpt-4o`） |
| `DATABASE_URL` | MySQL 连接字符串 |
| `REDIS_URL` | Redis 连接字符串 |

---

## 调优与调试

详见 [`docs/p0-pipeline-tuning-guide.md`](./docs/p0-pipeline-tuning-guide.md)，包含：

- 9 个 Agent 的质量验收清单
- 常见失败模式（JSON 解析错误、Zod 校验失败、上下文溢出）
- 单节点调试流程
- 基线质量评分模板

---

## License

MIT
