// Battle engine built from rules extracted by running the game bundle itself
// (learnAll, movePower/moveAcc, STATUS capOf/canGet, LegendZones.eliteKnobs,
// zone weatherDamage/night). Mechanics follow the same model Edison's guide
// validates against the game sandbox.
function makeSim(DB){
 const immunity={};for(const k in DB.immunity)immunity[k]=new Set(DB.immunity[k]);
 const moves={};for(const k in DB.moves)moves[k]={key:k,...DB.moves[k]};
 const fallback={...moves.struggle,typeless:true};
 function statsOf(m,tier,enemy){
  const base=DB.dex[m.id].base,level=m.level,rank=m.rank||0;
  const eff=tier&&rank>tier?tier+(rank-tier)*DB.over:rank;
  const shiny=m.shiny?(m.shinyBonus!=null?m.shinyBonus/100:DB.shinyFoe):0;
  const mult=(1+shiny)*DB.rank**eff,stats={};
  for(const k in base){
   const raw=Math.floor(2*base[k]*level/100)+(k==='hp'?level+10:5);
   let nature=1;
   if(m.up){const pts=Math.min(25,m.up[k]||0)/25;const boost=0.2*(0.6*(1-(1-pts)**2)+0.4*pts);nature=1+boost-(k===m.h?0.2:0);}
   else if(m.taste)nature=k===m.taste?1.2:(k===m.penalty?0.8:1);
   stats[k]=Math.floor(raw*mult*nature);
  }
  return stats;
 }
 function unit(m,tier,boost,scale,enemy){
  const d=DB.dex[m.id],stats=statsOf(m,tier,enemy);
  const max=Math.floor(stats.hp*Math.min(DB.maxHpScale,1+DB.levelScale*m.level/100)*boost*scale);
  let usable=d.learn.filter(([lv])=>lv<=m.level).map(([,k])=>moves[k]).filter(x=>x&&!x.black);
  if(m.ban&&m.ban.length){const en=usable.filter(x=>!m.ban.includes(x.key));if(en.some(x=>x.power>0))usable=en;}
  return {id:m.id,level:m.level,types:d.types,stats,max,enemy,moves:usable,boss:false,elite:0};
 }
 const factor=(t,types)=>types.reduce((f,x)=>f*(DB.chart[t]?.[x]??1),1);
 function choices(a,b,weather,night){
  const damage=[],effects=[],level=2*a.level/5+2,base=level/50,gap=DB.levelGap**(a.level-b.level);
  for(let i=0;i<=a.moves.length;i++){
   const move=i===a.moves.length?fallback:a.moves[i];
   if(move===fallback&&damage.length)break;
   const eff=move.typeless?1:factor(move.type,b.types);
   if(!eff)continue;
   if(!move.power){if(move.effect&&!immunity[move.effect]?.has(b.id))effects.push(move);continue;}
   const stab=!move.typeless&&a.types.includes(move.type);
   const climate=move.typeless?1:(weather[move.type]??1)*(night?DB.night[move.type]??1:1);
   const boost=eff*(stab?1.5:1)*climate,physical=move.cat==='phys';
   const slope=base*(physical?a.stats.atk/b.stats.def:a.stats.spa/b.stats.spd);
   damage.push({move,eff,stab,slope,physical,boost,climate,mult:boost*gap,score:(slope*move.power+2)*boost*move.acc});
  }
  const main=damage.reduce((x,y)=>y.score>x.score?y:x);
  const atk=main.physical?a.stats.atk:a.stats.spa,def=main.physical?b.stats.def:b.stats.spd;
  const hit=Math.floor((level*main.move.power*atk/def/50+2)*((main.stab?1.5:1)*main.climate)*main.eff*gap*0.925);
  const expected=Math.max(1,hit)*main.move.acc;
  return {damage,effects,main,turns:Math.max(1,b.max/Math.max(0.001,expected))};
 }
 const fresh=(mon,index)=>({mon,index,hp:mon.max,damage:0,miss:false,status:'',age:0,cap:0,sleep:0,confusion:0,lock:0,resist:0,rage:0,source:null});
 const alive=v=>v.hp>0;
 const speed=v=>v.mon.stats.spe*(v.status==='paralysis'?0.25:1);
 function available(v,effect){
  if(effect==='confusion')return !v.confusion;
  if(v.status||immunity[effect]?.has(v.mon.id))return false;
  return !v.lock||!['freeze','sleep'].includes(effect);
 }
 const fading=e=>DB.resist.ON.includes(e);
 function statusChance(v,effect){
  const r=fading(effect)?Math.max(DB.resist.FLOOR,DB.resist.STEP**v.resist):1;
  return r*(DB.eliteResist[v.mon.elite]??1);
 }
 function inflict(v,effect,source,rand){
  if(effect==='confusion'){v.confusion=2+Math.floor(rand()*4);return;}
  v.status=effect;v.age=0;
  if(effect==='poison'||effect==='burn')v.source=source;
  if(effect==='sleep')v.sleep=1+Math.floor(rand()*3);
  if(fading(effect)){
   const fade=DB.bossStatus.FADE[effect];
   v.cap=v.mon.boss?fade[Math.min(v.resist,fade.length-1)]:0;v.resist++;
   if(effect==='sleep'&&v.cap)v.sleep=1+Math.floor(rand()*v.cap);
  }
 }
 function unlock(a){a.status='';if(a.mon.boss)a.lock=DB.bossStatus.LOCK_CD+1;}
 function skippedBy(a,rand){
  if(a.status==='sleep'||a.status==='freeze'){
   const limited=a.mon.boss&&a.age>=Math.min(DB.bossStatus.LOCK_MAX,a.cap);
   if(!limited&&(a.status==='sleep'?a.age<a.sleep:rand()>=DB.thaw)){a.age++;return a.status;}
   unlock(a);
  }else if(a.status==='paralysis'){a.age++;if(rand()<DB.fullPara)return a.status;}
  if(a.confusion>0&&--a.confusion>0&&rand()<DB.confusion){
   const {level,stats}=a.mon;
   a.hp-=Math.max(1,Math.floor((2*level/5+2)*40*stats.atk/stats.def/50+2));
   return 'confusion';
  }
  return false;
 }
 function residual(a){
  const {status,mon}=a;
  if(status==='paralysis'&&a.age>=(a.cap||DB.statusFx.PARA_TURNS))a.status='';
  if(status!=='burn'&&status!=='poison')return;
  const div=mon.boss?(DB.hurt[mon.elite]??DB.bossStatus.HURT):8;
  const loss=Math.max(1,Math.floor(mon.max/div));
  a.hp-=loss;if(a.source)a.source.damage+=loss;
  if(++a.age>=(mon.boss?DB.bossStatus.DOT_TURNS:DB.statusFx.DOT_TURNS))a.status='';
 }
 const mod=(physical,a,b)=>((physical?a.status==='burn':a.status==='poison')?0.75:1)/((physical?b.status==='sleep':b.status==='freeze')?0.75:1);
 function best(opts,a,b){
  if(!a.status&&!b.status)return opts.main;
  let score=0,sel=opts.main;
  for(const x of opts.damage){const s=(x.slope*x.move.power*mod(x.physical,a,b)+2)*x.boost*x.move.acc;if(s>score){score=s;sel=x;}}
  return sel;
 }
 function finisher(opts,a,v,scale){
  let sel;
  for(const x of opts.damage){
   const m=x.move,power=m.hits==='2-5'?2*m.perHit:m.power;
   const min=Math.max(1,Math.floor((x.slope*mod(x.physical,a,v)*power+2)*x.mult*0.85));
   if(Math.round(min*scale)<v.hp)continue;
   if(!sel||m.acc>sel.move.acc||m.acc===sel.move.acc&&m.power>sel.move.power)sel=x;
  }
  return sel;
 }
 function hit(a,v,opts,scale,rand,forced){
  let attack=forced??finisher(opts,a,v,scale);
  if(!attack){
   attack=best(opts,a,v);
   const st=opts.effects.length&&opts.effects.findLast(m=>available(v,m.effect));
   if(st&&(rand()<DB.statusChance||attack.move.typeless)){
    if(rand()<st.chance*statusChance(v,st.effect))inflict(v,st.effect,a,rand);
    return 0;
   }
  }
  const {move,slope,mult,physical}=attack;
  if(!a.miss&&rand()>move.acc){a.miss=true;return 0;}
  a.miss=false;
  const hits=move.hits;let count=Array.isArray(hits)?hits.length:hits||1;
  if(hits==='2-5'){let roll=rand();count=2;while(count<5&&(roll-=DB.hitOdds[count-2])>0)count++;}
  let amount=0;const base=slope*mod(physical,a,v);
  for(let i=0;i<count;i++){
   const power=Array.isArray(hits)?hits[i]:hits?move.perHit:move.power;
   const crit=rand()<DB.crit?DB.critMult:1;
   const raw=Math.max(1,Math.floor((base*power+2)*mult*crit*(0.85+0.15*rand())));
   if(amount<v.hp)amount+=Math.max(1,Math.round(raw*scale));
  }
  a.damage+=amount;v.hp-=amount;
  if(!forced&&v.hp>0){
   if(v.status==='freeze'&&move.type==='fire')unlock(v);
   const effect=move.effect==='tri'?['burn','paralysis','freeze'][Math.floor(rand()*3)]:move.effect;
   if(effect&&rand()<move.chance*statusChance(v,effect)&&available(v,effect))inflict(v,effect,a,rand);
  }
  return amount;
 }
 function groupMove(foe,field,options){
  const scores=new Map();
  for(const a of field){
   for(const x of options[a.index].incoming.damage){
    if(x.move.typeless)continue;
    const {physical,move}=x,source=foe.mon.stats,target=a.mon.stats;
    const atk=(physical?source.atk:source.spa)*(foe.status===(physical?'burn':'poison')?0.75:1);
    const def=(physical?target.def:target.spd)*(a.status===(physical?'sleep':'freeze')?0.75:1);
    const amount=((2*foe.mon.level/5+2)*move.power*atk/Math.max(1,def)/50+2)*move.acc*(x.stab?1.5:1)*x.climate*x.eff;
    scores.set(move.key,(scores.get(move.key)??0)+amount);
   }
  }
  let value=0,choice;
  for(const m of foe.mon.moves)if(scores.get(m.key)>value){value=scores.get(m.key);choice=m.key;}
  return choice;
 }
 // team: [{id,level,rank,shiny,up,h,ban,shinyBonus}], zone row, tier 0=normal
 function bossFight(team,zone,tier,rand){
  rand=rand||Math.random;
  let hp=zone.hp,power=zone.power;
  if(tier){const k=zone.tiers[tier-1];hp=k.hp;power=k.power;}
  else{
   const total=team.reduce((s,m)=>s+(m.shiny?1:Math.max(1,m.level/100*DB.rank**(m.rank||0))),0);
   const aura=(total/team.length)**DB.aura;hp*=aura;power*=aura**2;
  }
  const weather=zone.damage??DB.weather[zone.weather]??{};
  const allies=team.map(m=>unit({...m,up:m.up||m.taste?.up||null,h:m.h||m.taste?.h||'',shinyBonus:m.shinyBonus!=null?m.shinyBonus:(m.sb!=null?m.sb*100:null)},tier,1,1,false));
  const bossMon=unit({id:tier?zone.eliteId:zone.id,level:zone.level||100,rank:tier,shiny:false},0,1,(1+DB.perAlly*5)*hp,true);
  bossMon.boss=true;bossMon.elite=tier;
  const options=allies.map(a=>{
   const out=choices(a,bossMon,weather,zone.night);
   const incoming=choices(bossMon,a,weather,zone.night);
   const pool=incoming.damage.filter(x=>!x.move.typeless);
   const stab=pool.filter((x,i)=>x.stab&&pool.findIndex(v=>v.move.key===x.move.key)===i).sort((x,y)=>x.move.power-y.move.power);
   const other=pool.filter(x=>x!==incoming.main).sort((x,y)=>Number(x.stab)-Number(y.stab)||x.move.power-y.move.power);
   const counter=pool.find(x=>x.move.key===zone.counter)||(!zone.counter&&stab.length?stab[(stab.length-1)>>1]:other[0]??incoming.main);
   return {out,incoming,counter,burst:pool.find(x=>x.move.key===zone.burst),value:Math.log2(incoming.turns/out.turns)};
  });
  const side=allies.map(fresh),foe=fresh(bossMon,0);
  const rating=v=>options[v.index].value;
  let field=side.filter(alive).sort((a,b)=>rating(b)-rating(a)).slice(0,6);
  const brought=Math.min(6,team.length);
  let turns=0,calm=0;
  const retaliate=()=>{
   if(foe.status==='freeze'||foe.status==='sleep'||foe.status==='paralysis'&&rand()<DB.bossStatus.PARA_BLOCK)return;
   foe.rage+=6/brought;
   const burst=foe.rage>=DB.rage-1e-9;if(burst)foe.rage=0;
   const victims=burst?field.filter(alive):[field.filter(alive)[Math.floor(rand()*field.filter(alive).length)]];
   const burstKey=burst&&!zone.burst?groupMove(foe,field.filter(alive),options):undefined;
   for(const victim of victims){
    if(!victim)continue;
    const p=options[victim.index];
    const attack=!burst?p.counter:burstKey?p.incoming.damage.find(x=>x.move.key===burstKey):p.burst??best(p.incoming,foe,victim);
    if(attack)hit(foe,victim,p.incoming,power*(burst?DB.burst:DB.counter),rand,attack);
   }
  };
  while(field.some(alive)&&alive(foe)){
   if(turns>=DB.rounds+1||calm>=DB.stall)return {win:false,turns,progress:1-Math.max(0,foe.hp)/bossMon.max};
   if(turns)calm++;turns++;
   const queue=[...field.filter(alive),foe].sort((a,b)=>speed(b)-speed(a)||rand()-0.5);
   for(const a of queue){
    if(!alive(foe)||!field.some(alive))break;
    if(!alive(a))continue;
    if(a!==foe&&!field.includes(a))continue;
    const skipped=skippedBy(a,rand);let dealt=0;
    if(!skipped){
     if(a===foe){
      const vs=field.filter(alive),v=vs[Math.floor(rand()*vs.length)];
      dealt=hit(a,v,options[v.index].incoming,power,rand);
     }else dealt=hit(a,foe,options[a.index].out,1,rand);
    }
    if(alive(a)&&(a===foe?side:[foe]).some(alive))residual(a);
    if(dealt||a.status==='burn'||a.status==='poison')calm=0;
    if(a!==foe&&dealt&&alive(foe)&&field.some(alive))retaliate();
    if(!field.every(alive)){
     const next=side.filter(alive).sort((x,y)=>rating(y)-rating(x)+(field.includes(x)?0.1:0)).slice(0,6);
     field=field.map(v=>next.includes(v)?v:next.find(n=>!field.includes(n))).filter(Boolean);
    }
   }
   if(foe.lock>0)foe.lock--;
  }
  return {win:alive(field[0]||foe)&&!alive(foe),turns,progress:1-Math.max(0,foe.hp)/bossMon.max};
 }
 function simulate(team,zone,tier,n){
  let wins=0,prog=0,turns=0;
  for(let i=0;i<n;i++){const r=bossFight(team,zone,tier);if(r.win){wins++;turns+=r.turns;}prog+=r.progress;}
  return {rate:wins/n,progress:prog/n,turns:wins?turns/wins:0};
 }
 return {bossFight,simulate,statsOf};
}


// Adapter for the sim tab UI. Data (SIMDB) is extracted from the game itself
// by the GitHub Action in .github/workflows/update-sim-data.yml.
const SIM={zones:SIMDB.zones,dex:SIMDB.dex,moves:SIMDB.moves,cfg:{apart:SIMDB.apart||[]}};
const _sim=makeSim(SIMDB);
function simWinRate(team,zone,tier,n){return _sim.simulate(team,zone,tier,n).rate}
function simScore(team,zone,tier,n){const r=_sim.simulate(team,zone,tier,n);return r.rate+r.progress*0.5}
function simRegionOf(id){return SIMDB.dex[id]?.reg||null}
function simShinyBonus(myDex){
 const regions={};for(const id in SIMDB.dex){const d=SIMDB.dex[id];if(d.reg&&!d.leg&&d.num===+id)(regions[d.reg]=regions[d.reg]||[]).push(+id)}
 const out={};for(const reg in regions){const total=regions[reg].length,have=regions[reg].filter(id=>myDex.has(id)).length;
  out[reg]=Math.min(0.2,Math.floor(have/total*10)*0.02)}
 return out;
}
function simMonOf(m,sbMap){return {id:m.id,level:m.level,rank:m.rank||0,shiny:!!m.shiny,sb:sbMap[simRegionOf(m.id)]||0,shinyBonus:(sbMap[simRegionOf(m.id)]||0)*100,taste:m.up?{h:m.h,up:m.up}:null,up:m.up||null,h:m.h||'',ban:m.ban||[],_src:m}}
function simFits(team,c){
 if(team.some(t=>t.id===c.id&&!!t.shiny===!!c.shiny))return false;
 const leg=id=>SIMDB.dex[id]?.leg,mega=id=>SIMDB.dex[id]?.mega;
 if(leg(c.id)&&team.some(t=>leg(t.id)))return false;
 if(mega(c.id)&&team.some(t=>mega(t.id)))return false;
 for(const [a,bs] of SIMDB.apart||[]){if(c.id===a&&team.some(t=>bs.includes(t.id)))return false;if(bs.includes(c.id)&&team.some(t=>t.id===a))return false}
 return true;
}
function simStats(m,tier){return _sim.statsOf({...m,up:m.up||m.taste?.up||null,h:m.h||m.taste?.h||'',shinyBonus:m.shinyBonus!=null?m.shinyBonus:(m.sb!=null?m.sb*100:null)},tier||0,false)}
function simUnit(m,tier){return {id:m.id,level:m.level,st:simStats(m,tier)}}
function simEff(type,types){return types.reduce((a,t)=>a*(SIMDB.chart[type]?.[t]??1),1)}
function simBestMove(u,boss){
 const d=SIMDB.dex[u.id];let best=null,bs=-1;
 for(const [lv,k] of d.learn){if(lv>u.level)continue;const mv=SIMDB.moves[k];if(!mv||!mv.power||mv.black)continue;
  const eff=simEff(mv.type,SIMDB.dex[boss.id].types);if(!eff)continue;
  const stab=d.types.includes(mv.type)?1.5:1;
  const s=mv.power*eff*stab*mv.acc;if(s>bs){bs=s;best=k}}
 return best||'struggle';
}
