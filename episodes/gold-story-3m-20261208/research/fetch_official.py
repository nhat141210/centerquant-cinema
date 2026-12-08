"""Retrieve Vibe's official gold ETF and gold-futures context."""
from pathlib import Path
from _kit_paths import agent_root, adapter_path
import json
import sys

sys.path.insert(0, str(agent_root()))
from src.market_lab.official_context import get_official_context

out = get_official_context('XAUUSD', sources=('cftc', 'wgc'))
path = Path(__file__).with_name('official-context.json')
path.write_text(json.dumps(out, ensure_ascii=False, indent=2, allow_nan=False)+'\n', encoding='utf-8')
for x in out['evidence']:
    print(json.dumps({'source': x.get('source'), 'series': x.get('series_id'),
                      'status': x.get('status'), 'date': x.get('observation_date'),
                      'as_of': x.get('as_of_date'), 'last': x.get('observations', [])[-2:]}, ensure_ascii=False))
