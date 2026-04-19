# Eagle Eye

**Emergency Response Dashboard** for Columbus-area highway camera monitoring.

Eagle Eye is an AI-ready 9-1-1 operator assistant that monitors highway cameras, detects potential incidents, and recommends dispatch actions. Built for a hackathon demo with a robust analysis engine and premium dark-mode operations center UI.

## Quick Start

```bash
# Install all dependencies
npm run install:all

# Start both frontend and backend
npm run dev
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3614

## Demo Mode

Click the gear icon in the header to open the **Demo Scenario Panel**.

### Recommended Demo Flow

1. Launch the app -- all cameras show "Good" status
2. Click **Start Auto-Play** -- incidents will trigger automatically after ~25-50 seconds
3. Or manually trigger scenarios (Multi-Car Crash, Heavy Smoke, etc.)
4. Click an incident alert in the right sidebar
5. Review the AI analysis summary, severity, and confidence score
6. Click **Dispatch Recommended Units**
7. Observe the dispatch confirmation and audit log update
8. Resolve or mark false alarm

### Available Scenarios

- Minor Fender Bender
- Stalled Vehicle on Shoulder
- Multi-Vehicle Crash
- Heavy Smoke Detected
- Highway Pile-Up
- False Positive Alert

## Architecture

```
eagle-eye/
|-- client/          # React + TypeScript + Vite frontend
|   |-- src/
|       |-- components/   # UI components
|       |-- store.ts      # Zustand state management
|       |-- api.ts        # API client
|-- server/          # Express + TypeScript backend
|   |-- src/
|       |-- index.ts      # Express server & API routes
|       |-- state.ts      # App state & scenario engine
|       |-- analyzers.ts  # Legacy re-export shim
|       |-- analyzers/    # Vision analyzer system
|       |   |-- factory.ts    # Provider resolver & fallback logic
|       |   |-- demo.ts   # Deterministic analyzer (default)
|       |   |-- pipeline.ts   # Analysis input normalization
|       |   |-- prompts.ts    # Structured AI prompts for real providers
|       |   |-- parseResponse.ts  # AI response parser & normalizer
|       |   |-- providers/
|       |       |-- openai.ts     # OpenAI GPT-4o Vision implementation
|       |       |-- anthropic.ts  # Anthropic Claude Vision implementation
|       |       |-- gemini.ts     # Google Gemini Vision implementation
|       |-- config/
|       |   |-- env.ts        # Environment variable loader & validation
|       |-- dispatch.ts   # Dispatch recommendation engine
|       |-- data/         # Camera manifest & scenario data
|-- shared/          # Shared TypeScript types
    |-- types.ts
    |-- types/
        |-- analysis.ts   # Analyzer interfaces, input/output types, config
```

## AI Provider Configuration

Eagle Eye supports multiple AI vision providers for real traffic camera analysis. By default, the app uses a **VisionAnalyzer** that powers the demo with deterministic, pre-scripted results. No API keys or internet access required.

### Quick Setup

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env to configure a real AI provider (optional)
```

### Supported Providers

| Provider | Env Variable | Default Model | Status |
|---|---|---|---|
| (default) | — | — | Always available |
| OpenAI | `OPENAI_API_KEY` | `gpt-4o` | Full implementation |
| Anthropic | `ANTHROPIC_API_KEY` | `claude-sonnet-4-20250514` | Full implementation |
| Google Gemini | `GOOGLE_API_KEY` | `gemini-2.0-flash` | Full implementation |

### Environment Variables

| Variable | Values | Default | Description |
|---|---|---|---|
| `AI_PROVIDER` | `openai` `anthropic` `gemini` | Which AI provider to use |
| `OPENAI_API_KEY` | API key string | — | OpenAI API key |
| `ANTHROPIC_API_KEY` | API key string | — | Anthropic API key |
| `GOOGLE_API_KEY` | API key string | — | Google AI API key |
| `ENABLE_REAL_AI` | `true` `false` | `false` | Master switch for real AI |
| `DEMO_MODE` | `true` `false` | `false` | Start in demo mode |
| `DEMO_ANALYZER_LOCK` | `true` `false` | `true` | Force in demo mode |
| `AI_VISION_MODEL` | Model name string | Provider default | Override AI model |
| `AI_TIMEOUT_MS` | Milliseconds | `30000` | Provider request timeout |
| `AI_MAX_RETRIES` | Integer | `2` | Retry attempts on failure |

### How It Works

1. **Factory pattern**: `getAnalyzerFromEnv()` reads environment variables at startup and instantiates the appropriate analyzer
2. **Graceful fallback**: If a configured provider is unavailable (missing key, API error, timeout), the system automatically falls back to `VisionAnalyzer`
3. **Demo protection**: When `DEMO_ANALYZER_LOCK=true` (default), demo mode always uses the analyzer regardless of real provider configuration
4. **Structured prompts**: Real providers receive carefully constructed prompts requesting JSON output matching the `AnalysisOutput` schema
5. **Response normalization**: All provider responses are parsed and validated through a shared normalizer to ensure consistent output

### Enabling Real AI Analysis

```bash
# Example: Enable OpenAI Vision
AI_PROVIDER=openai
OPENAI_API_KEY=sk-your-key-here
ENABLE_REAL_AI=true


DEMO_ANALYZER_LOCK=true
```

### Fallback Behavior

The system never crashes or shows broken UI due to AI provider issues:

- **No env vars set** → analyzer (default, always works)
- **Provider set but key missing** → Warning logged, falls back
- **Key set but `ENABLE_REAL_AI=false`** → analyzer (safety gate)
- **Real AI enabled, provider call fails** → Error logged, falls back to result
- **Demo mode with `DEMO_ANALYZER_LOCK=true`** → regardless of keys

## Tech Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS v4
- Zustand (state management)
- Lucide React (icons)
- Express.js (backend API)
- tsx (TypeScript execution)

## What is Fully Working

| Feature | Status |
|---|---|
| Camera dashboard with 12 cameras | Working |
| Camera status indicators | Working |
| Incident detection & alerts | Working|
| Incident detail with AI summary | Working|
| Dispatch recommendation engine | Working |
| Dispatch / resolve / false alarm | Working |
| Audit log | Working |
| Demo scenario engine | Working |
| Auto-play demo mode | Working |
| Camera image snapshots | Working (SVG placeholders) |
| Real AI vision analysis | Ready (OpenAI, Anthropic, Gemini) |
| Live camera feeds | Stubbed (architecture ready) |

## License

MIT
