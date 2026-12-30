// 神兽/精英战斗模拟：按游戏 bundle 公式实现（伤害/命中/状态/怒气/反击/爆发）
const SIM_ST={ember:['burn',10],'fire-punch':['burn',10],flamethrower:['burn',10],'fire-blast':['burn',10],'flame-wheel':['burn',10],'sacred-fire':['burn',50],'fire-fang':['burn',10],'lava-plume':['burn',30],'heat-wave':['burn',10],'flare-blitz':['burn',10],'blaze-kick':['burn',10],inferno:['burn',100],'will-o-wisp':['burn',85],'thunder-fang':['paralysis',10],discharge:['paralysis',30],nuzzle:['paralysis',100],bounce:['paralysis',30],'dragon-breath':['paralysis',30],'poison-jab':['poison',30],'poison-fang':['poison',50],'cross-poison':['poison',10],'gunk-shot':['poison',30],'sludge-wave':['poison',10],'poison-tail':['poison',10],toxic:['poison',90],'ice-fang':['freeze',10],'freeze-dry':['freeze',10],'dynamic-punch':['confusion',100],hurricane:['confusion',30],'water-pulse':['confusion',20],'thunder-shock':['paralysis',10],'thunder-punch':['paralysis',10],thunderbolt:['paralysis',10],thunder:['paralysis',30],spark:['paralysis',30],'zap-cannon':['paralysis',100],'body-slam':['paralysis',30],lick:['paralysis',30],'poison-sting':['poison',30],sludge:['poison',30],'sludge-bomb':['poison',30],smog:['poison',40],twineedle:['poison',20],'ice-beam':['freeze',10],'ice-punch':['freeze',10],blizzard:['freeze',10],'powder-snow':['freeze',10],confusion:['confusion',10],psybeam:['confusion',10],'dizzy-punch':['confusion',20],'tri-attack':['tri',20],'sleep-powder':['sleep',75],spore:['sleep',100],hypnosis:['sleep',60],'dark-void':['sleep',60],sing:['sleep',55],'lovely-kiss':['sleep',75],'stun-spore':['paralysis',75],'thunder-wave':['paralysis',100],glare:['paralysis',75],'poison-powder':['poison',75],'poison-gas':['poison',55],'confuse-ray':['confusion',100],supersonic:['confusion',55],'sweet-kiss':['confusion',75],scald:['burn',30],'steam-eruption':['burn',30],'searing-shot':['burn',30],'scorching-sands':['burn',30],'ice-burn':['burn',30],'blue-flare':['burn',20],'sandsear-storm':['burn',20],'freeze-shock':['paralysis',30],'bolt-strike':['paralysis',20],'force-palm':['paralysis',30],'wildbolt-storm':['paralysis',20],'relic-song':['sleep',10],chatter:['confusion',100],'rock-climb':['confusion',20],'signal-beam':['confusion',10],'axe-kick':['confusion',30]};
const SIM_IMM={burn:['fire'],poison:['poison','steel'],freeze:['ice'],paralysis:['electric'],sleep:[],confusion:[]};
const simPow=k=>{const c=SIM.cfg;if(c.sig?.[k]!=null)return c.sig[k];if(c.ovr?.[k]!=null)return c.ovr[k];const p=SIM.moves[k]?.power||0,h=c.mh?.[k];return h==null?p:Array.isArray(h)?h.reduce((a,b)=>a+b,0):h==='2-5'?p*c.mho.reduce((a,o,i)=>a+o*(i+2),0):p*h};
const simAcc=k=>{const P=simPow(k);return P<=0?(SIM.moves[k]?.acc||100):100-20*Math.min(1,Math.max(0,P-40)/110)};
const simEff=(type,types)=>Math.min(4,types.reduce((a,t)=>a*(SIM.tc[type]?.[t]??1),1));
const simEffRaw=(type,types)=>types.reduce((a,t)=>a*(SIM.tc[type]?.[t]??1),1);
function simTasteMul(t,k){if(!t)return 1;let x=1;const u=+t.up?.[k]||0;if(u>0){const r=Math.min(1,u/25);x+=0.2*(0.4*r+0.6*(1-(1-r)**2))}if(t.h===k)x-=0.2;return x}
function simStats(m,eliteTier){
 const b=SIM.dex[m.id].s,L=m.level;
 let rank=Math.min(5,Math.max(0,m.rank||0));
 if(eliteTier&&rank>eliteTier)rank=eliteTier+(rank-eliteTier)*0.1;
 const sh=(m.shiny?1+(m.sb!=null?m.sb:0.1):1)*(SIM.cfg.rankStat**rank);
 const f=k=>Math.floor((Math.floor(2*b[k]*L/100)+5)*sh*simTasteMul(m.taste,k));
 return{hp:Math.floor((Math.floor(2*b.hp*L/100)+L+10)*sh),atk:f('atk'),def:f('def'),spa:f('spa'),spd:f('spd'),spe:f('spe')};
}
function simMoves(m){
 const all=SIM.dex[m.id].l.filter(([l,k])=>l<=m.level&&SIM.moves[k]);
 const ban=Array.isArray(m.ban)?m.ban:[];
 let list=all.filter(([,k])=>!ban.includes(k));
 if(!list.some(([,k])=>simPow(k)>0))list=all;
 return{mv:list.filter(([,k])=>simPow(k)>0&&!SIM.cfg.black.includes(k)).map(([,k])=>k),
        smv:list.filter(([,k])=>simPow(k)<=0&&SIM_ST[k]).map(([,k])=>k)};
}
const simPrepCache=new Map();
function simUnit(m,eliteTier,hpMult){
 const ck=m.id+'|'+m.level+'|'+m.rank+'|'+m.shiny+'|'+(m.sb||0)+'|'+eliteTier+'|'+JSON.stringify(m.taste||null)+'|'+(m.ban||[]).join(',');
 let p=simPrepCache.get(ck);
 if(!p){p={st:simStats(m,eliteTier),...simMoves(m)};simPrepCache.set(ck,p)}
 const st=p.st,mv=p.mv,smv=p.smv;
 const max=Math.floor(st.hp*Math.min(2.5,1+1.5*m.level/100)*(hpMult||1));
 return{id:m.id,level:m.level,st,mv,smv,max,hp:max,rage:0,sr:0};
}
const simSmul=(u,k)=>{const x={burn:['atk',.75],poison:['spa',.75],sleep:['def',.75],freeze:['spd',.75]}[u.status];return x&&x[0]===k?x[1]:1};
function simRaw(a,d,k,e,crit,roll,P){
 const M=SIM.moves[k],phys=M.cat==='phys';
 const base=(2*a.level/5+2)*(P??simPow(k))*(phys?a.st.atk*simSmul(a,'atk'):a.st.spa*simSmul(a,'spa'))/Math.max(1,phys?d.st.def*simSmul(d,'def'):d.st.spd*simSmul(d,'spd'))/50+2;
 return Math.max(1,Math.floor(base*(SIM.dex[a.id].t.includes(M.type)?1.5:1)*e*(1.06**(a.level-d.level))*crit*roll));
}
const simCrit=()=>Math.random()<1/24?1.5:1,simRoll=()=>.85+Math.random()*.15;
function simStrikeDmg(a,d,k,e,mult){
 const h=SIM.cfg.mh?.[k],p=SIM.moves[k]?.power||0;
 if(h==null){const x=simRaw(a,d,k,e,simCrit(),simRoll());return mult!==1?Math.max(1,Math.round(x*mult)):x}
 let hits;if(Array.isArray(h))hits=h;else if(h==='2-5'){let n=2,r=Math.random();for(let i=0;i<SIM.cfg.mho.length&&(r-=SIM.cfg.mho[i])>0;i++)n=i+3;hits=Array(n).fill(p)}else hits=Array(h).fill(p);
 let sum=0;for(const P of hits){if(d.hp-sum<=0)break;const x=simRaw(a,d,k,e,simCrit(),simRoll(),P);sum+=mult!==1?Math.max(1,Math.round(x*mult)):x}
 return sum;
}
const simBestCache=new Map();
function simBestMove(a,d){
 if(!Array.isArray(d)){const ck=a.id+'|'+a.level+'|'+a.st.atk+'|'+a.st.spa+'|'+(a.status||'')+'>'+d.id+'|'+d.st.def+'|'+d.st.spd+'|'+(d.status||'');
  let v=simBestCache.get(ck);if(v!==undefined)return v;v=simBestMove0(a,d);simBestCache.set(ck,v);return v}
 return simBestMove0(a,d);
}
function simBestMove0(a,d){
 const T=SIM.dex[a.id].t,ds=Array.isArray(d)?d:[d];let best=null,bv=0;
 for(const k of a.mv){const M=SIM.moves[k],phys=M.cat==='phys',m=simAcc(k)/100*(T.includes(M.type)?1.5:1);let v=0;
  for(const x of ds)v+=((2*a.level/5+2)*simPow(k)*(phys?a.st.atk*simSmul(a,'atk'):a.st.spa*simSmul(a,'spa'))/Math.max(1,phys?x.st.def*simSmul(x,'def'):x.st.spd*simSmul(x,'spd'))/50+2)*m*simEff(M.type,SIM.dex[x.id].t);
  if(v>bv){bv=v;best=k}}
 return best||(a.mv.length?'struggle':null);
}
const simCanGet=(u,s)=>s==='confusion'?!u.confused:!u.status&&!(s==='sleep'&&u.sleepCd>0)&&!((s==='sleep'||s==='freeze')&&u.lockCd>0)&&!SIM_IMM[s].some(t=>SIM.dex[u.id].t.includes(t));
function simInflict(u,s){if(s==='confusion')u.confused=2+Math.floor(Math.random()*4);else{u.status=s;delete u.lost;delete u.bit;delete u.stCap;if(s==='sleep')u.sleep=1+Math.floor(Math.random()*3)}}
function simLandOdds(u,s,eliteTier){
 let x=eliteTier?(SIM.cfg.elite.RESIST[eliteTier]??1):1;
 if(['sleep','freeze','paralysis'].includes(s))x*=Math.max(0.2,0.85**(u.sr||0));
 return x;
}
function simLanded(u,s){
 if(!['sleep','freeze','paralysis'].includes(s))return;
 u.sr=(u.sr||0)+1;
 const fade={sleep:[2,1],freeze:[2,1],paralysis:[3,2,1]}[s];
 if(fade){u.stCap=fade[Math.min(u.sr,fade.length)-1];if(s==='sleep')u.sleep=1+Math.floor(Math.random()*u.stCap)}
}
function simAct(a,d,mult,eliteTier){
 let dmg=0;
 if(a.status==='sleep'){if(a.sleep>0){a.sleep--;simDot(a);return 0}delete a.status;delete a.sleep}
 else if(a.status==='freeze'){if(Math.random()>=0.2){simDot(a);return 0}delete a.status}
 else if(a.status==='paralysis'){a.bit=(a.bit||0)+1;if(Math.random()<0.25){simDot(a);return 0}}
 if(a.confused){if(--a.confused<=0)delete a.confused;else if(Math.random()<0.33){a.hp-=Math.max(1,Math.floor((2*a.level/5+2)*40*a.st.atk/a.st.def/50+2));simDot(a);return 0}}
 const best=simBestMove(a,d);
 // 状态招 30%
 let sm=null;for(const k of a.smv){const s=SIM_ST[k][0];if(s!=='tri'&&simCanGet(d,s)&&simEffRaw(SIM.moves[k].type,SIM.dex[d.id].t)!==0)sm={status:s,chance:Math.min(SIM.moves[k].acc||SIM_ST[k][1],75)}}
 if(sm&&(Math.random()<0.3||best==='struggle')){
  if(Math.random()*100<sm.chance*simLandOdds(d,sm.status,eliteTier)){simInflict(d,sm.status);simLanded(d,sm.status)}
  simDot(a);return 0;
 }
 if(best==='struggle'){
  if(Math.random()*100<=simAcc('struggle')||true){dmg=Math.max(1,Math.floor(((2*a.level/5+2)*50*a.st.atk*simSmul(a,'atk')/Math.max(1,d.st.def*simSmul(d,'def'))/50+2)*(1.06**(a.level-d.level))*simCrit()*simRoll()));if(mult!==1)dmg=Math.max(1,Math.round(dmg*mult))}
 }else if(best){
  if(a.sure){delete a.sure;dmg=simStrikeDmg(a,d,best,simEff(SIM.moves[best].type,SIM.dex[d.id].t),mult)}
  else if(Math.random()*100<=simAcc(best)){const e=simEff(SIM.moves[best].type,SIM.dex[d.id].t);if(e)dmg=simStrikeDmg(a,d,best,e,mult)}
  else a.sure=true;
 }
 const hp0=Math.max(0,d.hp);d.hp-=dmg;
 const dr=SIM.cfg.drain?.[best];
 if(dr&&dmg&&a.hp>0)a.hp=Math.min(a.max,a.hp+Math.max(1,Math.ceil(Math.min(dmg,hp0)*dr)));
 if(dmg&&d.hp>0){
  if(d.status==='freeze'&&SIM.moves[best]?.type==='fire'){delete d.status;d.lockCd=3}
  const ef=SIM_ST[best];
  if(ef){const s=ef[0]==='tri'?['burn','paralysis','freeze'][Math.floor(Math.random()*3)]:ef[0];
   const cap=['spore','sacred-fire','nuzzle','zap-cannon','inferno','dynamic-punch'].includes(best)?75:30;
   if(Math.random()*100<Math.min(ef[1],cap)*simLandOdds(d,s,eliteTier)&&simCanGet(d,s)){simInflict(d,s);simLanded(d,s)}}
 }
 simDot(a);return dmg;
}
function simDot(a){
 if(a.hp>0&&a.status==='paralysis'){if((a.bit||0)>=(a.stCap??3)){delete a.status;delete a.bit}return}
 if(a.hp<=0||(a.status!=='burn'&&a.status!=='poison'))return;
 a.hp-=Math.max(1,Math.floor(a.max/(a.dotDiv||8)));
 a.bit=(a.bit||0)+1;
 const n=a.boss?4:5;
 if(a.bit>=n&&a.hp>0){delete a.status;delete a.bit}
}
function simCounterMove(b,t,key){
 if(key&&SIM.moves[key]&&simEffRaw(SIM.moves[key].type,SIM.dex[t.id].t)!==0)return key;
 const T=SIM.dex[b.id].t,DT=SIM.dex[t.id].t;
 const l=[...new Set(b.mv.filter(k=>T.includes(SIM.moves[k].type)&&simEffRaw(SIM.moves[k].type,DT)!==0))].sort((x,y)=>simPow(x)-simPow(y));
 if(l.length)return l[(l.length-1)>>1];
 const best=simBestMove(b,t);
 const ok=b.mv.filter(k=>k!==best&&simEffRaw(SIM.moves[k].type,DT)!==0),off=ok.filter(k=>!T.includes(SIM.moves[k].type));
 return (off.length?off:ok).sort((x,y)=>simPow(x)-simPow(y))[0]||best;
}
function simStrike(b,t,k,mult){
 if(!k)return 0;
 if(b.sure)delete b.sure;
 else if(Math.random()*100>simAcc(k)){b.sure=true;return 0}
 if(k==='struggle'){const d=Math.max(1,Math.round(Math.max(1,Math.floor(((2*b.level/5+2)*50*b.st.atk/Math.max(1,t.st.def)/50+2)*simCrit()*simRoll()))*mult));t.hp-=d;return d}
 const e=simEff(SIM.moves[k].type,SIM.dex[t.id].t);if(!e)return 0;
 const d=simStrikeDmg(b,t,k,e,mult);t.hp-=d;return d;
}
// team: [{id,level,rank,shiny,taste,ban}], zone: SIM.zones 项, eliteTier: 0=普通神兽 1-5=精英
function simBossFight(team,zone,eliteTier,detail){
 const allies=team.map(m=>simUnit(m,eliteTier||0,1));
 const bossM={id:zone.id,level:eliteTier?100:zone.level,rank:eliteTier||0,shiny:false};
 let zhp=zone.hp,zpow=zone.power;
 if(eliteTier){const w=zone.elite?.[eliteTier]||{};const adj=(SIM.eliteAdj[zone.id]||SIM.eliteAdj[zone.chromaOf])?.[eliteTier-1]||[1,1];
  zhp=w.hp??SIM.cfg.elite.BASE.hp*adj[0]*(SIM.cfg.elite.HP[eliteTier]??1);
  zpow=w.power??SIM.cfg.elite.BASE.power*adj[1]*(SIM.cfg.elite.POWER[eliteTier]??1)}
 const hpMult=(1+0.7*5)*zhp;
 const b=simUnit(bossM,0,hpMult);b.boss=true;b.dotDiv=eliteTier?(SIM.cfg.elite.HURT[eliteTier]??60):60;
 const side=zpow;
 const spe=u=>u.st.spe*(u.status==='paralysis'?.25:1);
 let turn=0,calm=0;
 const sig=()=>allies.reduce((x,u)=>x+u.hp+(u.status?.5:0),0)+b.hp*7;
 while(true){
  const alive=allies.filter(a=>a.hp>0);if(!alive.length)return detail?{win:false,prog:1-Math.max(0,b.hp)/b.max}:false;
  if(b.sleepCd>0)b.sleepCd--;if(b.lockCd>0)b.lockCd--;
  if(++turn>200||++calm>8){
   const r=l=>l.reduce((x,u)=>x+Math.max(0,u.hp),0)/l.reduce((x,u)=>x+u.max,0);
   const w=!eliteTier&&r(alive)>r([b]);return detail?{win:w,prog:1-Math.max(0,b.hp)/b.max}:w;
  }
  const s0=sig();
  const q=[...alive,b].map(u=>({u,s:spe(u),r:Math.random()})).sort((x,y)=>y.s-x.s||x.r-y.r);
  for(const{u}of q){
   if(u.hp<=0||b.hp<=0)continue;
   const foes=allies.filter(a=>a.hp>0);if(!foes.length)return false;
   if(u===b&&(b.status==='sleep'||b.status==='freeze')){
    const lost=b.lost||0;
    if(lost<Math.min(2,b.stCap??1/0)&&(b.status==='sleep'?lost<b.sleep:Math.random()>=0.2)){b.lost=lost+1;continue}
    delete b.status;delete b.sleep;delete b.lost;delete b.stCap;b.lockCd=3;
   }
   if(u===b){simAct(b,foes[Math.floor(Math.random()*foes.length)],side,eliteTier);continue}
   const d=simAct(u,b,1,eliteTier);
   if(!d||b.hp<=0)continue;
   if(b.status==='sleep'||b.status==='freeze')continue;
   if(b.status==='paralysis'&&Math.random()<0.2)continue;
   const ts=allies.filter(a=>a.hp>0);if(!ts.length)continue;
   if((b.rage+=6/Math.max(1,Math.min(6,ts.length)))>=8-1e-9){
    b.rage=0;const k=zone.burst&&SIM.moves[zone.burst]?zone.burst:simBestMove(b,ts);
    for(const t of ts)simStrike(b,t,zone.burst&&simEffRaw(SIM.moves[k].type,SIM.dex[t.id].t)===0?simBestMove(b,t):k,side);
   }else{
    const t=ts[Math.floor(Math.random()*ts.length)];
    simStrike(b,t,simCounterMove(b,t,zone.counter),0.3*side);
   }
  }
  if(sig()!==s0)calm=0;
  if(b.hp<=0)return detail?{win:true,prog:1}:true;
 }
}
function simWinRate(team,zone,eliteTier,n){
 let w=0;for(let i=0;i<n;i++)if(simBossFight(team,zone,eliteTier))w++;
 return w/n;
}
function simScore(team,zone,eliteTier,n){
 let w=0,prog=0;
 for(let i=0;i<n;i++){const r=simBossFight(team,zone,eliteTier,true);if(r.win)w++;prog+=r.prog}
 return w/n+prog/n*0.5;
}

// 异色图鉴地区加成：每 10% 图鉴 +2%，上限 +20%（排除传说/幻兽/任务宠）
function simShinyBonus(shinyDex){
 const has=new Set();for(const id of shinyDex||[]){has.add(+id);const n=SIM.dex[id]?.num;if(n)has.add(n)}
 const quest=new Set(SIM.quest),out={};
 for(const r of SIM.regions){
  const l=Object.keys(SIM.dex).map(Number).filter(id=>id>=r.dex[0]&&id<=r.dex[1]&&!SIM.dex[id].leg&&!quest.has(id));
  out[r.key]=l.length?Math.min(10,Math.floor(l.filter(id=>has.has(id)).length*10/l.length))*0.2/10:0;
 }
 return out;
}
function simRegionOf(id){
 const d=SIM.dex[id];if(!d)return null;
 if(d.reg)return d.reg;
 const n=d.num||id;
 return SIM.regions.find(r=>n>=r.dex[0]&&n<=r.dex[1])?.key||null;
}

