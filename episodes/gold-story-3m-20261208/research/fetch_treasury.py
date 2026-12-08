"""Read dated FRED series, preserving the original source CSV."""
from datetime import datetime, timezone
from pathlib import Path
import csv
import io
import json
import requests

root=Path(__file__).resolve().parents[1]
out={'retrieved_at':datetime.now(timezone.utc).isoformat(),'series':{}}
for sid in ('DFII10','DGS10'):
    url=f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd=2026-10-01&coed=2026-12-07'
    r=requests.get(url,timeout=30);r.raise_for_status()
    (root/f'research/{sid}.csv').write_text(r.text,encoding='utf-8')
    rows=list(csv.DictReader(io.StringIO(r.text)))
    rows=[x for x in rows if x.get('observation_date','')<='2026-12-07' and x.get(sid) not in ('','.','NaN')]
    out['series'][sid]={'source_url':url,'unit':'percent per year','last':rows[-8:]}
(root/'research/fred-context.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(out,ensure_ascii=False))
