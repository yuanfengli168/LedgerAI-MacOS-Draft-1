# Contributing to LedgerAI

Thanks for your interest in contributing! This project aims to make local, private financial summaries easy and free to use.

## Ways to Contribute
- Report bugs and propose improvements via Issues
- Improve docs (README, setup, FAQs)
- Add parsers for more bank CSV formats
- Enhance backend calculations and unit tests
- Improve desktop packaging and UX

## Development Setup (Desktop App)
- macOS with zsh
- Node + Rust (for Tauri dev)
- Python3 (for FastAPI backend)
- Ollama (for local LLM)

Quick start:
```zsh
cd LedgerAI-MacOS-Draft-1
./scripts/dev.sh
```

## Pull Request Guidelines
- Keep changes minimal and focused
- Add or update tests when applicable
- Update relevant documentation
- Ensure `./scripts/dev.sh` still runs cleanly

## Code Style
- Frontend: keep vanilla JS simple and readable
- Backend: Python 3.10+, type hints welcome, small modules
- Avoid adding heavy dependencies without discussion

## License
By contributing, you agree that your contributions will be licensed under the MIT License included in this repository.
