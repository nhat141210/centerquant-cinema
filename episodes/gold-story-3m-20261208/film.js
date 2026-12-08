/* CenterQuant Quantitative Cinema: every plotted mark comes from Vibe's frozen XAUUSD snapshot. */
(() => {
  const ctx=document.getElementById('art').getContext('2d');
  const logo=document.getElementById('logo'), grain=document.getElementById('grain');
  const {bars,hourly,silver,metrics,cues}=window.CQ, clips=cues.cues;
  const W=1080,H=1920;
  const C={ink:'#111815',paper:'#f5f1e9',gold:'#e8c58b',muted:'#aebbb3',teal:'#a8d7c3',coral:'#f19a83',grid:'#d7d7bc2e',shadow:'#e0b274'};
  const last=bars.at(-1), byDay=d=>bars.find(b=>b.time.startsWith(d));
  const low=byDay('2026-11-25'), close=byDay('2026-12-07');
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  const ramp=(t,a,b)=>ease((t-a)/(b-a));
  const mix=(a,b,t)=>a+(b-a)*t;
  const fmt=v=>Math.round(v).toLocaleString('vi-VN');
  function text(s,x,y,size=40,color=C.paper,weight=700,align='left'){
    ctx.font=`${weight} ${size}px Inter, sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(s,x,y);
  }
  function stroke(points,color=C.grid,width=2,dash=[]){
    if(points.length<2)return;ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.stroke();ctx.restore();
  }
  function dot(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()}
  function partial(points,f){
    if(points.length<2)return points;let p=clamp(f)*(points.length-1),i=Math.floor(p),out=points.slice(0,i+1);
    if(i<points.length-1)out.push([mix(points[i][0],points[i+1][0],p-i),mix(points[i][1],points[i+1][1],p-i)]);return out;
  }
  function background(id,t){
    const family=['jobs','rates','calendar','yield','etf','cot'].includes(id)?'macro':(['bull','bull-far','bear','summary'].includes(id)?'scenario':'market');
    const palettes={market:['#1f211e','#121916','#101612','#675035'],macro:['#1b2222','#111a1a','#101612','#3a5550'],scenario:['#20221b','#151b16','#111510','#665132']};
    const p=palettes[family],g=ctx.createLinearGradient(0,0,1080,1920);g.addColorStop(0,p[0]);g.addColorStop(.58,p[1]);g.addColorStop(1,p[2]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(800+30*Math.sin(t*.12),1000,40,790,1030,920);glow.addColorStop(0,p[3]+'70');glow.addColorStop(1,p[3]+'00');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    if(grain.complete&&grain.naturalWidth){ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.11;ctx.drawImage(grain,0,0,W,H);ctx.restore()}
  }
  function brand(x=64,y=43,w=270){if(logo.complete&&logo.naturalWidth)ctx.drawImage(logo,x,y,w,w/3)}
  function intro(kicker,heading,t){
    const a=ramp(t,0,.52);ctx.save();ctx.globalAlpha=a;ctx.translate(0,18*(1-a));
    text(kicker,110,244,31,C.gold,700);stroke([[110,275],[925,275]],'#e8c58b55',1.5);
    heading.split('\n').forEach((s,i)=>text(s,106,390+i*93,78,C.paper,800));ctx.restore();
  }
  function caption(s){
    if(!s)return;const max=820,lines=[];ctx.font='600 43px Inter, sans-serif';
    for(const para of s.split('\n')){let row='';for(const word of para.split(' ')){const test=row?row+' '+word:word;if(ctx.measureText(test).width>max&&row){lines.push(row);row=word}else row=test}if(row)lines.push(row)}
    const top=1505, h=lines.length*57+35;ctx.fillStyle='#101713ea';ctx.fillRect(94,top-40,892,h);ctx.fillStyle=C.gold;ctx.fillRect(94,top-40,4,h);
    lines.forEach((s,i)=>text(s,118,top+i*57,43,C.paper,600));
  }
  function grid(y,values,left=174,right=925){for(const v of values){const yy=y(v);stroke([[left,yy],[right,yy]],C.grid,1);text(fmt(v),left-13,yy+9,25,C.muted,600,'right')}}
  // Keep marks inside the plot rather than centering the first mark on the axis.
  // The grid labels end 13 px to the left of `left`; reserve a further 24 px
  // between the plot boundary and the edge of the widest mark.
  function plotX(i,count,left,right,markWidth){
    const padding=24+markWidth/2;
    if(count<1||right-left<=padding*2)throw Error('Chart has insufficient room for its data marks');
    return mix(left+padding,right-padding,count===1?.5:i/(count-1));
  }
  function candle(b,x,y,width,opacity=1){
    const rising=b.close>=b.open,c=rising?C.teal:C.coral,top=y(Math.max(b.open,b.close)),bottom=y(Math.min(b.open,b.close));
    ctx.save();ctx.globalAlpha=clamp(opacity);stroke([[x,y(b.high)],[x,y(b.low)]],c,Math.max(2,width*.055));
    const g=ctx.createLinearGradient(x-width/2,top,x+width/2,bottom);g.addColorStop(0,rising?'#d5efdf':'#ffd4c2');g.addColorStop(1,rising?'#628f7f':'#b9614e');ctx.fillStyle=g;ctx.fillRect(x-width/2,top,width,Math.max(3,bottom-top));ctx.restore();
  }
  function lineSeries(data,key,x,y,f,color,width=4){const pts=data.map((b,i)=>[x(i),y(b[key])]);const p=partial(pts,f);stroke(p,color,width);return p}
  function history(t,mode){
    const data=bars.filter(b=>b.time>='2026-11-18'&&b.time<='2026-12-07T23:59:59Z');
    const left=173,right=916,top=760,bottom=1300,x=i=>plotX(i,data.length,left,right,28),y=v=>bottom-(v-3350)/(3900-3350)*(bottom-top);
    grid(y,[3400,3600,3800],left,right);let limit=mode==='low'?data.findIndex(b=>b.time.startsWith('2026-11-25')):data.length-1;
    const reveal=ramp(t,.15,2.6),n=limit*reveal;
    data.forEach((b,i)=>{if(i<=limit)candle(b,x(i),y,28,clamp(n-i+1))});
    const li=data.findIndex(b=>b.time.startsWith('2026-11-25'));if(n>=li-.5){dot(x(li),y(low.low),7,C.coral);stroke([[x(li),y(low.low)],[x(li),y(low.low)+42]],C.coral,2);text('25/11',x(li),y(low.low)+81,28,C.muted,700,'center')}
    if(mode!=='low'&&reveal>.9){dot(x(data.length-1),y(close.close),8,C.gold);stroke([[x(data.length-1),y(close.close)],[x(data.length-1)-82,y(close.close)-50]],C.gold,2);text('07/12',x(data.length-1)-90,y(close.close)-57,28,C.gold,700,'right')}
    text('GIÁ VÀNG · USD/OZ',175,1370,26,C.muted,700);
  }
  function hook(t){
    intro('VÀNG THẾ GIỚI · 30 NGÀY','MỘT NHỊP HỒI,\nMỘT PHÉP THỬ',t);
    const a=ramp(t,.2,1);ctx.save();ctx.globalAlpha=a;text('+10,3%',103,730,158,C.gold,800);text('TỪ ĐÁY 25/11 ĐẾN ĐÓNG 07/12',111,800,29,C.muted,700);ctx.restore();
    const data=bars.filter(b=>b.time>='2026-11-25'&&b.time<='2026-12-07T23:59:59Z'),x=i=>plotX(i,data.length,155,925,38),y=v=>1260-(v-3350)/(3900-3350)*350;
    grid(y,[3400,3600,3800],155,925);const show=ramp(t,.2,3.2);data.forEach((b,i)=>candle(b,x(i),y,38,clamp(show*data.length-i)));
    dot(x(0),y(low.low),7,C.coral);if(show>.95)dot(x(data.length-1),y(close.close),7,C.gold);
    text('25/11',155,1320,28,C.muted,600);text('07/12',925,1320,28,C.muted,600,'right');
  }
  function lowScene(t){intro('25/11 · ĐÁY','3.426',t);text('USD / OUNCE',112,485,34,C.gold,700);history(t,'low')}
  function closeScene(t){intro('07/12 · GIÁ ĐÓNG CỬA','3.778',t);text('+10,3% SO VỚI ĐÁY 25/11',111,485,33,C.gold,700);history(t,'close')}
  function pullback(t){
    intro('07/12 · BIÊN ĐỘ PHIÊN','LÊN CAO,\nRỒI LÙI LẠI',t);
    const top=670,bottom=1305,y=v=>bottom-(v-3725)/(3840-3725)*(bottom-top),x=490;
    for(const v of [3740,3780,3820])stroke([[200,y(v)],[916,y(v)]],C.grid,1);
    candle(close,x,y,175,ramp(t,.25,1.3));
    const h=y(close.high),c=y(close.close);stroke([[x+96,h],[820,h]],'#e8c58b99',2,[7,8]);stroke([[x+96,c],[820,c]],'#f19a8399',2,[7,8]);
    stroke([[820,h],[820,mix(h,c,ramp(t,.7,2.1))]],C.gold,4);dot(820,h,6,C.gold);dot(820,c,6,C.coral);
    text('ĐỈNH PHIÊN',270,610,28,C.muted,700);text('3.823',270,655,53,C.gold,800);text('GIÁ ĐÓNG CỬA',270,1390,28,C.muted,700);text('3.778',520,1390,43,C.paper,800);
  }
  function technical(t,kind){
    const isMA=kind==='ma';intro(isMA?'CẤU TRÚC GIÁ · MA20':'CẤU TRÚC GIÁ · EMA50',isMA?'GIÁ TRỞ LẠI\nTRÊN MA20':'MỐC KẾ TIẾP\nPHÍA TRÊN',t);
    text(isMA?'3.686':'3.873',109,665,112,isMA?C.gold:C.paper,800);text('USD',563,665,36,C.muted,700);
    const data=bars.slice(-20),left=174,right=916,top=800,bottom=1280,x=i=>plotX(i,data.length,left,right,22);
    let values=data.flatMap(b=>[b.low,b.high,b.ma20,...(isMA?[]:[b.ema50])]);const lo=Math.floor(Math.min(...values)/100)*100,hi=Math.ceil(Math.max(...values)/100)*100,y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
    grid(y,[3500,3700,3900].filter(v=>v>=lo&&v<=hi),left,right);
    const show=ramp(t,.2,2.2);data.forEach((b,i)=>candle(b,x(i),y,22,clamp(show*data.length-i)));
    lineSeries(data,'ma20',x,y,ramp(t,.4,2.5),C.gold,4);if(!isMA)lineSeries(data,'ema50',x,y,ramp(t,.7,2.7),'#c8c4e7',4);
    stroke([[180,1367],[230,1367]],C.gold,4);text('MA20',244,1376,28,C.gold,700);if(!isMA){stroke([[420,1367],[470,1367]],'#c8c4e7',4);text('EMA50',484,1376,28,'#c8c4e7',700)}
  }
  function momentum(t){
    intro('ĐỘNG LƯỢNG · RSI14','TỪ 30,7\nLÊN 50,7',t);text('25/11',113,645,33,C.muted,700);text('07/12',744,645,33,C.gold,700);
    const data=bars.filter(b=>b.time>='2026-11-25'&&b.time<='2026-12-07T23:59:59Z'),left=175,right=920,top=750,bottom=1285,x=i=>plotX(i,data.length,left,right,16),y=v=>bottom-v/100*(bottom-top);
    grid(y,[30,50,70],left,right);const pts=partial(data.map((b,i)=>[x(i),y(b.rsi14)]),ramp(t,.3,2.8));stroke(pts,'#e5c38a30',15);stroke(pts,C.gold,5);if(pts.length>1)dot(...pts.at(-1),8,C.gold);
    dot(x(0),y(data[0].rsi14),7,C.coral);text('RSI14',176,1370,28,C.gold,700);
  }
  function jobs(t){
    intro('MỸ · BÁO CÁO THÁNG 11','VIỆC LÀM\nCHẬM LẠI',t);
    const a=ramp(t,.15,.9),b=ramp(t,1.1,1.9);ctx.save();ctx.globalAlpha=a;text('−6.000',105,755,158,C.coral,800);text('VIỆC LÀM PHI NÔNG NGHIỆP',113,831,30,C.muted,700);stroke([[110,900],[925,900]],'#e8c58b60',2);ctx.globalAlpha=b;text('4,0%',106,1130,157,C.paper,800);text('TỶ LỆ THẤT NGHIỆP',113,1207,30,C.muted,700);ctx.restore();
  }
  function rates(t){
    intro('FED · LỢI SUẤT · VÀNG','PHÉP THỬ\nTỪ VĨ MÔ',t);
    const a=ramp(t,.2,1),b=ramp(t,1.3,2.2),c=ramp(t,2.5,3.2);ctx.save();ctx.globalAlpha=a;text('NẾU LỢI SUẤT TĂNG',110,730,49,C.paper,800);text('↑',840,730,100,C.gold,700);stroke([[115,792],[900,792]],'#e8c58b77',2);ctx.globalAlpha=b;
    text('CHI PHÍ CƠ HỘI',110,970,48,C.gold,800);text('CÓ THỂ TĂNG',110,1040,36,C.muted,700);ctx.globalAlpha=c;stroke([[115,1110],[900,1110]],'#e8c58b77',2);text('VÀNG KHÔNG TRẢ LÃI',110,1230,42,C.paper,700);ctx.restore();
  }
  function calendar(t){
    intro('MỸ · 10/12/2026','TIN TỨC CÓ THỂ\nKHUẤY ĐỘNG VÀNG',t);
    const a=ramp(t,.15,1),b=ramp(t,1.4,2.2),g=ramp(t,.2,2.3);stroke([[155,700],[155,mix(700,1280,g)]],'#e8c58b9a',3);
    ctx.save();ctx.globalAlpha=a;dot(155,760,10,C.gold);text('QUYẾT ĐỊNH LÃI SUẤT',220,780,41,C.paper,700);text('CỤC DỰ TRỮ LIÊN BANG',224,837,28,C.muted,700);ctx.globalAlpha=b;dot(155,1110,10,C.paper);text('SỐ LIỆU LẠM PHÁT',220,1130,41,C.paper,700);text('GIÁ CẢ TẠI MỸ',224,1187,28,C.muted,700);ctx.restore();
  }
  function scenario(t,kind){
    const up=kind==='bull';intro(up?'KỊCH BẢN · PHÍA TRÊN':'KỊCH BẢN · PHÍA DƯỚI',up?'VƯỢT VÀ GIỮ\n3.823':'NẾU THỦNG\n3.747',t);
    text(up?'THEO DÕI EMA50':'THEO DÕI MA20',111,615,32,C.muted,700);text(up?'3.873':'3.686',107,720,104,up?C.gold:C.coral,800);
    const data=bars.slice(-4),left=245,right=710,top=820,bottom=1330,x=i=>mix(left,right,i/(data.length-1)),y=v=>bottom-(v-3580)/(3940-3580)*(bottom-top);
    grid(y,[3600,3700,3800,3900],180,920);data.forEach((b,i)=>candle(b,x(i),y,60,clamp(ramp(t,.1,1.5)*data.length-i)));
    const trigger=up?close.high:close.low,target=up?close.ema50:close.ma20;
    stroke([[180,y(trigger)],[920,y(trigger)]],up?C.gold:C.coral,3,[10,9]);stroke([[180,y(target)],[920,y(target)]],up?'#c8c4e7':C.gold,3,[4,8]);
    text(up?'3.823':'3.747',917,y(trigger)-12,27,up?C.gold:C.coral,800,'right');text(up?'EMA50':'MA20',917,y(target)-12,27,C.paper,800,'right');
    text('03/12',245,1395,28,C.muted,600,'center');text('07/12',710,1395,28,C.muted,600,'center');
  }
  function summary(t){
    intro('SAU NHỊP HỒI','BÊN MUA ĐANG\nTHỬ GIÀNH LẠI ĐÀ',t);
    const data=bars.filter(b=>b.time>='2026-11-25'&&b.time<='2026-12-07T23:59:59Z'),left=185,right=920,top=795,bottom=1295,x=i=>plotX(i,data.length,left,right,18),y=v=>bottom-(v-3350)/(3900-3350)*(bottom-top);
    const reveal=ramp(t,.2,2.5),points=data.map((b,i)=>[x(i),y(b.close)]);stroke([[left,y(close.high)],[right,y(close.high)]],C.gold+'55',2,[7,9]);stroke([[left,y(close.low)],[right,y(close.low)]],C.coral+'55',2,[7,9]);stroke(partial(points,reveal),'#e8c58b35',14);stroke(partial(points,reveal),C.gold,5);if(reveal>.95)dot(...points.at(-1),8,C.gold);
    text('GIÁ HÔM NAY',right,y(close.close)-22,26,C.paper,700,'right');text('NHỊP GẦN ĐÂY',left,1360,27,C.muted,700);text('BỨC TRANH CHƯA KHÉP',right,1360,27,C.gold,700,'right');
  }
  const decimal=(n,d=1)=>Number(n).toFixed(d).replace('.',',');
  function nowScene(t){
    intro('08/12 · 22:00 GIỜ VIỆT NAM','GIÁ VÀNG\nTHEO GIỜ',t);text(fmt(hourly.at(-1).close),108,665,115,C.gold,800);text('USD / OUNCE',110,720,31,C.muted,700);
    const left=174,right=918,top=800,bottom=1280,x=i=>plotX(i,hourly.length,left,right,28);
    const lo=Math.floor(Math.min(...hourly.map(b=>b.low))/20)*20-20,hi=Math.ceil(Math.max(...hourly.map(b=>b.high))/20)*20+20,y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
    const levels=[];for(let v=lo+20;v<hi;v+=40)levels.push(v);grid(y,levels,left,right);
    const take=ramp(t,.2,2.5);hourly.forEach((b,i)=>candle(b,x(i),y,28,clamp(take*hourly.length-i)));
    text('07:00',left,1360,29,C.muted,700);text('22:00',right,1360,29,C.gold,700,'right');
  }
  function longScene(t,id){
    intro('VÀNG · BỨC TRANH DÀI HẠN','TỪ ĐỈNH CAO\nĐẾN NHỊP HỒI',t);
    const data=bars.filter(b=>b.time>='2026-01-01'),left=180,right=920,top=805,bottom=1290,x=i=>plotX(i,data.length,left,right,16),y=v=>bottom-(v-3200)/(5800-3200)*(bottom-top);
    grid(y,[3500,4500,5500],left,right);const points=data.map((b,i)=>[x(i),y(b.close)]),reveal=ramp(t,.2,3.2),p=partial(points,reveal);stroke(p,'#e8c58b36',14);stroke(p,C.gold,4);
    const peakIndex=data.findIndex(b=>b.time.startsWith('2026-01-28')),troughIndex=data.findIndex(b=>b.time.startsWith('2026-11-20'));
    if(reveal*(points.length-1)>=peakIndex-.5){dot(x(peakIndex),y(data[peakIndex].close),8,C.gold);text('ĐẦU NĂM',x(peakIndex)+14,y(data[peakIndex].close)+42,25,C.gold,700)}
    if(reveal*(points.length-1)>=troughIndex-.5){dot(x(troughIndex),y(data[troughIndex].close),8,C.coral);text('CUỐI THÁNG 11',x(troughIndex)-12,y(data[troughIndex].close)-22,25,C.coral,700,'right')}
    if(reveal>.98){dot(...points.at(-1),8,C.paper);text('HÔM NAY',right,y(data.at(-1).close)-26,25,C.paper,700,'right')}
  }
  function candleLesson(t){
    intro('07/12 · ĐỌC BIỂU ĐỒ','MỘT CÂY NẾN\nCHO TA BIẾT GÌ?',t);
    const y=v=>1300-(v-3725)/(3840-3725)*600,x=470;for(const v of [3740,3780,3820])stroke([[180,y(v)],[920,y(v)]],C.grid,1);candle(close,x,y,160,ramp(t,.15,1));
    const labels=[['CAO',close.high,C.gold],['MỞ',close.open,C.paper],['ĐÓNG',close.close,C.paper],['THẤP',close.low,C.coral]];
    labels.forEach(([name,v,c],i)=>{const a=ramp(t,.5+i*.35,1.0+i*.35);ctx.save();ctx.globalAlpha=a;stroke([[x+95,y(v)],[688,y(v)]],c+'aa',2,[5,7]);text(name,705,y(v)+9,30,c,700);ctx.restore()});
  }
  function trendStory(t){
    intro('SO VỚI GIÁ TRUNG BÌNH','HAI NHỊP,\nHAI TÍN HIỆU',t);
    const data=bars.slice(-50),left=174,right=916,top=735,bottom=1260,x=i=>plotX(i,data.length,left,right,14);
    const values=data.flatMap(b=>[b.low,b.high,b.ma20,b.ema50]),lo=Math.floor(Math.min(...values)/100)*100,hi=Math.ceil(Math.max(...values)/100)*100;
    const y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top),levels=[];for(let v=lo+100;v<hi;v+=200)levels.push(v);grid(y,levels,left,right);
    const show=ramp(t,.2,2.8);data.forEach((b,i)=>candle(b,x(i),y,14,clamp(show*data.length-i)));
    lineSeries(data,'ma20',x,y,ramp(t,.35,2.6),C.gold,5);lineSeries(data,'ema50',x,y,ramp(t,.55,2.8),'#c8c4e7',5);
    const currentX=x(data.length-1),currentY=y(close.close);stroke([[left,currentY],[right,currentY]],'#f5f1e94d',2,[8,9]);dot(currentX,currentY,8,C.paper);
    stroke([[142,1365],[190,1365]],C.gold,5);text('MỨC TRUNG BÌNH NGẮN HẠN',204,1375,25,C.gold,700);
    stroke([[555,1365],[603,1365]],'#c8c4e7',5);text('MỨC TRUNG BÌNH DÀI HẠN',617,1375,25,'#c8c4e7',700);
  }
  function averagePlain(t,period){
    const short=period===20,field=short?'ma20':'ema50',value=close[field];
    intro('SO VỚI GIÁ TRUNG BÌNH',short?'GIÁ ĐANG\nỞ PHÍA TRÊN':'MỘT MỐC\nỞ PHÍA TRÊN',t);
    text(fmt(value),108,665,110,short?C.gold:C.paper,800);text(short?'TRUNG BÌNH 20 NẾN':'TRUNG BÌNH 50 NẾN CÓ TRỌNG SỐ',112,720,29,C.muted,700);
    const data=bars.slice(-20),left=174,right=916,top=800,bottom=1280,x=i=>plotX(i,data.length,left,right,22),vals=data.flatMap(b=>[b.low,b.high,b[field]]),lo=Math.floor(Math.min(...vals)/100)*100,hi=Math.ceil(Math.max(...vals)/100)*100,y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
    grid(y,[3500,3700,3900].filter(v=>v>=lo&&v<=hi),left,right);const show=ramp(t,.2,2.4);data.forEach((b,i)=>candle(b,x(i),y,22,clamp(show*data.length-i)));lineSeries(data,field,x,y,ramp(t,.4,2.6),short?C.gold:'#c8c4e7',4);
    stroke([[180,1365],[230,1365]],short?C.gold:'#c8c4e7',4);text(short?'TRUNG BÌNH 20 NẾN':'TRUNG BÌNH 50 NẾN',245,1374,28,C.paper,700);
  }
  function momentumPlain(t){
    intro('DIỄN BIẾN GẦN ĐÂY','NHỊP HỒI\nĐANG KHỎE HƠN',t);text('TỪ CUỐI THÁNG 11',112,680,32,C.gold,700);
    const data=bars.filter(b=>b.time>='2026-11-25'&&b.time<='2026-12-07T23:59:59Z'),left=175,right=920,top=800,bottom=1280,x=i=>plotX(i,data.length,left,right,16),y=v=>bottom-(v-3500)/(3900-3500)*(bottom-top);
    grid(y,[3500,3700,3900],left,right);const p=partial(data.map((b,i)=>[x(i),y(b.close)]),ramp(t,.2,3));stroke(p,'#e8c58b38',14);stroke(p,C.gold,5);if(p.length>1)dot(...p.at(-1),8,C.gold);
    text('25/11',left,1360,28,C.muted,700);text('07/12',right,1360,28,C.gold,700,'right');
  }
  function historyPlain(t){
    const q=metrics.rsi_history.comparisons.find(x=>x.horizon_bars===20),threshold=metrics.rsi_history.threshold,horizon=q.horizon_bars,starts=[];
    for(let i=1;i+horizon<bars.length;i++)if(bars[i-1].rsi14>threshold&&bars[i].rsi14<=threshold&&(!starts.length||i>=starts.at(-1)+horizon))starts.push(i);
    if(starts.length!==q.completed_events)throw Error(`Historical paths ${starts.length} != Vibe events ${q.completed_events}`);
    const paths=starts.map(i=>bars.slice(i,i+horizon+1).map(b=>(b.close/bars[i].close-1)*100)),flat=paths.flat(),pad=(Math.max(...flat)-Math.min(...flat))*.08;
    const ymin=Math.min(...flat)-pad,ymax=Math.max(...flat)+pad,left=190,right=914,top=790,bottom=1270,x=i=>mix(left,right,i/horizon),y=v=>bottom-(v-ymin)/(ymax-ymin)*(bottom-top);
    intro('LỊCH SỬ · CÙNG MỨC ĐÀ','CÙNG ĐIỂM XUẤT PHÁT,\nNHIỀU NGẢ ĐƯỜNG',t);
    stroke([[left,y(0)],[right,y(0)]],'#d2d4c36d',2,[8,9]);
    const reveal=ramp(t,.3,3.7);
    paths.forEach(p=>{const pts=p.map((v,i)=>[x(i),y(v)]),end=p.at(-1),col=end<0?C.coral:C.teal;stroke(partial(pts,reveal),col+'68',2);if(reveal>.96)dot(x(horizon),y(end),4,col+'aa')});
    text('MỨC XUẤT PHÁT',left,y(0)-16,24,C.muted,700);text('SAU 20 NẾN NGÀY',right,y(0)-16,24,C.muted,700,'right');
    text('NHỮNG LẦN CÓ THẬT TRONG DỮ LIỆU',left,1360,27,C.muted,700);
  }
  function volatilityPlain(t){
    const w=metrics.risk.daily_risk.windows,vs=[w['30'].realized_volatility*100,w['90'].realized_volatility*100];
    intro('MỨC RUNG LẮC CỦA GIÁ','GẦN ĐÂY\nMẠNH HƠN',t);
    const x0=210,x1=900,scale=v=>mix(x0,x1,v/2.2);stroke([[x0,750],[x0,1280]],'#e8c58b55',2);
    [['30 NẾN',vs[0],C.gold,860],['90 NẾN',vs[1],C.teal,1130]].forEach(([label,v,c,y],i)=>{text(label,110,y-70,33,C.paper,700);ctx.fillStyle=c;ctx.fillRect(x0,y-34,(scale(v)-x0)*ramp(t,.3+i*.5,1.8+i*.5),52);text(decimal(v,1)+'%',scale(v)+25,y+10,52,c,800)});
    text('DAO ĐỘNG ĐO CHO MỖI NẾN',210,1370,27,C.muted,700);
  }
  function lossesPlain(t){
    intro('30 NẾN NGÀY GẦN NHẤT','2 LẦN GIẢM\nTỪ 2,8%',t);
    const recent=bars.slice(-31),returns=recent.slice(1).map((b,i)=>b.close/recent[i].close-1),left=180,right=920,mid=1080,range=Math.max(.04,...returns.map(Math.abs))*1.15,x=i=>plotX(i,returns.length,left,right,14),y=v=>mid-v/range*250;
    stroke([[left,y(0)],[right,y(0)]],'#bfc7ae80',2);text('0%',left-12,y(0)+9,27,C.muted,600,'right');stroke([[left,y(-.028)],[right,y(-.028)]],'#f19a8399',2,[7,8]);text('−2,8%',left-12,y(-.028)+9,25,C.coral,700,'right');
    const take=ramp(t,.2,3);returns.forEach((v,i)=>{ctx.save();ctx.globalAlpha=clamp(take*returns.length-i);ctx.fillStyle=v<=-.028?C.coral:v>=0?C.teal:'#a68c81';ctx.fillRect(x(i)-7,Math.min(y(v),mid),14,Math.max(3,Math.abs(y(v)-mid)));ctx.restore()});
    text('MỖI CỘT LÀ MỘT NẾN NGÀY',180,1390,27,C.muted,700);
  }
  function backtestPlain(t){
    const b=metrics.risk.daily_risk.windows['30'].backtest;
    intro('KIỂM TRA TRÊN DỮ LIỆU CŨ','GIẢM MẠNH\nHƠN DỰ TÍNH',t);
    text(String(b.violations),108,785,164,C.coral,800);text('LẦN',565,785,42,C.paper,700);text('TRONG '+fmt(b.observations)+' NẾN KIỂM TRA',112,865,32,C.muted,700);
    const l=112,r=920,y=1040;ctx.fillStyle='#ffffff20';ctx.fillRect(l,y,r-l,36);ctx.fillStyle=C.coral;ctx.fillRect(l,y,(r-l)*(b.violations/b.observations)*ramp(t,.2,2),36);text('MỨC GIẢM THỰC TẾ',112,1195,39,C.paper,700);text('ĐÃ CÓ LÚC VƯỢT NGƯỠNG',112,1260,32,C.gold,700);
  }
  function forecastVolPlain(t){
    const data=metrics.garch.result.forecast_vol.map(v=>v*100);
    intro('MÔ HÌNH ĐỘ DAO ĐỘNG','NHÌN TỚI\n5 NẾN TIẾP',t);text(decimal(data[0],1)+'%',108,670,116,C.gold,800);text('MỨC DAO ĐỘNG ƯỚC TÍNH / NẾN',112,730,28,C.muted,700);
    const left=210,right=910,base=1300,top=815,x=i=>mix(left,right,i/4),y=v=>base-v/2.2*(base-top);stroke([[left-50,base],[right+45,base]],'#c2c8b36b',2);
    data.forEach((v,i)=>{const h=(base-y(v))*ramp(t,.25+i*.25,1.5+i*.25);ctx.fillStyle=i? '#c6b18b':C.gold;ctx.fillRect(x(i)-42,base-h,84,h);text(String(i+1),x(i),1360,30,C.muted,700,'center')});
  }
  function correlationPlain(t){
    intro('VÀNG VÀ BẠC','71 / 90\nLẦN CÙNG CHIỀU',t);text('SO CÙNG THỜI ĐIỂM ĐÓNG GIÁ',112,670,28,C.muted,700);
    const gold=bars.slice(-91),left=174,right=920,top=800,bottom=1280,ga=gold.map(b=>b.close/gold[0].close*100),si=silver.map(b=>b.close/silver[0].close*100),lo=Math.floor(Math.min(...ga,...si)/10)*10,hi=Math.ceil(Math.max(...ga,...si)/10)*10,x=i=>plotX(i,gold.length,left,right,10),y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
    const values=[];for(let v=lo;v<=hi;v+=10)values.push(v);grid(y,values,left,right);const take=ramp(t,.2,3);
    stroke(partial(ga.map((v,i)=>[x(i),y(v)]),take),C.gold,5);stroke(partial(si.map((v,i)=>[x(i),y(v)]),take),'#b7cfe4',5);
    stroke([[180,1365],[225,1365]],C.gold,5);text('VÀNG',240,1374,27,C.gold,700);stroke([[420,1365],[465,1365]],'#b7cfe4',5);text('BẠC',480,1374,27,'#b7cfe4',700);text('ĐẦU KỲ = 100',900,1374,25,C.muted,700,'right');
  }
  function yieldStory(t){
    const yields=metrics.yields.filter(r=>r.observation_date>='2026-11-25').map(r=>({date:r.observation_date,v:Number(r.DFII10)})).filter(r=>byDay(r.date));
    const golds=yields.map(r=>({date:r.date,v:byDay(r.date).close}));if(yields.length<2)throw Error('Insufficient matched gold/yield observations');
    const goldIndex=golds.map(r=>r.v/golds[0].v*100),yieldIndex=yields.map(r=>r.v/yields[0].v*100),left=210,right=920,x=i=>plotX(i,yields.length,left,right,10),lo=99,hi=108;
    const scale=(v,top,bottom)=>bottom-(v-lo)/(hi-lo)*(bottom-top),show=ramp(t,.25,2.5);
    intro('VÀNG VÀ TRÁI PHIẾU','HAI LỰC ĐỀU\nĐI LÊN',t);
    const tracks=[{name:'GIÁ VÀNG',data:goldIndex,top:760,bottom:995,color:C.gold,shape:'round'},{name:'LÃI TRÁI PHIẾU SAU LẠM PHÁT',data:yieldIndex,top:1055,bottom:1290,color:C.teal,shape:'diamond'}];
    tracks.forEach(({name,data,top,bottom,color,shape})=>{
      const y=v=>scale(v,top,bottom),base=y(100);stroke([[left,base],[right,base]],'#cdd0bd48',2,[7,9]);text('MỨC ĐẦU KỲ',right-8,base-10,20,C.muted,600,'right');
      text(name,left,top-20,25,color,700);const pts=data.map((v,i)=>[x(i),y(v)]);stroke(partial(pts,show),color,5);
      if(show>.96)pts.forEach(([px,py])=>{if(shape==='round')dot(px,py,4,color);else{ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(px,py-5);ctx.lineTo(px+5,py);ctx.lineTo(px,py+5);ctx.lineTo(px-5,py);ctx.closePath();ctx.fill()}});
    });
    text('CUỐI THÁNG 11',left,1360,25,C.muted,700);text('ĐẦU THÁNG 12',right,1360,25,C.gold,700,'right');
  }
  function etfPlain(t){
    intro('QUỸ NẮM GIỮ VÀNG TOÀN CẦU','DÒNG VỐN\nĐỔI CHIỀU',t);
    const data=metrics.etf,mid=1040,scale=10,xs=[360,715];stroke([[190,mid],[900,mid]],'#d8d6bd99',2);
    data.forEach((row,i)=>{const val=row.value,h=Math.abs(val)*scale*ramp(t,.2+i*.5,1.8+i*.5);ctx.fillStyle=val>0?C.teal:C.coral;ctx.fillRect(xs[i]-80,val>0?mid-h:mid,160,h);text(val>0?'VỐN ĐI VÀO':'VỐN RÚT RA',xs[i],val>0?mid-h-35:mid+h+60,31,val>0?C.teal:C.coral,800,'center');text(i?'THÁNG 11':'THÁNG 10',xs[i],1370,30,C.muted,700,'center')});
  }
  function cotPlain(t){
    const c=metrics.cot,net=c.positions_contracts.noncommercial_long-c.positions_contracts.noncommercial_short,change=c.reported_weekly_changes_contracts.noncommercial_long-c.reported_weekly_changes_contracts.noncommercial_short,prior=net-change;
    intro('HỢP ĐỒNG VÀNG · 01/12','VỊ THẾ MUA RÒNG\nĐANG THU HẸP',t);text(fmt(net),108,665,102,C.gold,800);text('HỢP ĐỒNG · NHÓM PHI THƯƠNG MẠI',112,720,27,C.muted,700);
    const base=1300,top=830,xs=[360,715],vals=[prior,net],y=v=>base-v/180000*(base-top);stroke([[190,base],[900,base]],'#d8d6bd90',2);
    vals.forEach((v,i)=>{const h=(base-y(v))*ramp(t,.3+i*.45,1.8+i*.45);ctx.fillStyle=i?C.gold:'#92ada1';ctx.fillRect(xs[i]-82,base-h,164,h);text(fmt(v),xs[i],base-h-35,37,i?C.gold:C.paper,800,'center');text(i?'01/12':'24/11',xs[i],1360,30,C.muted,700,'center')});
  }
  function scenarioPlain(t,kind){
    const up=kind==='bull',trigger=up?close.high:close.low;
    intro(up?'NẾU GIÁ ĐI LÊN':'NẾU GIÁ ĐI XUỐNG',up?'ĐÓNG CỬA TRÊN\nĐỈNH PHIÊN':'ĐÓNG CỬA DƯỚI\nĐÁY PHIÊN',t);
    const data=bars.slice(-6),left=235,right=770,top=790,bottom=1315,x=i=>plotX(i,data.length,left,right,55),lo=Math.min(...data.map(b=>b.low))-45,hi=Math.max(...data.map(b=>b.high))+45,y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
    for(const v of [lo+(hi-lo)/3,lo+2*(hi-lo)/3])stroke([[170,y(v)],[920,y(v)]],C.grid,1);
    data.forEach((b,i)=>candle(b,x(i),y,55,clamp(ramp(t,.1,1.5)*data.length-i)));
    stroke([[170,y(trigger)],[920,y(trigger)]],up?C.gold:C.coral,3,[10,9]);
    const day=b=>b.time.slice(8,10)+'/'+b.time.slice(5,7);
    text(fmt(trigger),917,y(trigger)-14,34,up?C.gold:C.coral,800,'right');text(day(data[0]),x(0),1395,25,C.muted,600,'center');text(day(data.at(-1)),x(data.length-1),1395,25,C.muted,600,'center');
  }
  const render={hook,now:nowScene,peak:longScene,depth:longScene,drawdown:longScene,low:lowScene,rebound:pullback,ma:candleLesson,
    ema:trendStory,rsi:t=>averagePlain(t,50),macd:momentumPlain,adx:momentumPlain,history1:historyPlain,history2:historyPlain,
    volatility:volatilityPlain,var:lossesPlain,backtest:backtestPlain,garch:forecastVolPlain,correlation:correlationPlain,
    yield:yieldStory,'yield-contrast':yieldStory,jobs,etf:etfPlain,'etf-compare':etfPlain,cot:cotPlain,calendar,
    bull:t=>scenarioPlain(t,'bull'),'bull-far':t=>scenarioPlain(t,'bull'),bear:t=>scenarioPlain(t,'bear'),summary};
  const grouped={peak:'peak',depth:'peak',drawdown:'peak',macd:'macd',adx:'macd',history1:'history1',history2:'history1',
    yield:'yield','yield-contrast':'yield',etf:'etf','etf-compare':'etf',bull:'bull','bull-far':'bull'};
  function paint(t){
    let i=clips.findLastIndex(c=>c.start<=t);if(i<0)i=0;const clip=clips[i],group=grouped[clip.id]||clip.id,first=clips.find(c=>c.id===group),local=Math.max(0,t-(first?.start??clip.start));background(group,t);
    if(clip.id==='outro'){
      const p=ramp(local,0,1.35),w=mix(270,700,p),x=mix(64,190,p),y=mix(43,843.33,p);brand(x,y,w);
      ctx.save();ctx.globalAlpha=ramp(local,.7,1.6);text('KHÁM PHÁ THÊM',540,1190,39,C.paper,700,'center');text('BIỂU ĐỒ VÀ PHÂN TÍCH THỊ TRƯỜNG',540,1255,32,C.gold,700,'center');ctx.restore();return;
    }
    brand();ctx.save();ctx.globalAlpha=ramp(local,0,.22);render[clip.id](local,clip.id);ctx.restore();if(t>=clip.start&&t<clip.captionEndFrame/30)caption(clip.caption);
  }
  const clock={t:0};window.__timelines={film:gsap.timeline({paused:true}).to(clock,{t:cues.duration,duration:cues.duration,ease:'none',onUpdate:()=>paint(clock.t)},0)};
  paint(0);document.fonts.ready.then(()=>paint(clock.t));logo.addEventListener('load',()=>paint(clock.t));
})();
