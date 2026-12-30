const fs=require('fs');
const {JSDOM}=require('jsdom');
function loadGame(){
 const dom=new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>',{url:'https://pokecatch-online.app/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;
 w.matchMedia=w.matchMedia||(()=>({matches:false,addEventListener(){},removeEventListener(){}}));
 w.IntersectionObserver=class{observe(){}disconnect(){}unobserve(){}};
 w.ResizeObserver=class{observe(){}disconnect(){}unobserve(){}};
 w.Worker=class{postMessage(){}terminate(){}addEventListener(){}};
 w.fetch=async()=>{throw new Error('no fetch')};
 w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,p)=>p==='canvas'?{}:(()=>({width:0}))});
 w.Audio=class{play(){return Promise.resolve()}pause(){}};
 w.Notification={permission:'denied',requestPermission:async()=>'denied'};
 for(const k of ['MessageChannel','MessagePort','BroadcastChannel','structuredClone','TextEncoder','TextDecoder','Blob','File','FormData','Headers','Request','Response','AbortController','crypto']) if(!w[k]&&globalThis[k])w[k]=globalThis[k];
 w.document.getAnimations=()=>[];w.Element.prototype.getAnimations=()=>[];
 w.Element.prototype.animate=()=>({cancel(){},finish(){},finished:Promise.resolve()});
 w.document.fonts={ready:Promise.resolve(),add(){},check:()=>true};
 if(!w.indexedDB)w.indexedDB={open:()=>({})};
 let NS=null;const of=w.Object.freeze;
 w.Object.freeze=new Proxy(of,{apply(t,r,a){const res=Reflect.apply(t,r,a);if(res&&typeof res==='object'&&'STORY'in res&&'Game'in res)NS=res;return res}});
 w.eval(fs.readFileSync(__dirname+'/boot.js','utf8'));
 w.eval(fs.readFileSync(__dirname+'/app.js','utf8'));
 return {w,NS};
}
module.exports={loadGame};
if(require.main===module){
 const {NS}=loadGame();
 console.log(Object.keys(NS).join(' '));
 console.log('Game keys',Object.keys(NS.Game).join(' '));
 process.exit(0);
}
