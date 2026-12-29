
const MOODS=[['市场冷清',.6],['市场正常',1],['市场活跃',1.6],['市场火爆',2.5]];
let mood=1;
const want=document.getElementById('want');
for(const m of MONS.filter(m=>!m.leg)) want.innerHTML+=`<option value="${m.id}">#${m.id} ${m.name}（${['常见','少见','稀有'][m.tier]}）</option>`;
want.value=555;
const tabs=document.getElementById('tabs');
MOODS.forEach(([n],i)=>{const d=document.createElement('div');d.className='tab'+(i===mood?' on':'');d.textContent=n;d.onclick=()=>{mood=i;[...tabs.children].forEach((c,j)=>c.className='tab'+(j===i?' on':''));render()};tabs.appendChild(d)});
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
 const w=MONS.find(m=>m.id==want.value);
 const rows=MONS.filter(m=>!m.leg&&m.tier===w.tier&&m.id!==w.id).map(g=>[chance(g,w),g]).sort((a,b)=>b[0]-a[0]);
 const bands=[['必成 100%',p=>p>=.999],['50%–99%',p=>p>=.5&&p<.999],['30%–50%',p=>p>=.3&&p<.5],['10%–30%',p=>p>=.1&&p<.3],['10% 以下',p=>p<.1]];
 document.getElementById('out').innerHTML=bands.map(([title,f])=>{
  const list=rows.filter(([p])=>f(p));
  return `<div class="card"><h2>${title}（${list.length} 只）</h2><div class="grid">${list.map(([p,g])=>`<span class="chip"><img loading="lazy" src="assets/shiny/${g.id}.png">#${g.id} ${g.name} <b>${(p*100).toFixed(1)}%</b></span>`).join('')||'<span class="note">无</span>'}</div></div>`}).join('');
}
want.onchange=render;
const search=document.getElementById('search'),suggest=document.getElementById('suggest');
let sugList=[],sugIdx=-1;
function pick(m){want.value=m.id;search.value=m.name;suggest.style.display='none';render()}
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
