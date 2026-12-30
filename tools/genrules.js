const fs=require('fs');
const {loadGame}=require('./extract');
const {NS:g}=loadGame();
const c=g.CONFIG;
g.Game.load&&g.Game.load();
const dex={};
for(const p of Object.values(g.Game.DEX)){
 dex[p.id]={base:p.stats,types:p.types,learn:(p.learnAll||[]).map(([l,k])=>[l,k]),leg:!!(p.legendary||p.mythical),reg:p.reg||null,num:p.num??p.id,mega:!!p.mega};
}
const moves={};
for(const [key,m] of Object.entries(g.MOVES)){
 const power=g.Game.movePower(key),effect=g.STATUS.MOVES[key],hits=c.MULTI_HIT[key];
 moves[key]={type:m.type,cat:m.cat,power,acc:g.Game.moveAcc(key)/100,hits:hits||undefined,perHit:hits?m.power:undefined,black:c.MOVE_BLACKLIST.includes(key)||undefined,effect:effect?effect[0]:undefined,chance:effect?Math.min(!power&&m.acc?m.acc:effect[1],g.STATUS.capOf(key))/100:undefined};
}
const immunity={};
for(const s of ['burn','freeze','paralysis','sleep','poison','confusion'])
 immunity[s]=Object.values(g.Game.DEX).filter(p=>!g.STATUS.canGet({id:p.id},s)).map(p=>p.id);
const zones=[];
for(const z of g.LegendZones.ZONES){
 if(z.mega||z.mch||z.wb)continue;
 const node=g.LegendZones.get(z.id);
 const eliteId=g.LegendZones.eliteFoe(z);
 zones.push({id:z.id,level:z.level||100,hp:z.hp??c.LEGEND_ZONE.HP,power:z.power??c.LEGEND_ZONE.POWER,weather:z.weather||'clear',region:z.region,eliteId,counter:z.counter||null,burst:z.burst||null,damage:node.weatherDamage||null,night:!!(node.night||node.when==='night'||node.moon),tiers:node.chromaOf?null:c.ELITE.TIERS.map(n=>g.LegendZones.eliteKnobs(z.id,eliteId,n,0))});
}
const out={version:c.VERSION,dex,moves,immunity,zones,chart:g.TYPE_CHART,
 weather:Object.fromEntries(Object.entries(c.WEATHER.TYPES).map(([k,x])=>[k,x.damage||{}])),
 night:c.NIGHT_DAMAGE,levelGap:c.LEVEL_GAP,crit:c.CRIT_CHANCE,critMult:c.CRIT_MULT,
 levelScale:c.HP_LEVEL_SCALE,maxHpScale:c.HP_LEVEL_MAX,hpBoost:c.HP_BOOST,perAlly:c.ENEMY_HP_PER_ALLY,
 statusFx:c.STATUS_FX,bossStatus:c.BOSS_STATUS,resist:c.STATUS_RESIST,eliteResist:c.ELITE.RESIST,
 hurt:c.ELITE.HURT,over:c.ELITE.OVER,rage:c.LEGEND_ZONE.RAGE,burst:c.LEGEND_ZONE.BURST,counter:c.LEGEND_ZONE.COUNTER,
 aura:c.LEGEND_ZONE.AURA,rank:c.UNDERGROUND.RANK_STAT,rounds:c.MAX_ROUNDS,stall:c.STALL_ROUNDS,
 statusChance:c.STATUS_MOVE_CHANCE,thaw:c.THAW_CHANCE,fullPara:c.FULL_PARA_CHANCE,confusion:c.CONFUSION_SELF_HIT,
 shinyFoe:c.SHINY_STAT_BONUS,apart:c.TEAM_APART||[]};
out.hitOdds=c.MULTI_HIT_ODDS;
fs.writeFileSync(__dirname+'/../sim-data.js','const SIMDB='+JSON.stringify(out)+';\n');
console.log('zones',zones.length,'dex',Object.keys(dex).length,'moves',Object.keys(moves).length,'version',c.VERSION);
console.log('hooh',JSON.stringify(zones.find(z=>z.id===250)));
process.exit(0);
