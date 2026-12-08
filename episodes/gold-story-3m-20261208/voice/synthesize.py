"""Render Vietnamese narration as individually timed VieNeu WAV files.

Usage: python voice/synthesize.py voice/lines.json audio
Input: an array of {"id": "lowercase-id", "text": "..."}.
"""
import argparse
import hashlib
import json
import os
import re
from pathlib import Path
import time

os.environ.setdefault("HF_HOME", str(Path(__file__).resolve().parents[1] / "runtime" / "huggingface"))
os.environ.setdefault("HF_HUB_OFFLINE", "0")

from vieneu import Vieneu
import soundfile as sf


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--voice", default="Thiện Minh")
    args = parser.parse_args()
    lines = json.loads(args.input.read_text(encoding="utf-8"))
    if not isinstance(lines, list) or not lines:
        raise ValueError("Input must be a nonempty array")
    for line in lines:
        if not re.fullmatch(r"[a-z0-9-]+", line.get("id", "")) or not line.get("text", "").strip():
            raise ValueError("Each line requires a simple lowercase id and nonempty text")
    if len({line["id"] for line in lines}) != len(lines):
        raise ValueError("Line ids must be unique")
    args.output.mkdir(parents=True, exist_ok=True)
    model = Vieneu(backend="onnx", precision="fp32")
    print("Voices:", model.list_preset_voices(), flush=True)
    records = []
    for line in lines:
        started = time.monotonic()
        wav = args.output / (line["id"] + ".wav")
        samples = model.infer(line["text"], voice=args.voice)
        model.save(samples, str(wav))
        info = sf.info(str(wav))
        entry = {**line, "voice": args.voice, "file": wav.name,
                 "sample_rate": info.samplerate, "frames": info.frames,
                 "duration": info.duration, "sha256": hashlib.sha256(wav.read_bytes()).hexdigest(),
                 "render_seconds": round(time.monotonic() - started, 2)}
        records.append(entry)
        print(json.dumps(entry, ensure_ascii=False), flush=True)
    (args.output / "voice-receipt.json").write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
