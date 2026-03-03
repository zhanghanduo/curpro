# P0: 流水线调通 & 提示词调优指南

## 目标

用真实剧本跑通完整 DAG 流水线，逐节点检查输出质量，定位瓶颈，迭代调优提示词。

---

## 1. 环境准备

```bash
# 启动 MySQL + Redis
docker compose up -d

# 同步数据库
cp .env.example .env
# 编辑 .env，填入你的 LLM API Key
npx prisma db push

# 启动开发服务（Next.js + Worker）
npm run dev
```

验证：
- `http://localhost:3000` 能打开项目列表页
- 终端能看到 `[Workers] 1 worker(s) started`
- `docker compose ps` 显示 mysql/redis 均 healthy

---

## 2. 准备测试剧本

建议准备 3 个梯度的测试剧本：

### 2.1 最简剧本（3 场景，调通链路用）

```
场景一：咖啡馆内，白天
小明坐在窗边，翻看手机，表情焦虑。服务员端来咖啡，他心不在焉地道谢。

场景二：街道，黄昏
小明快步走在路上，手机响了。他接起电话，脸上先是惊讶，然后露出笑容。

场景三：公园，夜晚
小明坐在长椅上，旁边是小红。两人对视，小明递出一个小盒子。小红打开，是一枚戒指。
```

### 2.2 中等剧本（6-8 场景，验证并行和角色一致性）

选择一段有 3-4 个角色、场景切换频繁的剧本片段。推荐来源：
- 短片剧本（5-10 分钟）
- 小说片段（2000-3000 字）
- 广告分镜脚本

### 2.3 压力剧本（15+ 场景，测极限）

用于验证长文本下 LLM 的上下文窗口是否够用、输出是否截断。

---

## 3. 触发流水线

### 方式一：UI 操作

1. 首页创建项目
2. 进入项目 → Script 页
3. 粘贴剧本 → 点击 "Run Pipeline"
4. 自动跳转到 Pipeline 页，观察 DAG 执行

### 方式二：API 直接调用（推荐调试用）

```bash
# 创建项目
curl -s http://localhost:3000/api/projects \
  -X POST -H 'Content-Type: application/json' \
  -d '{"title":"调试项目","locale":"zh"}' | jq .

# 记下 project.id，然后触发流水线
curl -s http://localhost:3000/api/pipeline/trigger \
  -X POST -H 'Content-Type: application/json' \
  -d '{
    "projectId": "<PROJECT_ID>",
    "scriptContent": "场景一：咖啡馆内，白天\n小明坐在窗边...",
    "locale": "zh"
  }' | jq .

# 记下 executionId，监听 SSE 事件流
curl -N http://localhost:3000/api/pipeline/<EXECUTION_ID>/status
```

---

## 4. 逐节点质量检查清单

每个节点完成后，在 Pipeline 页点击展开查看 JSON 输出，按以下清单评估：

### Layer 0: script_analyst 📝

这是全链路的基石，质量差则后续全崩。

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| storyType | 准确反映故事类型 | 复合类型只识别了一种 |
| scenes 数量 | 与剧本实际场景数一致 | 合并或遗漏场景 |
| characterNames | 不重复、不遗漏 | 同一角色不同称呼被识别为两人 |
| beats | 覆盖所有关键动作和对话 | 跳过了对话、动作描述过笼统 |
| emotionStart/End | 场景内有明显情绪变化 | 全填"平静" |
| pace | 与场景节奏匹配 | 动作戏标成 slow |
| location | 具体且可视化 | 太笼统（如"室内"而非"咖啡馆"） |

**调优方向**：如果 scene 拆分不准，在提示词中增加明确的拆分规则（如"地点或时间变化即为新场景"）。

### Layer 1a: casting_director 🎭

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| identityAnchor | 不含角色名，纯视觉描述 | 锚点里混入了名字 |
| visualDescription | 足够具体（发色、体型、穿着） | 太抽象（"一个年轻人"） |
| gender/age | 与剧本一致 | 性别推断错误 |
| appearanceInScenes | 场景编号正确 | 遗漏出场场景 |
| 角色去重 | 同一角色只出现一次 | 称呼变化导致重复 |

**调优方向**：如果 identityAnchor 质量差，调整提示词要求"用英文撰写，格式为 `a [age] [gender] with [3-5 physical traits]`"。

### Layer 1b: scenic_designer 🏞️

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| imagePrompt | 英文、可直接用于生成 | 含中文、太短、太抽象 |
| lighting.preset | 与 timeOfDay 匹配 | 夜景用了 golden_hour |
| colorPalette | 与场景情绪一致 | 悲伤场景用了暖色调 |
| keyProps | 含场景关键道具 | 遗漏剧本提及的道具 |
| atmosphereKeywords | 4-8 个有效关键词 | 太少或太泛 |

**调优方向**：如果 imagePrompt 质量差，在提示词中增加"imagePrompt 必须包含：1. 场景类型(interior/exterior) 2. 建筑/自然元素 3. 光照描述 4. 氛围形容词，长度 30-60 词"。

### Layer 1c: clip_master ✂️

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| clips 覆盖全部场景 | startScene~endScene 无遗漏 | 跳过了某些场景 |
| content | 摘要准确 | 照抄原文而非摘要 |
| characterNames | 与 casting_director 一致 | 名字拼写不同 |

### Layer 2: storyboard_artist 🎨

**这是最关键的节点**——它决定了最终有多少面板、每个面板画什么。

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| panels 数量 | 每场景 2-5 个面板 | 太少（1个）或太多（10+） |
| description | 单一画面，不是过程描述 | "他走进来坐下"应拆成两个面板 |
| shotType | 与内容匹配 | 对话用了 wide shot |
| dialogue | 只含该面板的对白 | 塞了整段对话 |
| sceneNumber | 与 script_analyst 的场景对应 | 编号错位 |

**调优方向**：这里最容易出问题。建议在提示词中加入：
- 面板数量约束："每个场景生成 2-5 个面板"
- 单画面原则："每个面板描述一个静止画面，而非一段动作"
- 景别分布原则："每场景至少包含一个 wide shot 建立场景，对话用 medium/close-up"

### Layer 3a: cinematographer 🎥

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| panelNumber 对齐 | 与 storyboard 完全一致 | 面板数对不上 |
| cameraMovement | 合理且可执行 | 每个面板都是 "dynamic tracking" |
| shotType 与 storyboard 互补 | 可以覆盖或细化 | 与 storyboard 完全重复 |
| depthOfField | 有区分，不全是 "shallow" | 全部一样 |

### Layer 3b: acting_director 🎬

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| characterActions | 每个出场角色都有 | 遗漏角色 |
| expression | 具体（"微微皱眉"而非"思考"） | 太抽象 |
| action | 可视化的动作 | "感到紧张"不是动作 |
| lipSyncMarkers | 有对白的面板才有 | 无对白面板也加了 |

### Layer 3c: art_director 🖌️

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| artStylePrompt | 英文、风格明确 | 太模糊（"beautiful"） |
| qualityTokens | 含 3-5 个标准提升词 | 太少 |
| negativePrompt | 覆盖常见质量问题 | 缺少 deformed/blurry 等 |
| perScenePalette 数量 | 与场景数一致 | 对不上 |
| 场景间色彩有变化 | 情绪不同色彩应不同 | 全部一样 |

### Layer 4: prompt_compiler ⚙️

| 检查项 | 合格标准 | 常见问题 |
|--------|----------|----------|
| imagePrompt | 英文、50-120 词 | 太短或太长 |
| imagePrompt 无角色名 | 名字全被替换为 identityAnchor | 仍有中文名 |
| videoPrompt 含动作 | 比 imagePrompt 多了动态描述 | 与 imagePrompt 一样 |
| negativePrompt | 不为空 | 空字符串 |

---

## 5. 常见失败模式 & 修复策略

### 5.1 JSON 解析失败

**症状**：节点 failed，错误信息含 "Failed to parse JSON"

**原因**：LLM 输出了非 JSON 内容（解释文字、markdown 包裹不标准等）

**修复**：
- `engine.ts` 的 `extractJsonFromText` 已处理 markdown 代码块，但可能需要更强的兜底
- 在提示词末尾加 "只输出 JSON，不要任何其他文字"
- 考虑使用 `responseFormat: { type: 'json_object' }`（已启用，但部分模型不支持）

### 5.2 Zod 校验失败

**症状**：节点 failed，错误信息含 "ZodError"

**原因**：LLM 输出的 JSON 结构不符合 schema

**修复**：
- 查看具体哪个字段报错
- 方案 A：放宽 schema（把 required 改 optional）
- 方案 B：在提示词中更明确地约束输出格式
- 方案 C：在 engine.ts 加一轮"修复重试"——把 Zod 错误信息喂给 LLM 让它修正

### 5.3 上下文窗口溢出

**症状**：长剧本下某些节点 timeout 或返回截断的 JSON

**修复**：
- 检查实际 token 用量（从 usage 字段看）
- 对于 storyboard_artist（接收最多输入），考虑分 clip 执行而非一次性全部
- 切换更大上下文的模型

### 5.4 角色名不一致

**症状**：casting_director 输出"小明"，但 storyboard 输出"明"或"Xiao Ming"

**修复**：
- 在提示词中强调"角色名必须与输入剧本中完全一致，不翻译、不简化"
- prompt_compiler 的 `escapeRegex` + replace 需要处理部分匹配

### 5.5 并行层输出数量不对齐

**症状**：scenic_designer 输出了 3 个场景设计，但 script_analyst 识别了 4 个场景

**修复**：
- 在提示词中加 "必须为每个场景都生成设计，数量与输入的 scenes 数组长度一致"
- 在 engine.ts 加 post-validation：检查输出的 sceneNumber 是否覆盖所有输入场景

---

## 6. 提示词迭代流程

```
     ┌─────────────────────────────────┐
     │  1. 跑流水线，收集所有节点输出    │
     └────────────┬────────────────────┘
                  ▼
     ┌─────────────────────────────────┐
     │  2. 按检查清单逐节点评估         │
     │     标记不合格项                 │
     └────────────┬────────────────────┘
                  ▼
     ┌─────────────────────────────────┐
     │  3. 定位最上游的不合格节点       │
     │     (上游错 → 下游必错)          │
     └────────────┬────────────────────┘
                  ▼
     ┌─────────────────────────────────┐
     │  4. 修改该节点的提示词 .txt 文件  │
     │     清除 template-store 缓存     │
     └────────────┬────────────────────┘
                  ▼
     ┌─────────────────────────────────┐
     │  5. 只重跑该节点（单步调试）      │
     │     确认输出合格后再跑全链路      │
     └────────────┬────────────────────┘
                  ▼
          回到步骤 1
```

### 单节点调试技巧

目前需要跑完整流水线。建议后续加一个单节点测试 API：

```
POST /api/pipeline/test-node
{
  "agentId": "script_analyst",
  "locale": "zh",
  "inputs": { "scriptContent": "..." }
}
```

在此之前，可以写一个临时脚本：

```ts
// scripts/test-agent.ts
import { executeAgent } from '@/lib/agents/engine'

const result = await executeAgent({
  agentId: 'script_analyst',
  locale: 'zh',
  dependencyOutputs: {
    scriptContent: '场景一：咖啡馆内...',
  },
  attempt: 1,
})

console.log(JSON.stringify(result.output, null, 2))
```

```bash
npx tsx --env-file=.env scripts/test-agent.ts
```

---

## 7. 质量评分模板

每次调通后，用这个模板记录质量基线：

```
日期: 2026-03-xx
剧本: [简述]
模型: gpt-4o / deepseek-v3 / ...
Locale: zh

| 节点               | 通过/失败 | 问题描述          | 提示词版本 |
|--------------------|----------|-------------------|-----------|
| script_analyst     |          |                   | v1        |
| casting_director   |          |                   | v1        |
| scenic_designer    |          |                   | v1        |
| clip_master        |          |                   | v1        |
| storyboard_artist  |          |                   | v1        |
| cinematographer    |          |                   | v1        |
| acting_director    |          |                   | v1        |
| art_director       |          |                   | v1        |
| prompt_compiler    |          |                   | v1        |

总耗时: __s
总 token: __
平均每面板 imagePrompt 词数: __
```

---

## 8. 下一步

当最简剧本（3 场景）能稳定通过所有检查项后：

1. 换中等剧本重复测试，重点关注角色一致性和跨场景连贯性
2. 对比不同模型（gpt-4o vs deepseek-v3 vs claude）的输出质量差异
3. 将调优后的提示词版本记录到 `PromptVersion` 表，支持回滚
4. 进入 P1：中间结果编辑 UI + 提示词编译器精细化
