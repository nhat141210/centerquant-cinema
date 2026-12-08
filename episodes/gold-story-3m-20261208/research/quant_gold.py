"""Run CenterQuant Vibe native methods on the frozen gold snapshot."""
from pathlib import Path
from _kit_paths import agent_root, adapter_path
import hashlib
import json
import sys

import pandas as pd
sys.path.insert(0, str(agent_root()))
from src.market_lab.methods import _statistics
from src.market_lab.quantitative import json_result, rsi_forward_returns
from src.market_lab.pattern_evidence import analyze_native_pattern_evidence, technical_basic_evidence

root = Path(__file__).resolve().parents[1]
raw = (root/'research/gold-snapshot.json').read_bytes()
snap = json.loads(raw)
frame = pd.DataFrame(snap['bars'])
frame.index = pd.to_datetime(frame.pop('time'), utc=True)
frame.attrs['symbol'] = 'XAUUSD'
results = {}
for name, params in [('drawdown', {'interval':'1D'}),
                     ('tail_risk', {'interval':'1D', 'confidence':.95}),
                     ('distribution', {'interval':'1D'}),
                     ('volatility_forecast', {'interval':'1D', 'horizon':5}),
                     ('volatility_regime', {'interval':'1D', 'horizon':5})]:
    try:
        results[name] = json_result(_statistics(name, frame, None, params))
    except Exception as exc:
        results[name] = {'status':'unavailable', 'error':f'{type(exc).__name__}: {exc}'}
for name, fn in [
    ('price_structure', lambda: analyze_native_pattern_evidence(frame, interval='1D', methods=['price_structure'])),
    ('candlestick', lambda: analyze_native_pattern_evidence(frame, interval='1D', methods=['candlestick'])),
    ('trend_strength', lambda: technical_basic_evidence(frame, interval='1D', include_volume=False)),
]:
    try:
        results[name] = json_result(fn())
    except Exception as exc:
        results[name] = {'status':'unavailable', 'error':f'{type(exc).__name__}: {exc}'}
indicator = {'id':'RSI14', 'params':[14], 'outputs':[{'key':'rsi1'}],
             'chart_series':[{'time':b['time'], 'rsi1':b['rsi14']} for b in snap['bars']]}
results['rsi_history'] = json_result(rsi_forward_returns(frame['close'], indicator))
silver = json.loads((root/'research/silver-snapshot.json').read_text(encoding='utf-8'))
peer = pd.DataFrame(silver['bars'])
peer.index = pd.to_datetime(peer.pop('time'), utc=True)
peer.attrs['symbol'] = 'XAGUSD'
results['gold_silver_correlation_90'] = json_result(
    _statistics('correlation', frame, peer, {'interval':'1D', 'window':91}))
out = {'snapshot_sha256':hashlib.sha256(raw).hexdigest(), 'observations':len(frame),
       'silver_sha256':hashlib.sha256((root/'research/silver-snapshot.json').read_bytes()).hexdigest(),
       'symbol':snap['symbol'], 'last_completed':snap['last_completed_open'], 'results':results}
(root/'research/vibe-method-results.json').write_text(
    json.dumps(out, ensure_ascii=False, indent=2, allow_nan=False)+'\n', encoding='utf-8')
for key, value in results.items():
    print(key, json.dumps(value, ensure_ascii=False)[:1600], flush=True)
