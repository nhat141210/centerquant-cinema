"""Resolve the CenterQuant clone and bundled Dukascopy adapter."""
from pathlib import Path
import os

def repo_root():
    value = os.environ.get("CENTERQUANT_REPO")
    if not value:
        raise RuntimeError("Set CENTERQUANT_REPO to the cloned CenterQuant directory")
    return Path(value).resolve()

def agent_root():
    return repo_root() / "services/market-lab/vibe-trading/agent"

def adapter_path():
    return Path(__file__).resolve().parents[3] / "setup/dukascopy/adapter.cjs"
