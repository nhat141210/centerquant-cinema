"""Retain completed Vibe XAUUSD bars and run native technical indicators."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from _kit_paths import agent_root, adapter_path
import hashlib
import json
import math
import sys

root=Path(__file__).resolve().parents[1]
agent=agent_root()
sys.path.insert(0,str(agent))
from src.market_lab.dukascopy_calendar import active,close_instant
from src.market_lab.indicators import calculate_requested_indicators

raw=json.loads((root/'research/dukascopy-raw.json').read_text(encoding='utf8'))
catalog=json.loads((agent/'src/market_lab/research-instruments.json').read_text(encoding='utf8'))
item=next(v for v in catalog if v['symbol']=='XAUUSD')
cutoff=datetime.now(timezone.utc)
bars=[]
for row in raw['response']['rows']:
    t=datetime.fromtimestamp(row['timestamp']/1000,timezone.utc)
    close=close_instant(item,t.date()) if active(item,t,'1D') else t+timedelta(days=1)
    vals=[row[k] for k in ('open','high','low','close')]
    if close>cutoff:continue
    if not all(math.isfinite(v) and v>0 for v in vals) or row['low']>min(row['open'],row['close']) or row['high']<max(row['open'],row['close']):
        raise ValueError(f'Invalid OHLC at {t}')
    if not active(item,t,'1D') and len(set(vals))==1 and row.get('volume')==0: continue
    bars.append({'time':t.isoformat().replace('+00:00','Z'),'close_time':close.isoformat().replace('+00:00','Z'),
                 **{k:row[k] for k in ('open','high','low','close')}})
bars.sort(key=lambda b:b['time'])
assert len(bars)>=100 and len({b['time'] for b in bars})==len(bars)
specs=[{'name':'MA','params':[20]},{'name':'EMA','params':[50]},{'name':'RSI','params':[14]},{'name':'MACD','params':[12,26,9]}]
studies=calculate_requested_indicators(bars,specs)
for study in studies['indicators']:
    for row,b in zip(study['rows'],bars,strict=True):
        if study['name']=='MA':b['ma20']=row.get('ma1')
        elif study['name']=='EMA':b['ema50']=row.get('ema1')
        elif study['name']=='RSI':b['rsi14']=row.get('rsi1')
        elif study['name']=='MACD':b.update(macd=row.get('dif'),signal=row.get('signal'),hist=row.get('hist'))
out={'symbol':'XAUUSD','name':'Vàng giao ngay tham chiếu','source':'Dukascopy bid, qua adapter CenterQuant Vibe',
     'unit':'USD/troy ounce','interval':'1D','timezone':'UTC','retrieved_at':raw['received_at'],
     'completed_cutoff':cutoff.isoformat(),'last_completed_open':bars[-1]['time'],'last_completed_close':bars[-1]['close_time'],
     'adapter_version':raw['response']['adapter_version'],'indicator_formula_version':studies['formulaVersion'],
     'volume_note':'Provider quote volume is not treated as consolidated traded volume and is omitted.',
     'data_note':'Daily UTC buckets include valid Sunday observations; closed-session synthetic flat bars excluded by adapter.',
     'bars':bars}
path=root/'research/gold-snapshot.json'
path.write_text(json.dumps(out,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf8')
recent=bars[-30:]; floor=min(recent,key=lambda b:b['low']); peak=max(recent,key=lambda b:b['high'])
print(json.dumps({'bars':len(bars),'last10':bars[-10:],'30bar_low':floor,'30bar_high':peak,
 'sha256':hashlib.sha256(path.read_bytes()).hexdigest()},ensure_ascii=False))
