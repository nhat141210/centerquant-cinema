"""Assemble sentence WAVs into a 30 fps timeline and quiet procedural score.

Usage: python voice/mix.py audio/voice-receipt.json audio
Every sentence begins at a frame boundary. The receipt may specify pause_after
(seconds) and caption fields; durations come from the actual generated WAV.
"""
import argparse
import json
import math
from pathlib import Path
import numpy as np
import soundfile as sf

RATE = 48000
FPS = 30
SAMPLES_PER_FRAME = RATE // FPS

def stamp(frame):
    ms = round(frame * 1000 / FPS)
    return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("receipt", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    records = json.loads(args.receipt.read_text(encoding="utf-8"))
    cursor = round(.4 * FPS)
    entries = []
    for item in records:
        audio, rate = sf.read(args.receipt.parent / item["file"], dtype="float32", always_2d=True)
        if rate != RATE:
            raise ValueError(f"Expected 48 kHz voice: {item['file']}")
        mono = np.mean(audio, axis=1)
        frame_length = math.ceil(len(mono) / SAMPLES_PER_FRAME)
        end = cursor + frame_length
        gap = max(0, round(float(item.get("pause_after", .38)) * FPS))
        entries.append((item, mono, cursor, end, end + gap))
        cursor = end + gap
    total_frames = cursor + round(2.0 * FPS)
    n = total_frames * SAMPLES_PER_FRAME
    t = np.arange(n, dtype=np.float64) / RATE
    voice = np.zeros(n, dtype=np.float32)
    cues = []
    for item, mono, start, end, next_start in entries:
        left = start * SAMPLES_PER_FRAME
        voice[left:left+len(mono)] += mono
        cues.append({"id": item["id"], "text": item["text"], "caption": item.get("caption", item["text"]),
                     "startFrame": start, "endFrame": end, "captionEndFrame": next_start,
                     "start": start/FPS, "end": end/FPS})
    # Quiet, evolving harmonic bed. Notes are deliberately subdued under speech.
    fade = np.minimum(np.minimum(t / 1.6, (n/RATE-t)/1.4), 1).clip(0, 1)
    modulation = .75 + .25*np.sin(2*np.pi*.035*t)
    bed = (.010*np.sin(2*np.pi*55*t) + .004*np.sin(2*np.pi*82.407*t) +
           .0025*np.sin(2*np.pi*110*t)) * modulation * fade
    # Soft transition accents at sentence starts, deliberately restrained.
    for _, _, start, _, _ in entries[1:]:
        pos = start * SAMPLES_PER_FRAME
        length = min(int(.28*RATE), n-pos)
        dt = np.arange(length)/RATE
        bed[pos:pos+length] += .003 * np.sin(2*np.pi*220*dt) * np.exp(-20*dt)
    mix = np.clip(voice*.87 + bed.astype(np.float32), -.95, .95)
    args.output.mkdir(parents=True, exist_ok=True)
    sf.write(str(args.output / "mix.wav"), np.column_stack([mix,mix]), RATE, subtype="PCM_24")
    sf.write(str(args.output / "voice-stem.wav"), voice, RATE, subtype="PCM_24")
    manifest = {"fps":FPS,"sample_rate":RATE,"durationFrames":total_frames,"duration":total_frames/FPS,"cues":cues}
    (args.output / "cues.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    srt = []
    for i,c in enumerate((cue for cue in cues if cue['caption'].strip()), 1):
        srt.append(f"{i}\n{stamp(c['startFrame'])} --> {stamp(c['captionEndFrame'])}\n{c['caption']}\n")
    (args.output / "captions.srt").write_text("\n".join(srt), encoding="utf-8")
    print(json.dumps(manifest, ensure_ascii=True, indent=2))

if __name__ == "__main__":
    main()
