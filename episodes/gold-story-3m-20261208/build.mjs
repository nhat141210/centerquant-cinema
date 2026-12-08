import { createHash } from 'node:crypto';
import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=dirname(fileURLToPath(import.meta.url)), output=join(root,'composition');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const readJSON=async name=>JSON.parse(await readFile(join(root,name),'utf8'));
const repoRoot = process.env.CENTERQUANT_REPO;
if (!repoRoot) throw Error('Set CENTERQUANT_REPO to the cloned CenterQuant directory');
const officialLogo=join(repoRoot,'apps/mysterieslab/public/assets/center-quant/wordmark-alpine-v1.webp');
if(sha(await readFile(join(root,'assets/centerquant-logo.webp')))!==sha(await readFile(officialLogo)))throw Error('Logo differs from the original CenterQuant asset');
const snapshotBytes=await readFile(join(root,'research/gold-snapshot.json'));
const market=JSON.parse(snapshotBytes.toString('utf8'));
const silver=await readJSON('research/silver-snapshot.json');
const hourly=await readJSON('research/hourly-snapshot.json');
const native=await readJSON('research/vibe-method-results.json');
const context=await readJSON('research/official-context.json');
const fred=await readJSON('research/fred-context.json');
const cues=await readJSON('audio/cues.json');
if(sha(snapshotBytes)!==native.snapshot_sha256||sha(await readFile(join(root,'research/silver-snapshot.json')))!==native.silver_sha256)throw Error('Vibe results do not belong to these snapshots');
if(market.symbol!=='XAUUSD'||market.bars.at(-1).time.slice(0,10)!=='2026-12-07'||Math.abs(market.bars.at(-1).close-3777.625)>.001)throw Error('Unexpected daily snapshot');
if(hourly.bars.at(-1).close_time.slice(0,13)!=='2026-12-08T15'||Math.abs(hourly.bars.at(-1).close-3786.445)>.001)throw Error('Unexpected hourly snapshot');
const gold91=market.bars.slice(-91), silver91=silver.bars.slice(-91);
if(gold91.length!==91||gold91.some((bar,i)=>bar.time!==silver91[i]?.time))throw Error('Gold and silver observation timestamps differ');
const result=native.results;
if(!result.gold_silver_correlation_90||result.gold_silver_correlation_90.observations!==90)throw Error('Missing validated gold/silver correlation');
const sameDirection=gold91.slice(1).reduce((sum,bar,i)=>sum+Number((bar.close-gold91[i].close)*(silver91[i+1].close-silver91[i].close)>0),0);
if(sameDirection!==71)throw Error('The gold/silver co-movement count no longer matches the narration');
const etf=context.evidence.find(x=>x.series_id==='gold_etf_flows_monthly'&&x.status==='available');
const cot=context.evidence.find(x=>x.source==='cftc'&&x.status==='available');
if(etf?.observations.at(-1)?.observation_date!=='2026-11-30'||cot?.observation_date!=='2026-12-01')throw Error('Unexpected official gold context');
const expectedCueIds=['hook','peak','rebound','ma','ema','history1','yield','etf','calendar','bull','bear','summary','outro'];
if(JSON.stringify(cues.cues.map(c=>c.id))!==JSON.stringify(expectedCueIds))throw Error('Unexpected narration timeline');
const data={bars:market.bars,hourly:hourly.bars,silver:silver91,cues,metrics:{
  drawdown:result.drawdown,rsi_history:result.rsi_history,
  risk:result.tail_risk, garch:result.volatility_forecast, trend:result.trend_strength,
  correlation:{...result.gold_silver_correlation_90,same_direction_count:sameDirection}, structure:result.price_structure,
  etf:etf.observations.slice(-2), cot, yields:fred.series.DFII10.last
}};
await mkdir(output,{recursive:true});
await cp(join(root,'assets'),join(output,'assets'),{recursive:true});
await copyFile(join(root,'../../setup/hyperframes/node_modules/hyperframes/dist/vendor/npm/gsap@3.15.0/dist/gsap.min.js'),join(output,'assets/gsap.min.js'));
await copyFile(join(root,'audio/final-mix.wav'),join(output,'assets/mix.wav'));
await copyFile(join(root,'film.js'),join(output,'film.js'));
await writeFile(join(output,'data.js'),`window.CQ=${JSON.stringify(data)};\n`);
await writeFile(join(output,'index.html'),`<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><title>CenterQuant | Vàng 30 ngày</title>
<link rel="stylesheet" href="assets/fonts/fonts.css"><style>
html,body{margin:0;background:#111815;width:1080px;height:1920px;overflow:hidden}
#film,#film canvas{position:absolute;inset:0;width:1080px;height:1920px}.preload{position:absolute;visibility:hidden;width:1px;height:1px}
</style><script src="assets/gsap.min.js"></script><script src="data.js"></script></head>
<body><main id="film" data-composition-id="film" data-width="1080" data-height="1920" data-start="0" data-duration="${cues.duration}" data-fps="30">
<canvas id="art" width="1080" height="1920"></canvas><audio id="mix" src="assets/mix.wav" data-start="0" data-duration="${cues.duration}" data-track-index="4"></audio></main>
<img class="preload" id="logo" src="assets/centerquant-logo.webp" alt=""><img class="preload" id="grain" src="assets/grain.png" alt=""><script src="film.js"></script></body></html>`);
console.log(JSON.stringify({composition:output,duration:cues.duration,source_hash:native.snapshot_sha256,scenes:cues.cues.length}));
