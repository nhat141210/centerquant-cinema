"""Procedural score mixed against the frame-aligned VieNeu voice."""
import hashlib
import json
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d

root = Path(__file__).resolve().parents[1]
voice, rate = sf.read(root / 'audio/voice-stem.wav', dtype='float32')
cues = json.loads((root / 'audio/cues.json').read_text(encoding='utf8'))
assert voice.ndim == 1 and rate == 48000 and len(voice) == cues['durationFrames'] * 1600
starts = {c['id']: c['start'] for c in cues['cues']}
t = np.arange(len(voice), dtype=np.float64) / rate
duration = len(voice) / rate
smooth = lambda x: np.clip(x, 0, 1)**2 * (3 - 2*np.clip(x, 0, 1))
fade = np.minimum(smooth(t/1.3), smooth((duration-t)/1.3))
left = np.zeros_like(t)
right = np.zeros_like(t)
for a,b,notes in [(0, starts['yield']+1.0,[110,164.8138,220,261.6256]),
                  (starts['yield']-1,starts['bull']+1.0,[98,146.8324,195.9977,246.9417]),
                  (starts['bull']-1,duration+1,[110,164.8138,220,261.6256])]:
    envelope = smooth((t-a)/1.2)*smooth((b-t)/1.2)
    for j,f in enumerate(notes):
        amp=[.0048,.0034,.0034,.0026][j] * envelope * (.76+.24*np.sin(2*np.pi*(.037+.009*j)*t+j))
        left += amp*np.sin(2*np.pi*f*t+j*.13)
        right += amp*np.sin(2*np.pi*f*t+j*.13+.1)
for i,cue in enumerate(cues['cues'][1:]):
    d=t-(cue['start']-.12)
    mask=(d>=0)&(d<.7)
    dt=d[mask]
    freq=[220,261.6256,329.6276,293.6648][i%4]
    accent=.0035*np.sin(2*np.pi*freq*dt)*np.exp(-6*dt)*smooth(dt/.018)
    left[mask]+=accent
    right[mask]+=accent*.88
score = np.stack((left,right),axis=1) * fade[:,None]
activity=uniform_filter1d(np.abs(voice),size=int(.18*rate),mode='nearest')
score *= (2.3*(1-.30*smooth((activity-.005)/.055)))[:,None]
mix=np.stack((voice,voice),axis=1)*.87+score
peak=np.max(np.abs(mix))
if peak>.95: mix*=.95/peak
sf.write(root/'audio/score.wav',score,rate,subtype='PCM_24')
sf.write(root/'audio/final-mix.wav',mix,rate,subtype='PCM_24')
print(json.dumps({'samples':len(voice),'duration':duration,'voice_sha256':hashlib.sha256((root/'audio/voice-stem.wav').read_bytes()).hexdigest(),'mix_sha256':hashlib.sha256((root/'audio/final-mix.wav').read_bytes()).hexdigest()}))
