# LedgerAI – Phased Plan and macOS Offline Setup (M1 Max)

This document summarizes the desktop direction and how to run it fully offline after initial model download.

Author: Yuafeng Li

## Phases Overview

- Phase 1 (MVP Offline)
  - Tauri-based macOS desktop app wrapping the existing web UI.
  - Local FastAPI service for CSV/manual conversion and LLM proxy.
  - Deterministic currency totals computed in backend; LLM explains only.
  - New streaming endpoint `/api/llm` targeting a local model via Ollama.
  - Rolling chat history (lightweight) with compact prompts.

- Phase 2 (Quality Uplift)
  - In-app model selector (e.g., `llama3.2:3b-instruct`, `mistral:latest`, `llama3.1:8b-instruct`).
  - Prompt refinements with structured summaries and a single clarifying follow-up question.
  - Settings for temperature and history length; optional session memory persistence.

- Phase 3 (Advanced)
  - Trend and category analytics across months; charts.
  - “Analysis mode” that temporarily switches to a larger model for deeper reasoning.
  - Optional Core ML/MLX path or small fine-tune for finance logic.
  - Security hardening and local encryption of stored summaries.

## Model Strategy (Offline)

- Default: `llama3.2:3b-instruct` via Ollama (fast startup, responsive streaming).
- Upgrades: `Mistral 7B Instruct` (stronger reasoning), `Llama 3.1 8B Instruct` (balanced factuality), `Qwen 2.5 7B` (bilingual, good math).
- Backend performs all currency math; model summarizes and explains.

## macOS (M1 Max) Install and Run

Quick start (one time, then one command):

```zsh
cd LedgerAI-MacOS-Draft-1
./scripts/dev.sh
```

The script will:
- Ensure a Python venv and backend dependencies are installed
- Ensure Ollama is running and pull `llama3.2:3b-instruct` if missing
- Install Node/Tauri deps if needed
- Launch the desktop app; backend starts automatically as a sidecar

Manual prereqs (if you prefer step-by-step):

```zsh
# 1) Rust + Tauri prerequisites
brew install rustup node
rustup-init -y
# (Restart shell or `source ~/.zprofile`)

# 2) Python + virtualenv for backend
python3 -m venv venv
source venv/bin/activate

# 3) Ollama for local LLM
brew install ollama
ollama serve &   # or run it in another terminal
ollama pull llama3.2:3b-instruct
```

Project commands (manual):

```zsh
# Backend deps
cd LedgerAI-MacOS-Draft-1/backend
pip install -r requirements.txt

# Then start the desktop app (backend auto-starts):
cd ..
npm install
npm run tauri:dev
```

Notes:
- Initial `ollama pull` requires internet once; fully offline thereafter.
- Backend: FastAPI on `http://127.0.0.1:8811` (`/convert`, `/api/llm`).
- Frontend is bundled in the desktop app and talks to the local backend.

## Open Source Goals

- Attribution: Include author name in README.
- Access: Keep usage free and easy to run locally without internet.
- Next: pick a permissive license (MIT/Apache-2.0) and add `LICENSE` file, plus CONTRIBUTING.md.

See the repository `LICENSE` (MIT) and `CONTRIBUTING.md` for guidelines.
