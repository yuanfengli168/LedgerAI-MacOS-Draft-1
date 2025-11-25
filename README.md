# LedgerAI macOS Desktop (Draft 1)

A Tauri-based desktop app that runs the LedgerAI UI locally with an offline LLM via Ollama.

- Backend: FastAPI on `127.0.0.1:8811`
- LLM: Ollama (default `llama3.2:3b-instruct`)
- Fully offline after the initial model pull

## Features (Phase 1)
- Upload CSVs and manual entries
- Review/edit tables before submission
- Deterministic totals in SGD (backend)
- Streaming AI explanation and follow-up

## Install (macOS M1 Max)

```zsh
# Rust + Node for Tauri
brew install rustup node
rustup-init -y

# Python venv for backend
cd LedgerAI-MacOS-Draft-1
python3 -m venv venv
source venv/bin/activate

# Backend deps
cd backend
pip install -r requirements.txt

# Ollama (local LLM)
brew install ollama
ollama serve &
ollama pull llama3.2:3b-instruct
```

## Run (Development)

```zsh
cd LedgerAI-MacOS-Draft-1
zsh ./scripts/dev.sh
```

The app will start and communicate with the local backend.

## Packaging (later)
- Configure Tauri sidecar to launch the backend automatically and bundle a venv/wheels.
- Add model selector in app settings.


## Commitment 1: 
![alt text](./resources/image.png)