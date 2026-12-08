"""Get same-provider silver candles for the Vibe return-correlation method."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from _kit_paths import agent_root, adapter_path
import json
import subprocess
import sys

sys.path.insert(0, str(agent_root()))
from src.market_lab.dukascopy_calendar import active, close_instant

root=Path(__file__).resolve().parents[1]
adapter=adapter_path()
req={'instrument':'xagusd','timeframe':'d1','from':'2024-01-01T00:00:00Z',
     'to':'2026-12-09T00:00:00Z','root':str(root/'runtime/dukascopy-data')}
result=subprocess.run(['node',str(adapter)],input=json.dumps(req),text=True,capture_output=True,timeout=600,check=True)
data=json.loads(result.stdout)
assert data['symbol']=='xagusd' and data['price_basis']=='bid'
now=datetime.now(timezone.utc)
catalog=json.loads((agent_root() / 'src/market_lab/research-instruments.json').read_text(encoding='utf-8'))
item=next(x for x in catalog if x['symbol']=='XAGUSD')
gold=json.loads((root/'research/gold-snapshot.json').read_text(encoding='utf-8'))
cutoff=datetime.fromisoformat(gold['last_completed_close'].replace('Z','+00:00'))
bars=[]
for row in data['rows']:
    t=datetime.fromtimestamp(row['timestamp']/1000,timezone.utc)
    end=close_instant(item,t.date()) if active(item,t,'1D') else t+timedelta(days=1)
    vals=[row[k] for k in ('open','high','low','close')]
    if end>cutoff or (not active(item,t,'1D') and len(set(vals))==1 and row.get('volume')==0): continue
    bars.append({'time':t.isoformat().replace('+00:00','Z'),'close_time':end.isoformat().replace('+00:00','Z'),
                 **{k:row[k] for k in ('open','high','low','close')}})
out={'symbol':'XAGUSD','source':'Dukascopy bid, CenterQuant Vibe adapter','unit':'USD/troy ounce',
     'retrieved_at':now.isoformat(),'gold_cutoff':cutoff.isoformat(),'bars':bars,
     'raw_hashes':sorted({x['raw_hash'] for x in data['rows']})}
(root/'research/silver-snapshot.json').write_text(json.dumps(out,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')
print(json.dumps({'bars':len(bars),'last':bars[-1],'retrieved':out['retrieved_at']}))
