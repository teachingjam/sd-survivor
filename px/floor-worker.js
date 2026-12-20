/* SD 서바이버 · 무한 모드의 다음 무대 바닥을 뒤에서 미리 만든다(게임이 멈칫하지 않게).
   바닥은 점 130만 개라서 게임 화면과 같은 줄에서 만들면 한순간 멈춘다. 여기서는 화면이 없으므로 캔버스는 흉내만 낸다. */
self.window=self;
self.document={createElement:()=>{ const c={width:1,height:1,getContext:()=>new Proxy({},{get:(_,k)=>k==="createImageData"||k==="getImageData"?(a,b,w,h)=>({data:new Uint8ClampedArray((w||a)*(h||b)*4)}):()=>({addColorStop(){}}),set:()=>true})}; return c; }};
importScripts("engine.js","world.js");
self.PX.FB.prototype.canvas=function(){ return this.d.buffer; };
self.onmessage=e=>{ const f=self.PX.buildFloor(e.data); self.postMessage({i:e.data,buf:f.canvas,size:f.size,artR:f.artR,pad:f.pad,void:f.void},[f.canvas]); };
