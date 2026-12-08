"""Acquire daily XAUUSD through the CenterQuant Vibe Dukascopy adapter."""
from datetime import datetime, timezone
from pathlib import Path
from _kit_paths import adapter_path
import json
import subprocess

root = Path(__file__).resolve().parents[1]
adapter = adapter_path()
request = {'instrument': 'xauusd', 'timeframe': 'd1',
           'from': '2024-01-01T00:00:00Z', 'to': '2026-12-09T00:00:00Z',
           'root': str(root / 'runtime/dukascopy-data')}
received_at = datetime.now(timezone.utc).isoformat()
run = subprocess.run(['node', str(adapter)], input=json.dumps(request), text=True,
                     capture_output=True, timeout=600, check=True)
response = json.loads(run.stdout)
assert response['symbol'] == 'xauusd' and response['price_basis'] == 'bid'
path = root / 'research/dukascopy-raw.json'
path.write_text(json.dumps({'request': request, 'received_at': received_at, 'response': response},
                           ensure_ascii=False, indent=2, allow_nan=False)+'\n', encoding='utf-8')
print(json.dumps({'path': str(path), 'rows': len(response['rows']),
                  'first': response['rows'][:1], 'last': response['rows'][-3:]}, ensure_ascii=False))
