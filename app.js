
const MOODS=[['市场冷清',.6],['市场平稳',1],['市场活跃',1.6],['市场火爆',2.5]];
let mood=1;
let wantId=555;
let myBox=JSON.parse(localStorage.getItem('mybox')||'null')||[],boxSel=null;
const tabs=document.getElementById('tabs');
MOODS.forEach(([n],i)=>{const d=document.createElement('div');d.className='tab'+(i===mood?' on':'');d.textContent=n;d.onclick=()=>{mood=i;[...tabs.children].forEach((c,j)=>c.className='tab'+(j===i?' on':''));render();if(boxSel)renderBox()};tabs.appendChild(d)});
function chance(g,w){
 const worth=g.ct/w.ct, n=[.45,.8,2.5].filter(x=>worth>=x).length;
 if(n===3)return 1; if(n===0)return 0;
 const speed=MOODS[mood][1], tx=[0,20,8][n], tp=[0,.009,.009][n], tf=[0,.06,.13][n], tr=.82;
 const delay=Math.max(1,8*Math.pow(1.25/worth,2.5));
 const end=175, top=[180,180,90][n], ta=.25;
 const first=Math.max(3,delay*3)/speed;
 const ticks=j=>{const ts=[];for(let t=first*j;t<=end;t+=tx/speed)ts.push(t);return ts};
 const ch=j=>1-ticks(j).reduce((q,t,k)=>q*(1-Math.min(1,Math.max(tp,tf*Math.pow(tr,k))*(t>top?ta:1))),1);
 let sum=0;const J=.2;
 for(let j=1-J;j<1+J;){
  let dt=Infinity;
  for(const t of ticks(j))for(const b of [end,top])if(b>t)dt=Math.min(dt,b-t);
  const j2=Math.min(1+J,j+dt/first);
  sum+=(j2-j)*ch((j+j2)/2);j=j2;
 }
 return sum/(2*J);
}
function render(){
 const w=MONS.find(m=>m.id===wantId);
 const rows=MONS.filter(m=>!m.leg&&m.tier===w.tier&&m.id!==w.id).map(g=>[chance(g,w),g]).sort((a,b)=>(myBox.includes(b[1].id)-myBox.includes(a[1].id))||b[0]-a[0]);
 const bands=[['必成 100%',p=>p>=.999],['50%–99%',p=>p>=.5&&p<.999],['30%–50%',p=>p>=.3&&p<.5],['10%–30%',p=>p>=.1&&p<.3],['10% 以下',p=>p<.1]];
 document.getElementById('out').innerHTML=bands.map(([title,f])=>{
  const list=rows.filter(([p])=>f(p));
  return `<div class="card"><h2>${title}（${list.length} 只）</h2><div class="grid">${list.map(([p,g])=>`<span class="chip" style="${myBox.includes(g.id)?'outline:2px solid #ffd778':''}"><img loading="lazy" src="assets/shiny/${g.id}.png">#${g.id} ${g.name} <b>${(p*100).toFixed(1)}%</b></span>`).join('')||'<span class="note">无</span>'}</div></div>`}).join('');
}
const search=document.getElementById('search'),suggest=document.getElementById('suggest');
let sugList=[],sugIdx=-1;
function pick(m){wantId=m.id;search.value=m.name;suggest.style.display='none';render()}
search.oninput=()=>{
 const q=search.value.trim();
 sugList=q?MONS.filter(m=>!m.leg&&(m.name.includes(q)||String(m.id).startsWith(q))).slice(0,30):[];
 sugIdx=sugList.length?0:-1;
 suggest.innerHTML=sugList.map((m,i)=>`<div class="item${i===sugIdx?' on':''}" data-i="${i}"><img src="assets/shiny/${m.id}.png">#${m.id} ${m.name}（${['常见','少见','稀有'][m.tier]}）</div>`).join('');
 suggest.style.display=sugList.length?'block':'none';
 [...suggest.children].forEach(el=>el.onmousedown=()=>pick(sugList[+el.dataset.i]));
};
search.onkeydown=e=>{
 if(!sugList.length)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sugIdx=(sugIdx+(e.key==='ArrowDown'?1:-1)+sugList.length)%sugList.length;[...suggest.children].forEach((c,i)=>c.className='item'+(i===sugIdx?' on':''));suggest.children[sugIdx].scrollIntoView({block:'nearest'})}
 else if(e.key==='Enter'&&sugIdx>=0)pick(sugList[sugIdx]);
 else if(e.key==='Escape')suggest.style.display='none';
};
search.onblur=()=>setTimeout(()=>suggest.style.display='none',150);
render();

let myDex=new Set(JSON.parse(localStorage.getItem('mydex')||'null')||[]);
let myMons=JSON.parse(localStorage.getItem('mymons')||'null')||[];
function renderBox(){
 document.getElementById('mygrid').innerHTML=[2,1,0].map(tier=>{
  const list=myBox.map(id=>MONS.find(x=>x.id===id)).filter(m=>m&&m.tier===tier);
  return list.length?`<div style="width:100%"><h2 style="margin:12px 0 8px">${['常见','少见','稀有'][tier]}（${list.length} 只）</h2><div class="grid">${list.map(m=>`<span class="chip" data-id="${m.id}" style="cursor:pointer;${boxSel===m.id?'outline:2px solid #ffd778':''}"><img src="assets/shiny/${m.id}.png">#${m.id} ${m.name}</span>`).join('')}</div></div>`:'';
 }).join('');
 [...document.querySelectorAll('#mygrid .chip')].forEach(el=>el.onclick=()=>{boxSel=+el.dataset.id;renderBox()});
 const out=document.getElementById('boxout');
 if(!boxSel){out.innerHTML='';return}
 const g=MONS.find(m=>m.id===boxSel);
 const rows=MONS.filter(m=>!m.leg&&m.tier===g.tier&&m.id!==g.id&&!myBox.includes(m.id)).map(w=>[chance(g,w),w]).sort((a,b)=>(myDex.has(a[1].id)-myDex.has(b[1].id))||b[0]-a[0]);
 const bands=[['必成 100%',p=>p>=.999],['50%–99%',p=>p>=.5&&p<.999],['30%–50%',p=>p>=.3&&p<.5],['10%–30%',p=>p>=.1&&p<.3],['10% 以下',p=>p<.1]];
 out.innerHTML=`<h2 style="margin-top:18px">用异色${g.name}能换到（已排除你现在拥有的，金框是图鉴里还没有的）</h2>`+bands.map(([title,f])=>{
  const list=rows.filter(([p])=>f(p));
  return `<div class="card"><h2>${title}（${list.length} 只）</h2><div class="grid">${list.map(([p,w])=>`<span class="chip" style="${myDex.has(w.id)?'':'outline:2px solid #ffd778'}"><img loading="lazy" src="assets/shiny/${w.id}.png">#${w.id} ${w.name} <b>${(p*100).toFixed(1)}%</b></span>`).join('')||'<span class="note">无</span>'}</div></div>`}).join('');
}
document.querySelectorAll('.tooltab').forEach(t=>t.onclick=()=>{
 document.querySelectorAll('.tooltab').forEach(x=>x.classList.toggle('on',x===t));
 document.getElementById('tool-trade').style.display=t.dataset.tool==='trade'?'':'none';
 document.getElementById('tool-box').style.display=t.dataset.tool==='box'?'':'none';
 document.getElementById('tool-under').style.display=t.dataset.tool==='under'?'':'none';
 document.getElementById('tool-shinytab').style.display=t.dataset.tool==='shinytab'?'':'none';
 document.getElementById('tool-sim').style.display=t.dataset.tool==='sim'?'':'none';
 document.getElementById('tabs').style.display=(t.dataset.tool==='under'||t.dataset.tool==='shinytab'||t.dataset.tool==='sim')?'none':'flex';
 if(t.dataset.tool==='under')renderUnder();
 if(t.dataset.tool==='box')renderBox();
 if(t.dataset.tool==='shinytab')renderShinyTrade();
 if(t.dataset.tool==='sim')renderSim();
});
const importbox=document.getElementById('importbox'),boxfile=document.getElementById('boxfile');
function noteBox(){document.getElementById('boxnote').textContent=myBox.length?`已导入 ${myBox.length} 只异色，点一只看它能换到哪些其他异色（同稀有度，按当前市场行情，已排除你现在拥有的，金框是图鉴里还没有的）。名单保存在本浏览器，下次打开还在。`:'还没有导入 BOX，先导入导出文件。'}
function importBoxFile(f){
 if(!f)return;
 f.text().then(txt=>{try{
  const d=JSON.parse(txt);
  const megaBase={74451:248,72481:445};
  const ids=[...new Set(d.mons.filter(m=>m.shiny).map(m=>megaBase[m.id]||m.id))].filter(id=>MONS.some(m=>m.id===id));
  if(!ids.length){alert('文件里没找到异色，确认是 BOX 导出文件');return}
  myBox=ids.sort((a,b)=>a-b);boxSel=null;localStorage.setItem('mybox',JSON.stringify(myBox));myMons=d.mons;localStorage.setItem('mymons',JSON.stringify(myMons));localStorage.setItem('myboxfull',txt);if(Array.isArray(d.shinyDex)){myDex=new Set(d.shinyDex);localStorage.setItem('mydex',JSON.stringify(d.shinyDex))}noteBox();renderBox();render();renderUnder();renderShinyTrade();
 }catch(err){alert('文件解析失败，确认是 BOX 导出的 JSON')}});
}
importbox.onclick=()=>boxfile.click();
boxfile.onchange=e=>importBoxFile(e.target.files[0]);
importbox.ondragover=e=>{e.preventDefault();importbox.classList.add('over')};
importbox.ondragleave=()=>importbox.classList.remove('over');
importbox.ondrop=e=>{e.preventDefault();importbox.classList.remove('over');importBoxFile(e.dataTransfer.files[0])};
noteBox();

const UNDER=[
['繁茂',387,[[250,'凤王'],[485,'席多蓝恩'],[212,'超级巨钳螳螂']]],
['水淹',370,[[483,'帝牙卢卡'],[64601,'暗黑酋雷姆'],[3,'超级妙蛙花']]],
['冰封',363,[[382,'盖欧卡'],[644,'捷克罗姆'],[248,'超级班基拉斯']]],
['水晶',363,[[643,'莱希拉姆'],[494,'比克提尼'],[214,'超级赫拉克罗斯']]],
['坑道',359,[[646,'酋雷姆'],[486,'雷吉奇卡斯'],[376,'超级巨金怪']]],
['火山',354,[[38201,'原始盖欧卡'],[647,'凯路迪欧'],[471,'冰伊布']]],
['工业',352,[[383,'固拉多'],[385,'基拉祈'],[445,'超级烈咬陆鲨']]],
['骸骨',351,[[484,'帕路奇亚'],[64602,'焰白酋雷姆'],[208,'超级大钢蛇']]],
['陨石',349,[[716,'哲尔尼亚斯'],[48701,'起源骑拉帝纳'],[130,'超级暴鲤龙']]],
['巢穴',347,[[244,'炎帝'],[150,'超梦'],[475,'超级艾路雷朵']]],
['远古',333,[[717,'伊裴尔塔尔'],[144,'急冻鸟'],[376,'巨金怪']],'原始固拉多替伊裴尔塔尔 → 341 层'],
['幽暗',317,[[64501,'灵兽土地云'],[649,'冰冻盖诺赛克特'],[229,'超级黑鲁加']]],
];
function renderUnder(){
 const base=id=>id>10000?Math.floor(id/100):id;
 document.getElementById('underout').innerHTML=UNDER.map(([name,floor,team,note])=>`<div class="urow"><span class="uname">${name}</span><span class="ufloor">${floor} 层</span><span class="uteam">${team.map(([id,nm])=>{
  const img=MONS.some(m=>m.id===id)?id:base(id);
  const mega=nm.startsWith('超级');
  let cands=myMons.filter(m=>m.id===id||(mega&&m.id===70000+id*10+1)).sort((a,b)=>(b.shiny-a.shiny)||(b.rank-a.rank));
  if(id===376&&mega)cands=cands.sort((a,b)=>((b.id>70000)-(a.id>70000))||(b.shiny-a.shiny)||(b.rank-a.rank));
  if(id===376&&!mega){const megaPick=myMons.filter(m=>m.id===376||m.id===73761).sort((a,b)=>((b.id>70000)-(a.id>70000))||(b.shiny-a.shiny)||(b.rank-a.rank))[0];cands=cands.filter(m=>m!==megaPick)}
  const best=cands[0];
  const st=!myMons.length?'':best?` <small style="color:${best.shiny?'#ffd778':'#9aa'}">${best.shiny?'✦异色':'普通'} R${best.rank}${mega&&best.id<=10000?' 未Mega':''}</small>`:' <small style="color:#e66">未有</small>';
  return `<span class="chip" style="${myMons.length&&!best?'opacity:.55':best?`outline:2px solid ${best.shiny?'#ffd778':'#8a8fa3'}`:''}"><span class="imgwrap"><img loading="lazy" src="assets/shiny/${img}.png"><span class="shinybadge">✦</span></span>${nm}${st}</span>`}).join('')}</span><span class="unote">${note||''}</span></div>`).join('');
}
// 交换异色（按 Edison 攻略站 shiny-trade 逻辑复刻）
const ST_REGIONS=[['kanto','关都'],['johto','城都'],['hoenn','丰缘'],['sinnoh','神奥'],['unova','合众'],['kalos','卡洛斯']];
const ST_TIERS=[['common','普通'],['uncommon','罕见'],['rare','稀有']];
let stRegion='kanto',stTier='common',stSource=localStorage.getItem('pc-shiny-trade-source')||'box';
let stManual=new Set(JSON.parse(localStorage.getItem('pc-shiny-trade-dex')||'[]'));
const stById=new Map(TRADE.map(e=>[e.id,e]));
const stBase=id=>id>10000?Math.floor(id/100):id;
function stPaths(e,steps,extra,level){
 const link=steps.length===1&&e.evo.some(o=>o.item==='link-cable');
 const out=[];
 if(!link)out.push({steps,extra,level});
 for(const o of e.evo){
  const c=stBase(o.id);if(o.id!==c)continue;const t=stById.get(c);if(!t||!ST_TIERS.some(([k])=>k===t.rarity)||t.trade)continue;
  let cond,ex,lv;
  if(link){cond='换入即进化';ex=0;lv=0}
  else{const m=/^Lv\.(\d+)/.exec(o.cond);cond=o.cond.replace(/^道具：/,'');ex=(m?0:1)+(cond.includes(' · ')?1:0);lv=m?+m[1]:0}
  out.push(...stPaths(t,[...steps,{id:c,via:cond}],extra+ex,level+lv));
 }
 return out;
}
function renderShinyTrade(){
 const reg=document.getElementById('st-controls');if(!reg)return;
 const btn=(on,label,fn)=>`<span class="tab${on?' on':''}" onclick="${fn}">${label}</span>`;
 reg.innerHTML=`<div class="tabs">${ST_TIERS.map(([k,n])=>btn(stTier===k,n,`stTier='${k}';renderShinyTrade()`)).join('')}</div>
 <div class="note" style="margin:8px 0">目标地区</div><div class="tabs">${ST_REGIONS.map(([k,n])=>btn(stRegion===k,n,`stRegion='${k}';renderShinyTrade()`)).join('')}</div>
 <div class="note" style="margin:8px 0">异色图鉴来源</div><div class="tabs">${btn(stSource==='manual','手动勾选',`stSource='manual';localStorage.setItem('pc-shiny-trade-source','manual');renderShinyTrade()`)}${btn(stSource==='box','我的 Box',`stSource='box';localStorage.setItem('pc-shiny-trade-source','box');renderShinyTrade()`)}</div>
 ${stSource==='manual'?`<div class="note" style="margin:8px 0">勾选已登记的异色（${stManual.size} 种）</div><div class="grid" style="max-height:220px;overflow:auto">${TRADE.filter(e=>e.region===stRegion&&ST_TIERS.some(([k])=>k===e.rarity)&&!e.trade).map(e=>`<span class="chip" style="cursor:pointer;${stManual.has(e.id)?'outline:2px solid #ffd778':'opacity:.6'}" onclick="stManual.has(${e.id})?stManual.delete(${e.id}):stManual.add(${e.id});localStorage.setItem('pc-shiny-trade-dex',JSON.stringify([...stManual]));renderShinyTrade()"><img loading="lazy" src="assets/shiny/${MONS.some(m=>m.id===e.id)?e.id:stBase(e.id)}.png">#${e.id} ${e.name}</span>`).join('')}</div>`:''}`;
 const dex=stSource==='box'?myDex:stManual;
 if(stSource==='box'&&!myDex.size){document.getElementById('st-out').innerHTML='<div class="note" style="margin:12px 0">尚未导入 Box。导入后即可按异色图鉴推荐。</div>';return}
 const rows=[];
 for(const e of TRADE){
  if(e.rarity!==stTier||e.trade||e.id===132)continue;
  let best=null;
  for(const p of stPaths(e,[{id:e.id}],0,0)){
   const added=p.steps.map(s=>stBase(s.id)).filter(id=>stById.get(id)?.region===stRegion&&!dex.has(id));
   if(!added.length)continue;
   const cand={...p,added,gain:added.length};
   if(!best||cand.gain>best.gain||(cand.gain===best.gain&&(cand.extra<best.extra||(cand.extra===best.extra&&(cand.steps.length<best.steps.length||(cand.steps.length===best.steps.length&&cand.level<best.level))))))best=cand;
  }
  if(best)rows.push({e,...best});
 }
 rows.sort((a,b)=>b.gain-a.gain||a.extra-b.extra||a.steps.length-b.steps.length||a.level-b.level||a.e.id-b.e.id);
 document.getElementById('st-out').innerHTML=`<div class="card"><h2>换入方案（${rows.length} 只）</h2><div class="grid">${rows.map(r=>`<span class="chip" style="${r.gain>=2?'outline:2px solid #ffd778':''}"><img loading="lazy" src="assets/shiny/${MONS.some(m=>m.id===r.e.id)?r.e.id:stBase(r.e.id)}.png">#${r.e.id} ${r.e.name} <b>+${r.gain}</b>${r.steps.slice(1).map(s=>` → ${stById.get(s.id).name}（${s.via}）`).join('')}</span>`).join('')||'<span class="note">无</span>'}</div></div>
 <div class="note" style="margin:10px 0">用同档异色交换，无需先登记普通色。自动进化成功时，前后两种都登记，只留下进化后的个体。挂单预留当日同档 1 次额度，普通档起始 2 次，城都、神奥、卡洛斯冠军徽章各加 1 次，额度按巴黎午夜重置。无人接单时 180 分钟到期退还宝可梦和手续费，主动撤回不退手续费。异色百变怪不能交换。</div>`;
}
// 神兽/精英模拟 tab
let simBoss=250,simElite=0,simTeam=[],simTry=null,simBaseTeam=null;
function simName(id){return MONS.find(m=>m.id===id)?.name||('#'+id)}
function renderSim(){
 const c=document.getElementById('sim-controls');if(!c)return;
 const btn=(on,label,fn)=>`<span class="tab${on?' on':''}" onclick="${fn}">${label}</span>`;
 const zones=[...new Map(SIM.zones.map(z=>[z.id,z])).values()];
 c.innerHTML=`<div class="note" style="margin:8px 0">选择神兽</div><div class="grid" style="max-height:180px;overflow:auto;padding:4px">${zones.map(z=>`<span class="chip" style="cursor:pointer;${simBoss===z.id?'outline:2px solid #ffd778':'opacity:.75'}" onclick="simBoss=${z.id};renderSim()"><img loading="lazy" src="assets/shiny/${MONS.some(m=>m.id===z.id)?z.id:Math.floor(z.id/100)}.png">${simName(z.id)}</span>`).join('')}</div>
 <div class="note" style="margin:8px 0">难度</div><div class="tabs">${btn(simElite===0,'普通',`simElite=0;renderSim()`)}${[1,2,3,4,5].map(i=>btn(simElite===i,'精英 '+['I','II','III','IV','V'][i-1],`simElite=${i};renderSim()`)).join('')}</div>
 <div style="margin:14px 0"><span class="tab on" onclick="autoSim()">从 BOX 自动组最强队</span> <span class="tab" onclick="worthSim()">哪只值得练</span></div>
 <div class="note" style="margin:8px 0">试试：选一只，改练度后强制入队自动组队模拟</div>
 ${myMons.length?`<div class="grid" style="max-height:200px;overflow:auto;padding:4px">${[...myMons].sort((a,b)=>b.level-a.level).map(m=>`<span class="chip" style="cursor:pointer;${simTry&&simTry.id===m.id&&simTry.shiny===!!m.shiny?'outline:2px solid #ffd778':''}" onclick="simTry={id:${m.id},level:${m.level},rank:${m.rank||0},shiny:${!!m.shiny}};renderSim()"><img loading="lazy" src="assets/shiny/${MONS.some(x=>x.id===m.id)?m.id:Math.floor(m.id/100)}.png">${simName(m.id)} Lv.${m.level} R${m.rank||0}${m.shiny?' ✦':''}</span>`).join('')}</div>`:'<div class="note">先在上面导入 BOX</div>'}
 ${simTry?`<div style="margin:10px 0" class="note">${simName(simTry.id)} 练到：
  <span class="tab${simTry.level===100?' on':''}" onclick="simTry.level=100;renderSim()">Lv.100</span>
  ${[0,1,2,3,4,5].map(r=>`<span class="tab${simTry.rank===r?' on':''}" onclick="simTry.rank=${r};renderSim()">R${r}</span>`).join('')}
  <span class="tab${simTry.shiny?' on':''}" onclick="simTry.shiny=!simTry.shiny;renderSim()">异色</span>
  <span class="tab${simTry.taste?' on':''}" onclick="simTry.taste=!simTry.taste;renderSim()">口味拉满</span>
  <span class="tab on" onclick="trySim()">试试</span></div>`:''}`;
}
function runSim(){
 const out=document.getElementById('sim-out');
 if(!simTeam.length){out.innerHTML='<div class="note">先选队伍</div>';return}
 const zone=SIM.zones.find(z=>z.id===simBoss);
 const sbMap=simShinyBonus(myDex);const team=simTeam.map(m=>({id:m.id,level:m.level,rank:m.rank||0,shiny:!!m.shiny,sb:sbMap[simRegionOf(m.id)]||0,taste:m.up?{h:m.h,up:m.up}:null,ban:m.ban||[]}));
 out.innerHTML='<div class="note">模拟中…</div>';
 setTimeout(()=>{const p=simWinRate(team,zone,simElite,400);
  out.innerHTML=`<div class="card"><h2>${simName(simBoss)}${simElite?' 精英 '+['I','II','III','IV','V'][simElite-1]:''} 胜率 ${(p*100).toFixed(1)}%（400 场）</h2></div>`},10);
}

function simMonOf(m,sbMap){return{id:m.id,level:m.level,rank:m.rank||0,shiny:!!m.shiny,sb:sbMap[simRegionOf(m.id)]||0,taste:m.up?{h:m.h,up:m.up}:null,ban:m.ban||[],_src:m}}
function autoSim(forced){
 const out=document.getElementById('sim-out');
 if(!myMons.length){out.innerHTML='<div class="note">先导入 BOX</div>';return}
 out.innerHTML='<div class="note">自动组队中…</div>';
 setTimeout(()=>{
  const zone=SIM.zones.find(z=>z.id===simBoss),sbMap=simShinyBonus(myDex);
  const bossTypes=SIM.dex[simBoss].t;
  // 候选池：按等级/阶级/异色/克制粗排取前 48
  const pool=myMons.map(m=>simMonOf(m,sbMap)).filter(m=>SIM.dex[m.id]);
  const score=m=>{const st=simStats(m,simElite);const u=simUnit(m,simElite,1);const k=simBestMove(u,{id:simBoss,st:simStats({id:simBoss,level:zone.level,rank:0},0),level:zone.level});
   const eff=k&&k!=='struggle'?simEff(SIM.moves[k].type,bossTypes):1;
   return (st.atk+st.spa)*eff*(0.5+m.level/100)};
  const cand=pool.sort((a,b)=>score(b)-score(a)).slice(0,36);
  // 贪心逐个加入，每步试每个候选模拟 60 场
  let team=forced?[forced]:[];
  const key=m=>m.id+'|'+m.shiny;
  while(team.length<6){
   let best=null,bp=-1;
   for(const c of cand){
    if(team.some(t=>key(t)===key(c)))continue;
    if(team.filter(t=>t.id===c.id).length>=1&&!c.shiny&&team.some(t=>t.id===c.id&&!t.shiny))continue;
    const p=simWinRate([...team,c],zone,simElite,30);
    if(p>bp){bp=p;best=c}
   }
   if(!best)break;
   team.push(best);
   if(bp>=0.995&&team.length>=3)break;
  }
  // 局部替换优化一轮
  let cur=simWinRate(team,zone,simElite,100);
  for(let i=0;i<team.length;i++){
   for(const c of cand){
    if(team.some(t=>key(t)===key(c)))continue;
    const trial=team.map((t,j)=>j===i?c:t);
    const p=simWinRate(trial,zone,simElite,60);
    if(p>cur+0.02){team=trial;cur=p}
   }
  }
  const final=simWinRate(team,zone,simElite,400);
  simTeam=team.map(m=>m._src).filter(Boolean);simBaseTeam=team;renderSim();
  document.getElementById('sim-out').innerHTML=`<div class="card"><h2>${simName(simBoss)}${simElite?' 精英 '+['I','II','III','IV','V'][simElite-1]:''} 自动最强队胜率 ${(final*100).toFixed(1)}%（400 场）</h2><div class="grid">${team.map(m=>`<span class="chip"><img src="assets/shiny/${MONS.some(x=>x.id===m.id)?m.id:Math.floor(m.id/100)}.png">${simName(m.id)} Lv.${m.level} R${m.rank}${m.shiny?' ✦':''}</span>`).join('')}</div></div>`;
 },10);
}

function trainedMon(m,sbMap){
 const st=SIM.dex[m.id].s,main=st.atk>=st.spa?'atk':'spa';
 return{id:m.id,level:100,rank:5,shiny:!!m.shiny,sb:sbMap[simRegionOf(m.id)]||0,taste:{h:main==='atk'?'spa':'atk',up:{[main]:25}},ban:m.ban||[],_src:m};
}
function worthSim(){
 const out=document.getElementById('sim-out');
 if(!myMons.length){out.innerHTML='<div class="note">先导入 BOX</div>';return}
 out.innerHTML='<div class="note">计算值得练中（先自动组队，再逐只试练满替换）…</div>';
 setTimeout(()=>{
  const zone=SIM.zones.find(z=>z.id===simBoss),sbMap=simShinyBonus(myDex);
  if(!simBaseTeam){autoSim();return}
  const base=simBaseTeam,baseP=simWinRate(base,zone,simElite,200);
  const seen=new Set(),rows=[];
  const pool=myMons.filter(m=>SIM.dex[m.id]&&!base.some(t=>t.id===m.id&&t.shiny===!!m.shiny));
  for(const m of pool){
   const k=m.id+'|'+!!m.shiny;if(seen.has(k))continue;seen.add(k);
   const cand=trainedMon(m,sbMap);let bp=0;
   for(let i=0;i<base.length;i++){const p=simWinRate(base.map((t,j)=>j===i?cand:t),zone,simElite,50);if(p>bp)bp=p}
   rows.push([bp,m]);
  }
  rows.sort((a,b)=>b[0]-a[0]);
  out.innerHTML=`<div class="card"><h2>哪只值得练（练到 Lv.100 R5 口味拉满后替换入队）</h2><div class="note">当前最强队胜率 ${(baseP*100).toFixed(1)}%</div><div class="grid" style="margin-top:8px">${rows.slice(0,15).map(([p,m])=>`<span class="chip"><img src="assets/shiny/${MONS.some(x=>x.id===m.id)?m.id:Math.floor(m.id/100)}.png">${simName(m.id)} 现 Lv.${m.level} R${m.rank||0}${m.shiny?' ✦':''} <b>${(p*100).toFixed(0)}%</b></span>`).join('')}</div></div>`;
 },10);
}
function trySim(){
 if(!simTry)return;
 const sbMap=simShinyBonus(myDex);
 const st=SIM.dex[simTry.id].s,main=st.atk>=st.spa?'atk':'spa';
 autoSim({id:simTry.id,level:simTry.level,rank:simTry.rank,shiny:simTry.shiny,sb:sbMap[simRegionOf(simTry.id)]||0,taste:simTry.taste?{h:main==='atk'?'spa':'atk',up:{[main]:25}}:null,ban:[]});
}
