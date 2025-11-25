#!/usr/bin/env zsh
set -euo pipefail

APP_DIR="$(cd "${0:A:h}/.." && pwd)"
BACKEND_DIR="$APP_DIR/backend"
VENV_DIR="$APP_DIR/venv"
MODEL_CANDIDATES=(
  "llama3.2:3b-instruct"
  "llama3.2:3b"
  "mistral"
  "llama3.1:8b-instruct"
  "qwen2.5:7b-instruct"
)

print_step() { echo "[ledgerai] $1" }

# 1) Ensure Python venv + backend deps
if [[ ! -d "$VENV_DIR" ]]; then
  print_step "Creating Python venv..."
  python3 -m venv "$VENV_DIR"
fi
source "$VENV_DIR/bin/activate"
print_step "Installing backend requirements..."
pip install --upgrade pip >/dev/null
pip install -r "$BACKEND_DIR/requirements.txt" >/dev/null

# 2) Ensure Ollama running and model present
if ! command -v ollama >/dev/null; then
  print_step "Ollama not found. Install with: brew install ollama"
  exit 1
fi
if ! pgrep -x "ollama" >/dev/null; then
  print_step "Starting ollama serve..."
  (ollama serve >/dev/null 2>&1 &)
  # wait for server readiness
  for i in {1..30}; do
    if curl -sf http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
      break
    fi
    sleep 1
    if [[ $i -eq 30 ]]; then
      print_step "Ollama server did not become ready. Please check 'ollama serve' logs."
      exit 1
    fi
  done
fi
SELECTED_MODEL=""
for m in ${MODEL_CANDIDATES[@]}; do
  if ollama list | grep -q "$m"; then
    SELECTED_MODEL="$m"
    break
  fi
  print_step "Attempting to pull model $m ..."
  if ollama pull "$m"; then
    SELECTED_MODEL="$m"
    break
  else
    print_step "Failed to pull $m, trying next candidate..."
  fi
done

if [[ -z "$SELECTED_MODEL" ]]; then
  print_step "Could not pull any candidate model. Check your network and try again."
  exit 1
fi
print_step "Using model: $SELECTED_MODEL"

# 3) Node/Tauri deps
if ! command -v node >/dev/null; then
  print_step "Node not found. Install with: brew install node"
  exit 1
fi
if ! command -v cargo >/dev/null; then
  # Prefer rustup-init on macOS via Homebrew
  print_step "Rust toolchain not found. Install with: brew install rustup-init && rustup-init -y && source ~/.zprofile"
  exit 1
fi

print_step "Installing frontend/dev deps (if needed)..."
cd "$APP_DIR"
npm install >/dev/null

# 4) Run Tauri dev; Tauri launches backend sidecar using this venv's python
export BACKEND_PYTHON="$VENV_DIR/bin/python"
export BACKEND_DIR="$BACKEND_DIR"
export OLLAMA_MODEL="$SELECTED_MODEL"
print_step "Launching desktop app..."
npm run tauri:dev
