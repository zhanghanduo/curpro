# CutPro

**Multi-agent DAG pipeline that converts screenplays into AI video prompts.**

CutPro automates the screenplay-to-storyboard workflow using a layered system of 9 specialized LLM agents. Feed it a script; get back structured image/video prompts ready for any AI generation tool.

[中文文档](./README_CN.md)

---

## How It Works

The pipeline runs as a DAG (Directed Acyclic Graph) with five execution layers. Independent agents run in parallel; dependent agents wait for their upstream results.

```
Script Input
    ↓
[script_analyst]          — Extracts scenes, characters, dialogue, emotional arcs
    ↓
[casting_director]  [scenic_designer]  [clip_master]    — Parallel
    ↓
[storyboard_artist]       — Generates 2–5 panels per scene
    ↓
[cinematographer]  [acting_director]  [art_director]    — Parallel
    ↓
[prompt_compiler]         — Fuses all outputs → final prompts
```

Each agent writes to a validated Zod schema before the next layer begins. The final `prompt_compiler` is deterministic—no LLM call—fusing character anchors, scene design, camera direction, and acting notes into clean `image_prompt` / `video_prompt` / `negative_prompt` strings per panel.

---

## Features

- **DAG execution engine** — topological sort, up to 5 concurrent nodes, automatic retry with exponential backoff
- **9 specialized agents** — each with its own prompt templates, output schema, and retry budget
- **27 bilingual prompt templates** — Chinese and English supported throughout
- **Real-time visualization** — SSE stream drives live DAG status updates in the browser
- **Execution checkpointing** — every node output persisted to DB; executions are resumable
- **Provider abstraction** — route LLM calls to OpenAI or OpenRouter via environment config

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React 19, Tailwind CSS 4 |
| Backend | Next.js API routes, BullMQ workers |
| Database | MySQL 8 via Prisma 6 |
| Queue / Cache | Redis 7, BullMQ |
| LLM | OpenAI SDK (`@ai-sdk/openai`), OpenRouter |
| Validation | Zod 3 |
| Runtime | TypeScript 5.7, Node.js |

---

## Getting Started

### Prerequisites

- Node.js 20+
- Docker (for MySQL and Redis)
- An OpenAI API key (or OpenRouter key)

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/your-username/cutpro.git
cd cutpro

# 2. Configure environment
cp .env.example .env
# Edit .env — set OPENAI_API_KEY and database credentials

# 3. Start MySQL and Redis
docker compose up -d

# 4. Install dependencies
npm install

# 5. Push the database schema
npx prisma db push

# 6. Start dev server + worker
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production

```bash
npm run build
npm run start
```

---

## Usage

### Web UI

1. Create a project on the dashboard.
2. Open the **Script** page and paste your screenplay.
3. Click **Run Pipeline** — the app navigates to the Pipeline page where you can watch the DAG execute node by node.
4. When complete, compiled prompts are available per panel.

### API

```bash
# Create a project
curl -X POST http://localhost:3000/api/projects \
  -H 'Content-Type: application/json' \
  -d '{"title": "My Film", "locale": "en"}'

# Trigger the pipeline
curl -X POST http://localhost:3000/api/pipeline/trigger \
  -H 'Content-Type: application/json' \
  -d '{
    "projectId": "<project-id>",
    "scriptContent": "INT. COFFEE SHOP - DAY\n...",
    "locale": "en"
  }'

# Stream execution events (SSE)
curl -N http://localhost:3000/api/pipeline/<executionId>/status

# Pause / resume
curl -X POST http://localhost:3000/api/pipeline/<executionId>/pause
curl -X POST http://localhost:3000/api/pipeline/<executionId>/resume
```

---

## Project Structure

```
src/
├── app/
│   ├── (dashboard)/          # Next.js pages (project list, script, pipeline)
│   └── api/                  # REST endpoints (projects, pipeline)
└── lib/
    ├── agents/               # Agent registry, execution engine, Zod schemas
    ├── dag/                  # DAG executor, graph resolution, pipeline factory
    ├── prompt-registry/      # Template catalog and renderer
    ├── prompt-compiler/      # Deterministic 4-layer prompt fusion
    ├── prompts/              # 27 .txt prompt templates (bilingual)
    ├── ai-runtime/           # LLM call wrapper
    ├── provider-router/      # OpenAI / OpenRouter routing
    ├── workers/              # BullMQ worker process
    └── task/                 # Job queue service
prisma/
└── schema.prisma             # Database schema
docs/
└── p0-pipeline-tuning-guide.md
```

---

## Agent Reference

| Agent | Layer | Type | Role |
|---|---|---|---|
| `script_analyst` | 0 | LLM | Parse screenplay into scenes, characters, beats |
| `casting_director` | 1 | LLM | Build character visual profiles with identity anchors |
| `scenic_designer` | 1 | LLM | Design scene lighting, color palettes, atmosphere |
| `clip_master` | 1 | LLM | Segment screenplay into clip sequences |
| `storyboard_artist` | 2 | LLM | Generate 2–5 storyboard panels per scene |
| `cinematographer` | 3 | LLM | Add shot types, camera movements, depth of field |
| `acting_director` | 3 | LLM | Specify expressions, body language, lip-sync markers |
| `art_director` | 3 | LLM | Define art style, quality tokens, negative prompts |
| `prompt_compiler` | 4 | Compiler | Fuse all layers into final image/video prompts |

---

## Configuration

Key environment variables (see `.env.example`):

| Variable | Description |
|---|---|
| `OPENAI_API_KEY` | OpenAI API key |
| `OPENROUTER_API_KEY` | OpenRouter API key (optional) |
| `LLM_PROVIDER` | `openai` or `openrouter` |
| `LLM_MODEL` | Model name (e.g. `gpt-4o`) |
| `DATABASE_URL` | MySQL connection string |
| `REDIS_URL` | Redis connection string |

---

## Tuning & Debugging

See [`docs/p0-pipeline-tuning-guide.md`](./docs/p0-pipeline-tuning-guide.md) for:

- Quality checklists for each of the 9 agents
- Common failure patterns (JSON parsing, Zod validation, context overflow)
- Single-node debugging workflow
- Baseline quality scorecard template

---

## License

MIT
