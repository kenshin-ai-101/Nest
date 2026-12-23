(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))s(r);new MutationObserver(r=>{for(const o of r)if(o.type==="childList")for(const a of o.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&s(a)}).observe(document,{childList:!0,subtree:!0});function t(r){const o={};return r.integrity&&(o.integrity=r.integrity),r.referrerPolicy&&(o.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?o.credentials="include":r.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function s(r){if(r.ep)return;r.ep=!0;const o=t(r);fetch(r.href,o)}})();const In=`// 所有着色器共用的小函数
const PI = 3.14159265;
const TAU = 6.2831853;

struct Screen { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn fullscreen(@builtin(vertex_index) i: u32) -> Screen {
  let c = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  var o: Screen;
  o.pos = vec4f(c * 2.0 - 1.0, 1.0, 1.0);
  o.uv = vec2f(c.x, 1.0 - c.y);
  return o;
}

fn sat(x: f32) -> f32 { return clamp(x, 0.0, 1.0); }
fn luma(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }

fn hashU(a: u32) -> u32 {
  var x = a * 0x9e3779b1u;
  x = (x ^ (x >> 15u)) * 0x85ebca77u;
  x = (x ^ (x >> 13u)) * 0xc2b2ae3du;
  return x ^ (x >> 16u);
}
fn rand1(a: u32) -> f32 { return f32(hashU(a) >> 8u) / 16777216.0; }
fn rand4(a: u32) -> vec4f { return vec4f(rand1(a * 4u), rand1(a * 4u + 1u), rand1(a * 4u + 2u), rand1(a * 4u + 3u)); }
fn hash3(p: vec3i) -> f32 { return rand1((u32(p.x) * 73856093u) ^ (u32(p.y) * 19349663u) ^ (u32(p.z) * 83492791u)); }

/// 值噪声 0..1
fn vnoise(p: vec3f) -> f32 {
  let i = vec3i(floor(p));
  let f = fract(p);
  let w = f * f * (3.0 - 2.0 * f);
  let a = mix(mix(hash3(i), hash3(i + vec3i(1, 0, 0)), w.x), mix(hash3(i + vec3i(0, 1, 0)), hash3(i + vec3i(1, 1, 0)), w.x), w.y);
  let b = mix(mix(hash3(i + vec3i(0, 0, 1)), hash3(i + vec3i(1, 0, 1)), w.x), mix(hash3(i + vec3i(0, 1, 1)), hash3(i + vec3i(1, 1, 1)), w.x), w.y);
  return mix(a, b, w.z);
}
fn fbm(p0: vec3f, oct: i32) -> f32 {
  var p = p0; var a = 0.5; var s = 0.0; var n = 0.0;
  for (var i = 0; i < oct; i++) { s += a * vnoise(p); n += a; a *= 0.5; p = p * 2.03 + vec3f(17.1, 3.7, 9.2); }
  return s / n;
}
/// 屏幕抖动（交错梯度噪声），frame 让它逐帧换位
fn dither(p: vec2f, frame: f32) -> f32 {
  let q = p + 5.588238 * frame;
  return fract(52.9829189 * fract(dot(q, vec2f(0.06711056, 0.00583715))));
}

fn unpackDir(p: u32) -> vec3f {
  let e = vec2f(f32(p & 0xffffu), f32(p >> 16u)) / 65535.0 * 2.0 - 1.0;
  var v = vec3f(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) {
    let s = select(vec2f(-1.0), vec2f(1.0), v.xy >= vec2f(0.0));
    v = vec3f((1.0 - abs(v.yx)) * s, v.z);
  }
  return normalize(v);
}
fn packUnit(v0: vec3f) -> u32 {
  let v = v0 / (abs(v0.x) + abs(v0.y) + abs(v0.z));
  var e = v.xy;
  if (v.z < 0.0) { e = (1.0 - abs(v.yx)) * select(vec2f(-1.0), vec2f(1.0), v.xy >= vec2f(0.0)); }
  let q = vec2u(round(clamp(e * 0.5 + 0.5, vec2f(0.0), vec2f(1.0)) * 65535.0));
  return q.x | (q.y << 16u);
}

/// 前向散射相函数（Henyey–Greenstein，已除以 4π）
fn phaseHG(c: f32, g: f32) -> f32 {
  let d = 1.0 + g * g - 2.0 * g * c;
  return (1.0 - g * g) / (4.0 * PI * d * sqrt(d));
}
fn spin(v: vec3f, k: vec3f, a: f32) -> vec3f {
  let c = cos(a); let s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}

/// 单位向量折进一个浮点数能精确存下的 24 位整数里
fn foldNormal(v0: vec3f) -> f32 {
  let p = packUnit(v0);
  return f32((p & 0xffffu) >> 4u) + f32(p >> 20u) * 4096.0;
}
fn openNormal(f: f32) -> vec3f { let i = u32(f); return unpackDir(((i & 0xfffu) * 16u + 8u) | (((i >> 12u) * 16u + 8u) << 16u)); }
`,xe="rgba16float",$e="depth32float",st=4;class Bn{constructor(e){this.canvas=e}canvas;device;ctx;format;linear;linearRepeat;aniso;compare;errors=[];modules=new Map;async init(){if(!navigator.gpu)throw new Error("这个浏览器还不支持 WebGPU，请用新版 Chrome、Edge 或 Safari 26 以上打开。");const e=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!e)throw new Error("没有找到可用的显卡（WebGPU adapter）。");const t=e.limits;this.device=await e.requestDevice({requiredLimits:{maxStorageBufferBindingSize:Math.min(t.maxStorageBufferBindingSize,1<<29),maxBufferSize:Math.min(t.maxBufferSize,1<<29),maxColorAttachmentBytesPerSample:Math.min(t.maxColorAttachmentBytesPerSample,64)}}),this.device.addEventListener("uncapturederror",r=>this.fail(r.error.message)),this.ctx=this.canvas.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.ctx.configure({device:this.device,format:this.format,alphaMode:"opaque"});const s=r=>this.device.createSampler(r);this.linear=s({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.linearRepeat=s({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat",addressModeW:"repeat"}),this.aniso=s({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat",maxAnisotropy:4}),this.compare=s({magFilter:"linear",minFilter:"linear",compare:"less-equal"})}fail(e){this.errors.push(e),this.errors.length<8&&console.error(e)}buffer(e,t){const s=typeof e=="number"?e:e.byteLength,r=this.device.createBuffer({size:Math.max(16,s+3&-4),usage:t|GPUBufferUsage.COPY_DST});return typeof e!="number"&&this.write(r,e),r}storage(e,t=0){return this.buffer(e,GPUBufferUsage.STORAGE|t)}index(e){return this.buffer(e,GPUBufferUsage.INDEX)}uniform(e){return new At(this,e)}write(e,t,s=0){this.device.queue.writeBuffer(e,s,t.buffer,t.byteOffset,t.byteLength)}target(e,t,s=xe,r={}){let o=GPUTextureUsage.RENDER_ATTACHMENT|(r.usage??0);return(!r.samples||r.samples===1)&&(o|=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC),r.storage&&(o|=GPUTextureUsage.STORAGE_BINDING),this.device.createTexture({size:[Math.max(1,e|0),Math.max(1,t|0)],format:s,usage:o,sampleCount:r.samples??1,mipLevelCount:r.mips??1})}volume(e,t,s,r){return this.device.createTexture({size:[e,t,s],dimension:"3d",format:r,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.COPY_DST})}module(e){let t=this.modules.get(e);if(!t){const s=In+`
`+e;t=this.device.createShaderModule({code:s}),t.getCompilationInfo().then(r=>{for(const o of r.messages)o.type==="error"&&this.fail(`WGSL ${o.lineNum}: ${o.message}
${s.split(`
`).slice(Math.max(0,o.lineNum-3),o.lineNum+1).join(`
`)}`)}),this.modules.set(e,t)}return t}compute(e,t="main",s){return this.device.createComputePipeline({layout:s??"auto",compute:{module:this.module(e),entryPoint:t}})}screen(e,t,s="fs",r){const o=this.module(e);return this.device.createRenderPipeline({layout:"auto",vertex:{module:o,entryPoint:"fullscreen"},fragment:{module:o,entryPoint:s,targets:t.map(a=>({format:a,blend:r}))},primitive:{topology:"triangle-list"}})}render(e){const t=this.module(e.code),s=e.targets??[xe];return this.device.createRenderPipeline({layout:e.layout??"auto",vertex:{module:t,entryPoint:e.vs??"vs",constants:e.constants},fragment:e.fs===null?void 0:{module:t,entryPoint:e.fs??"fs",targets:s.map(r=>({format:r,blend:e.blend}))},primitive:{topology:e.topology??"triangle-list",cullMode:e.cull??"none"},multisample:{count:e.samples??st,alphaToCoverageEnabled:e.a2c??!1},depthStencil:e.depth===null?void 0:{format:$e,depthWriteEnabled:e.depth?.write??!0,depthCompare:e.depth?.compare??"less",depthBias:e.depth?.bias??0,depthBiasSlopeScale:e.depth?.slope??0}})}layout(e,t){const s=t==="render"?GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT:GPUShaderStage.COMPUTE,r=o=>{switch(o){case"u":return{buffer:{type:"uniform"}};case"s":return{buffer:{type:"read-only-storage"}};case"w":return{buffer:{type:"storage"}};case"t":return{texture:{sampleType:"float"}};case"n":return{texture:{sampleType:"unfilterable-float"}};case"d":return{texture:{sampleType:"depth"}};case"m":return{texture:{sampleType:"depth",multisampled:!0}};case"c":return{sampler:{type:"comparison"}};case"o":return{storageTexture:{access:"write-only",format:xe}};case"l":return{sampler:{type:"filtering"}};default:return{texture:{sampleType:"float",viewDimension:"3d"}}}};return this.device.createBindGroupLayout({entries:[...e].map((o,a)=>({binding:a,visibility:s,...r(o)}))})}pipeLayout(...e){return this.device.createPipelineLayout({bindGroupLayouts:e})}group(e,t){return this.device.createBindGroup({layout:e,entries:t.map((s,r)=>({binding:r,resource:s instanceof At?{buffer:s.gpu}:s instanceof GPUBuffer?{buffer:s}:s}))})}bind(e,t,s){const r=Array.isArray(s)?s.map((o,a)=>[a,o]):Object.entries(s).map(([o,a])=>[+o,a]);return this.device.createBindGroup({layout:e.getBindGroupLayout(t),entries:r.map(([o,a])=>{const c=a instanceof At?{buffer:a.gpu}:a instanceof GPUBuffer?{buffer:a}:a;return{binding:o,resource:c}})})}}const Re={color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"add"}};class At{constructor(e,t){this.g=e,this.f=new Float32Array(Math.ceil(t/4)*4),this.gpu=e.buffer(this.f.byteLength,GPUBufferUsage.UNIFORM)}g;f;gpu;set(e,t){return this.f.set(t,e),this}v(e,t,s=0,r=0,o=0){return this.f[e*4]=t,this.f[e*4+1]=s,this.f[e*4+2]=r,this.f[e*4+3]=o,this}push(){this.g.write(this.gpu,this.f)}}const On=[["index","梦林","穿过光束的飞鸟"],["nest","鸟巢","由内向外翻转"],["flight","飞迹","枝条化作鸟群"],["pocket","口袋","把森林折起来"],["moon","月眠","月亮落进巢里"],["fireflies","流萤","千盏真实的灯"]],ie=(n,e="",t="")=>{const s=document.createElement(n);return e&&(s.className=e),t&&(s.textContent=t),s},Me=new URLSearchParams(location.search),Yt=()=>document.documentElement.dataset.single==="1";function Qt(){return Yt()?location.hash.slice(1)||"index":document.documentElement.dataset.page||"index"}class Cn{canvas;hud=ie("div","hud");top=ie("div","top");veil=ie("div","veil");panel=ie("details","panel");meter=ie("p","meter");syncs=[];constructor(e,t){document.title=`${e} · 梦巢`,this.canvas=ie("canvas"),this.canvas.setAttribute("role","img"),this.canvas.setAttribute("aria-label",`${e}：${t}`);const s=ie("nav","pages"),r=Qt();for(const[c,p,d]of On){const z=ie("a",c===r?"on":"",p);z.href=Yt()?`#${c}`:`./${c}.html`,z.title=d,c===r&&z.setAttribute("aria-current","page"),s.append(z)}const o=ie("button","full","全屏");o.onclick=()=>this.fullscreen(),this.panel.append(ie("summary","","调节")),this.hud.append(this.top,this.panel,s,o);const a=ie("div","ring");a.append(ie("i"),ie("i"),ie("i")),this.veil.append(a,ie("p","","正在编织梦境")),document.body.append(this.canvas,this.hud,this.veil),Me.has("clean")&&(this.hud.hidden=!0),addEventListener("keydown",c=>{c.target instanceof HTMLInputElement||c.metaKey||c.ctrlKey||((c.key==="f"||c.key==="F")&&this.fullscreen(),(c.key==="h"||c.key==="H")&&(this.hud.hidden=!this.hud.hidden))})}status(e){this.meter.isConnected||this.panel.append(this.meter),this.meter.textContent=e}fullscreen(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})}ready(){this.veil.classList.add("gone"),setTimeout(()=>this.veil.remove(),1200)}fail(e){this.veil.classList.remove("gone"),this.veil.replaceChildren(ie("p","bad",e)),this.veil.isConnected||document.body.append(this.veil)}slider(e,t,s,r,o,a,c){const p=ie("label","row"),d=ie("input");Object.assign(d,{type:"range",min:`${r}`,max:`${o}`,step:`${a}`});const z=ie("output"),x=()=>{const M=e[t];(document.activeElement!==d||+d.value!==M)&&(d.value=`${M}`),z.textContent=M.toFixed(a>=1?0:a>=.1?1:2)};return d.oninput=()=>{e[t]=+d.value,x(),c?.()},p.append(ie("span","",s),d,z),this.panel.append(p),this.syncs.push(x),x(),p}toggle(e,t,s,r){const o=ie("label","row tick"),a=ie("input");a.type="checkbox";const c=()=>a.checked=e[t];a.onchange=()=>{e[t]=a.checked,r?.()},o.append(ie("span","",s),a),this.panel.append(o),this.syncs.push(c),c()}choices(e,t){const s=ie("div","choices"),r=e.map((a,c)=>{const p=ie("button","",a.name);return p.title=a.hint,p.onclick=()=>(o(c),t(c)),s.append(p),p}),o=a=>r.forEach((c,p)=>c.setAttribute("aria-pressed",`${p===a}`));return this.top.append(s),o}sync(){this.panel.open&&this.syncs.forEach(e=>e())}}async function Ge(n,e,t){const s=new Cn(n,e),r=new Bn(s.canvas);try{await r.init(),r.device.lost.then(b=>b.reason!=="destroyed"&&s.fail("显卡连接中断了，刷新页面就能继续。"));const o=await t(r,s);let a=+(Me.get("cap")??3.6)*1e6;const c=()=>{const b=Math.min(devicePixelRatio||1,2);let v=Math.max(16,Math.round(innerWidth*b)),w=Math.max(16,Math.round(innerHeight*b));const T=Math.min(1,Math.sqrt(a/(v*w)));v=Math.round(v*T),w=Math.round(w*T),(r.canvas.width!==v||r.canvas.height!==w)&&(r.canvas.width=v,r.canvas.height=w),o.resize(v,w)};let p=0;const d=(b,v)=>{v||c();const w=r.device.createCommandEncoder();o.draw(w,(v??r.ctx.getCurrentTexture()).createView(),b,p++),r.device.queue.submit([w.finish()])};Me.has("t")&&(o.state.time=+Me.get("t"));for(const[b,v]of Me)b in o.state&&typeof o.state[b]=="number"&&v!==""&&isFinite(+v)&&(o.state[b]=+v);Me.has("pause")&&(o.state.play=!1);const z=Me.has("hold");Object.assign(window,{__dream:{page:Qt(),state:o.state,errors:r.errors,async shot(b,v=1,w=0){o.state.play=!1,o.state.time=b,c();const{width:T,height:U}=r.canvas,R=r.target(T,U,r.format);for(let I=0;I<v;I++)o.warm?.(I<v-1),d(w,R),await r.device.queue.onSubmittedWorkDone();const f=Math.ceil(T*4/256)*256,l=r.device.createBuffer({size:f*U,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),k=r.device.createCommandEncoder();k.copyTextureToBuffer({texture:R},{buffer:l,bytesPerRow:f},[T,U]),r.device.queue.submit([k.finish()]),await l.mapAsync(GPUMapMode.READ);const y=new Uint8Array(l.getMappedRange()),h=new ImageData(T,U),L=r.format==="bgra8unorm";for(let I=0;I<U;I++)for(let V=0;V<T;V++){const D=I*f+V*4,u=(I*T+V)*4;h.data[u]=y[D+(L?2:0)],h.data[u+1]=y[D+1],h.data[u+2]=y[D+(L?0:2)],h.data[u+3]=255}l.destroy(),R.destroy();const F=document.createElement("canvas");return F.width=T,F.height=U,F.getContext("2d").putImageData(h,0,0),F.toDataURL("image/jpeg",.93)}}});let x=performance.now(),M=x,m=0;const i=b=>{if(m++,b-M<1500)return;const v=(b-M)/m;s.status(`${Math.round(1e3/v)} 帧/秒 · ${r.canvas.width}×${r.canvas.height}`),v>24&&v<500&&!Me.has("cap")&&a>7e5&&(a=Math.max(7e5,Math.min(a,r.canvas.width*r.canvas.height)*.72)),M=b,m=0},S=b=>{const v=Math.min((b-x)/1e3,.1);x=b,i(b),o.state.play&&(o.state.time=(o.state.time+v*o.state.speed)%o.loop),d(v),s.sync(),requestAnimationFrame(S)};z||(d(0),await r.device.queue.onSubmittedWorkDone(),requestAnimationFrame(S)),s.ready()}catch(o){console.error(o),s.fail(o instanceof Error?o.message:String(o))}}const le=Math.PI*2,_=(n,e)=>[n[0]+e[0],n[1]+e[1],n[2]+e[2]],Q=(n,e)=>[n[0]-e[0],n[1]-e[1],n[2]-e[2]],E=(n,e)=>[n[0]*e,n[1]*e,n[2]*e],ye=(n,e,t)=>[n[0]+e[0]*t,n[1]+e[1]*t,n[2]+e[2]*t],ge=(n,e)=>n[0]*e[0]+n[1]*e[1]+n[2]*e[2],re=(n,e)=>[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],Le=n=>Math.hypot(n[0],n[1],n[2]),C=n=>{const e=Le(n)||1;return[n[0]/e,n[1]/e,n[2]/e]},X=(n,e,t)=>n+(e-n)*t,de=(n,e,t)=>[X(n[0],e[0],t),X(n[1],e[1],t),X(n[2],e[2],t)],ne=(n,e=0,t=1)=>Math.min(t,Math.max(e,n)),K=(n,e,t)=>{const s=ne((t-n)/(e-n));return s*s*(3-2*s)},Ne=(n,e)=>(n%e+e)%e,rn=n=>C(Math.abs(n[2])<.9?re(n,[0,0,1]):re(n,[1,0,0])),je=(n,e,t)=>{const s=Math.cos(t),r=Math.sin(t),o=ge(e,n)*(1-s),a=re(e,n);return[n[0]*s+a[0]*r+e[0]*o,n[1]*s+a[1]*r+e[1]*o,n[2]*s+a[2]*r+e[2]*o]};function Rn(n,e){const t=new Float32Array(16);for(let s=0;s<4;s++)for(let r=0;r<4;r++)t[s*4+r]=n[r]*e[s*4]+n[4+r]*e[s*4+1]+n[8+r]*e[s*4+2]+n[12+r]*e[s*4+3];return t}function Nn(n,e,t=[0,0,1]){const s=C(Q(e,n)),r=C(re(s,Math.abs(ge(s,t))>.999?[0,1,0]:t)),o=re(r,s);return{m:new Float32Array([r[0],o[0],-s[0],0,r[1],o[1],-s[1],0,r[2],o[2],-s[2],0,-ge(r,n),-ge(o,n),ge(s,n),1]),r,u:o,f:s}}function Wn(n,e,t,s){const r=new Float32Array(16);return r[0]=1/(n*e),r[5]=1/n,r[10]=s/(t-s),r[11]=-1,r[14]=t*s/(t-s),r}class rt{s;constructor(e){this.s=e>>>0}u(){this.s=this.s+2654435769>>>0;let e=this.s;return e=Math.imul(e^e>>>16,569420461),e=Math.imul(e^e>>>15,1935289751),((e^e>>>15)>>>0)/4294967296}range(e,t){return e+(t-e)*this.u()}g(){return Math.sqrt(-2*Math.log(1-this.u()))*Math.cos(le*this.u())}sign(){return this.u()<.5?-1:1}dir(){const e=this.range(-1,1),t=this.u()*le,s=Math.sqrt(1-e*e);return[s*Math.cos(t),s*Math.sin(t),e]}}function nt(n){const e=Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])||1;let t=n[0]/e,s=n[1]/e;if(n[2]<0){const o=t;t=(1-Math.abs(s))*(o>=0?1:-1),s=(1-Math.abs(o))*(s>=0?1:-1)}const r=o=>Math.round((o*.5+.5)*65535);return(r(t)|r(s)<<16)>>>0}const Ze=(n,e,t,s)=>{const r=o=>Math.round(ne(o)*255);return(r(n)|r(e)<<8|r(t)<<16|r(s)<<24)>>>0},Xe=`
struct Frame {
  viewProj: mat4x4f,
  eye: vec4f,      // xyz，w = 时间（秒）
  right: vec4f,    // xyz 已乘半视场 tan，w = 宽
  up: vec4f,       // 同上，w = 高
  fwd: vec4f,      // xyz，w = 一米外一个像素有多宽
  range: vec4f,    // near, far, 帧号, 0
};
@group(0) @binding(0) var<uniform> F: Frame;
fn viewDepth(d: f32) -> f32 { return F.range.x * F.range.y / (F.range.y - d * (F.range.y - F.range.x)); }
/// 屏幕 uv 处的视线（未归一，前向分量为 1）
fn viewRay(uv: vec2f) -> vec3f { return F.fwd.xyz + F.right.xyz * (uv.x * 2.0 - 1.0) + F.up.xyz * (1.0 - uv.y * 2.0); }
`;class kn{u;viewProj;r=[1,0,0];up=[0,0,1];f=[0,1,0];tanX=1;tanY=1;eye=[0,0,0];constructor(e){this.u=e.uniform(36)}set(e,t,s,r,o,a,c,p,d,z=[0,0,1]){const x=Nn(e,t,z),M=r/o;this.viewProj=Rn(Wn(s,M,a,c),x.m);const m=s*M;Object.assign(this,{r:x.r,up:x.u,f:x.f,tanX:m,tanY:s,eye:e}),this.u.set(0,this.viewProj),this.u.v(4,...e,p).v(5,x.r[0]*m,x.r[1]*m,x.r[2]*m,r),this.u.v(6,x.u[0]*s,x.u[1]*s,x.u[2]*s,o).v(7,...x.f,2*s/o).v(8,a,c,d),this.u.push()}sees(e,t){const s=[e[0]-this.eye[0],e[1]-this.eye[1],e[2]-this.eye[2]],r=s[0]*this.f[0]+s[1]*this.f[1]+s[2]*this.f[2];if(r<-t)return!1;const o=Math.abs(s[0]*this.r[0]+s[1]*this.r[1]+s[2]*this.r[2]),a=Math.abs(s[0]*this.up[0]+s[1]*this.up[1]+s[2]*this.up[2]);return o-r*this.tanX<t*Math.hypot(1,this.tanX)&&a-r*this.tanY<t*Math.hypot(1,this.tanY)}}const Ft=`
${Xe}
struct Lens { a: vec4f };  // 对焦距离, 无穷远处的弥散半径(像素), 最大半径(像素), 0
@group(0) @binding(1) var<uniform> L: Lens;
@group(0) @binding(2) var hdr: texture_2d<f32>;
@group(0) @binding(3) var depthMS: texture_depth_multisampled_2d;
@group(0) @binding(4) var smp: sampler;

/// 有符号弥散半径：近处为负，远处为正
fn blurOf(px: vec2i) -> f32 {
  let z = viewDepth(textureLoad(depthMS, px, 0));
  return clamp(L.a.y * (z - L.a.x) / max(z, 1e-3), -L.a.z, L.a.z);
}
/// 半分辨率：颜色 + 弥散半径
@fragment fn shrink(v: Screen) -> @location(0) vec4f {
  let base = vec2i(v.pos.xy) * 2;
  let top = vec2i(textureDimensions(hdr)) - 1;
  var c = vec3f(0.0); var w = 0.0; var r = 1e3;
  for (var i = 0; i < 4; i++) {
    let p = min(base + vec2i(i & 1, i >> 1), top);
    let t = textureLoad(hdr, p, 0).rgb;
    let k = 1.0 / (1.0 + luma(t));     // 压一压极亮的点，避免闪烁
    c += t * k; w += k;
    r = min(r, blurOf(p));
  }
  return vec4f(c / w, r);
}
/// 黄金角螺旋采样。样本只有在自己的弥散圆够得到这里时才算数；背景不会漏到清晰的前景上。
@fragment fn gather(v: Screen) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(hdr));
  let here = textureSampleLevel(hdr, smp, v.uv, 0.0);
  let turn0 = dither(v.pos.xy, 0.0) * TAU;
  var sum = here.rgb; var n = 1.0; var near = 0.0;
  let R = L.a.z * 0.5;
  const N = 44;
  for (var i = 1; i <= N; i++) {
    let r = sqrt(f32(i) / f32(N)) * R;
    let a = f32(i) * 2.3999632 + turn0;
    let s = textureSampleLevel(hdr, smp, v.uv + vec2f(cos(a), sin(a)) * r / size, 0.0);
    var reach = abs(s.a) * 0.5;
    if (s.a > here.a) { reach = min(reach, abs(here.a) * 0.5); }
    let k = smoothstep(r - 1.0, r + 1.0, reach);
    sum += s.rgb * k; n += k;
    near += k * step(s.a, -1.0);
  }
  return vec4f(sum / n, sat(near / f32(N) * 3.0));
}
@group(0) @binding(5) var soft: texture_2d<f32>;
@fragment fn compose(v: Screen) -> @location(0) vec4f {
  let sharp = textureLoad(hdr, vec2i(v.pos.xy), 0).rgb;
  let b = textureSampleLevel(soft, smp, v.uv, 0.0);
  let k = max(smoothstep(0.6, 2.2, abs(blurOf(vec2i(v.pos.xy)))), b.a);
  return vec4f(mix(sharp, b.rgb, k), 1.0);
}`,on=`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var<uniform> B: vec4f;  // 阈值, 是否首级
@fragment fn down(v: Screen) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  var c = textureSampleLevel(src, smp, v.uv, 0.0).rgb * 0.25;
  var q = array<vec2f, 4>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, 1.0));
  for (var i = 0; i < 4; i++) {
    c += textureSampleLevel(src, smp, v.uv + q[i] * t, 0.0).rgb * 0.125;
    c += textureSampleLevel(src, smp, v.uv + vec2f(q[i].x * f32(i & 1) , q[i].y * f32(1 - (i & 1))) * 2.0 * t, 0.0).rgb * 0.0625;
  }
  if (B.y > 0.5) {
    let l = max(c.r, max(c.g, c.b));
    c *= max(l - B.x, 0.0) / max(l, 1e-4);
    c = min(c, vec3f(30.0));
  }
  return vec4f(c, 1.0);
}
@fragment fn up(v: Screen) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  var c = textureSampleLevel(src, smp, v.uv, 0.0).rgb * 4.0;
  for (var i = 0; i < 4; i++) {
    let s = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1) * 2.0 - 1.0);
    c += textureSampleLevel(src, smp, v.uv + s * t, 0.0).rgb;
    c += textureSampleLevel(src, smp, v.uv + select(vec2f(s.x, 0.0), vec2f(0.0, s.x), i > 1) * t, 0.0).rgb * 2.0;
  }
  return vec4f(c / 16.0 * 0.85, 1.0);
}`,_n=`
struct Grade {
  a: vec4f,      // 曝光, 对比, 饱和度, 泛光
  white: vec4f,  // 白平衡，w = 暗角
  cool: vec4f,   // 暗部染色，w = 颗粒
  warm: vec4f,   // 亮部染色，w = 帧号
  toe: vec4f,    // 黑位抬升的颜色，w = 压暗部
};
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var glow: texture_2d<f32>;
@group(0) @binding(2) var smp: sampler;
@group(0) @binding(3) var<uniform> G: Grade;
@fragment fn fs(v: Screen) -> @location(0) vec4f {
  var c = textureSampleLevel(hdr, smp, v.uv, 0.0).rgb;
  c = (c + textureSampleLevel(glow, smp, v.uv, 0.0).rgb * G.a.w) * G.white.xyz * G.a.x;
  // 极亮的颜色往白里走：先让三个通道互相渗一点，再各自过对数 S 曲线
  let l = luma(c);
  c = mix(c, vec3f(l), 0.10 + 0.14 * smoothstep(0.6, 8.0, l));
  let stops = log2(max(c, vec3f(1e-6)) / 0.18);
  let k = 0.66 * G.a.y;
  var y = 1.0 / (1.0 + exp(-k * stops + 0.16));     // 中灰落在 0.46（sRGB 编码域）
  y = max(y - 0.012 - G.toe.w * (1.0 - y) * (1.0 - y), vec3f(0.0)) * 1.012;
  let g = luma(y);
  y = mix(vec3f(g), y, G.a.z);
  y *= mix(G.cool.xyz, G.warm.xyz, smoothstep(0.05, 0.75, g));
  y += G.toe.xyz * (1.0 - g) * (1.0 - g);
  let q = (v.uv - 0.5) * 2.0;
  y *= 1.0 - G.white.w * pow(sat(length(q) - 0.4), 1.7);
  let n = rand1(u32(v.pos.x) + u32(v.pos.y) * 8192u + u32(G.warm.w) * 77773u) + rand1(u32(v.pos.y) + u32(v.pos.x) * 8209u + u32(G.warm.w) * 3331u) - 1.0;
  y += n * G.cool.w * (0.4 + 0.6 * (1.0 - g));
  return vec4f(clamp(y, vec3f(0.0), vec3f(1.0)), 1.0);
}`,Jt=()=>({exposure:1,contrast:1,saturation:1,bloom:.2,threshold:.9,white:[1,1,1],vignette:.3,cool:[1,1,1],warm:[1,1,1],grain:.012,toe:[0,0,0],crush:0});class Mn{constructor(e,t,s){this.g=e,this.frame=t,this.lens=s,this.lensU=e.uniform(4),this.gradeU=e.uniform(20),this.bloomU=[e.uniform(4),e.uniform(4)];const r={color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"add"}};this.pipes={shrink:e.screen(Ft,[xe],"shrink"),gather:e.screen(Ft,[xe],"gather"),compose:e.screen(Ft,[xe],"compose"),down:e.screen(on,[xe],"down"),up:e.screen(on,[xe],"up",r),finish:e.screen(_n,[e.format])}}g;frame;lens;w=0;h=0;colorMS;depthMS;hdr;look=Jt();over=null;lensed;lensU;gradeU;bloomU;lensPasses=[];bloomPasses=[];finish;pipes;owned=[];resize(e,t){if(e===this.w&&t===this.h)return!1;this.w=e,this.h=t,this.owned.forEach(x=>x.destroy()),this.owned=[];const s=this.g,r=(x,M)=>{const m=s.target(x,M);return this.owned.push(m),m};this.colorMS=s.target(e,t,xe,{samples:st}),this.depthMS=s.target(e,t,$e,{samples:st,usage:GPUTextureUsage.TEXTURE_BINDING}),this.owned.push(this.colorMS,this.depthMS),this.hdr=r(e,t);let o=this.hdr;this.lensPasses=[];const a=this.pipes;if(this.lens){const x=r(e/2,t/2),M=r(e/2,t/2),m=r(e,t),i=this.depthMS.createView();this.lensPasses=[{p:a.shrink,b:s.bind(a.shrink,0,{0:this.frame.u,1:this.lensU,2:this.hdr.createView(),3:i}),to:x.createView()},{p:a.gather,b:s.bind(a.gather,0,{1:this.lensU,2:x.createView(),4:s.linear}),to:M.createView()},{p:a.compose,b:s.bind(a.compose,0,{0:this.frame.u,1:this.lensU,2:this.hdr.createView(),3:i,4:s.linear,5:M.createView()}),to:m.createView()}],o=m}this.lensed=o,this.bloomPasses=[];const c=[];let p=e,d=t,z=o;for(let x=0;x<6&&Math.min(p,d)>12;x++){p=Math.max(1,p>>1),d=Math.max(1,d>>1);const M=r(p,d);this.bloomPasses.push({p:a.down,b:s.bind(a.down,0,[z.createView(),s.linear,this.bloomU[x===0?0:1]]),to:M.createView()}),c.push(M),z=M}for(let x=c.length-1;x>0;x--)this.bloomPasses.push({p:a.up,b:s.bind(a.up,0,[c[x].createView(),s.linear]),to:c[x-1].createView(),add:!0});return this.finish=s.bind(a.finish,0,[o.createView(),c[0].createView(),s.linear,this.gradeU]),!0}begin(e,t=[0,0,0,1]){return e.beginRenderPass({colorAttachments:[{view:this.colorMS.createView(),resolveTarget:this.hdr.createView(),loadOp:"clear",storeOp:"discard",clearValue:t}],depthStencilAttachment:{view:this.depthMS.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}})}focus(e,t,s){this.lensU.v(0,e,t,s).push()}run(e,t,s){const r=this.look;this.bloomU[0].v(0,r.threshold,1).push(),this.bloomU[1].v(0,0,0).push(),this.gradeU.v(0,r.exposure,r.contrast,r.saturation,r.bloom).v(1,...r.white,r.vignette).v(2,...r.cool,r.grain).v(3,...r.warm,t%512).v(4,...r.toe,r.crush).push();for(const o of this.lensPasses)this.pass(e,o);this.over?.(e,this.lensed.createView());for(const o of this.bloomPasses)this.pass(e,o);this.pass(e,{p:this.pipes.finish,b:this.finish,to:s})}pass(e,t){const s=e.beginRenderPass({colorAttachments:[{view:t.to,loadOp:t.add?"load":"clear",storeOp:"store"}]});s.setPipeline(t.p),s.setBindGroup(0,t.b),s.draw(3),s.end()}}const Vn=`// 空气里的光。先把太阳图烘成一块太阳空间的小体积（每格取一片范围内的平均），再在半分辨率画面上沿视线步进。
@group(1) @binding(0) var volOut: texture_storage_3d<rgba8unorm, write>;

@compute @workgroup_size(4, 4, 4) fn bake(@builtin(global_invocation_id) id: vec3u) {
  let size = textureDimensions(volOut);
  if (any(id >= size)) { return; }
  let c = (vec3f(id) + 0.5) / vec3f(size);
  var lit = 0.0; var open = 0.0;
  for (var i = 0u; i < 16u; i++) {
    let r = rand4(id.x * 131u + id.y * 7919u + id.z * 50021u + i * 97u).xyz - 0.5;
    let q = c + r * 1.6 / vec3f(size);
    let n = layersBehind(q.xy, q.z);
    lit += exp(-1.9 * n); open += exp(-0.22 * n);
  }
  textureStore(volOut, id, vec4f(lit / 16.0, open / 16.0, 0.0, 1.0));
}
`,Sn=`// 梦境森林的公共部分：世界参数、太阳空间、光照查询。接在 FRAME_WGSL 之后使用。
struct World {
  sun: vec4f,      // 指向太阳；w = 一段林子的长度
  sunV: vec4f,     // 太阳图的纵轴；w = 循环相位 0..1
  mapA: vec4f,     // 横向半宽, 纵向中心, 纵向半宽, 深度起点
  mapB: vec4f,     // 深度跨度, 季节甲, 季节乙, 过渡 0..1
  sunCol: vec4f,   // 直射光；w = 花叶透光
  shaft: vec4f,    // 雾里光束的颜色；w = 雾浓度
  air: vec4f,      // 雾的天光；w = 前向散射 g
  ambUp: vec4f, ambLow: vec4f,       // w: 光束摇曳 / 薄雾起伏
  skyTop: vec4f, skyLow: vec4f, skyGlow: vec4f,   // w: 星星, 极光, 日轮
  bark: vec4f,     // w = 风
  mote: vec4f,     // 尘粒颜色；w = 尘粒形态 0 尘 1 瓣 2 雪（可插值）
  bird: vec4f,     // 飞鸟所在；w = 羽毛透光
  pal: array<vec4f, 12>,  // 每季四色：叶甲(w=贴图层) 叶乙(w=留存) 穗甲(w=层) 穗乙(w=留存)
};
@group(0) @binding(1) var<uniform> W: World;

/// 任意一处换算到太阳图：xy 为 0..1，z 为沿光线的深度 0..1。林子以一段为周期，先把 y 折回第一段。
fn toSun(p0: vec3f) -> vec3f {
  let L = W.sun.w;
  let p = vec3f(p0.x, p0.y - floor(p0.y / L) * L, p0.z);
  return vec3f(p.x / W.mapA.x * 0.5 + 0.5, 0.5 - (dot(p, W.sunV.xyz) - W.mapA.y) / W.mapA.z * 0.5, (dot(p, -W.sun.xyz) - W.mapA.w) / W.mapB.x);
}
/// 树冠随风：越高晃得越多；沿林子是整数个波，所以接缝处对得上
fn swayAt(y: f32, z: f32, phase: f32) -> vec3f {
  let t = W.sunV.w * TAU;
  let k = pow(max(z, 0.0) / 22.0, 1.5) * W.bark.w;
  let q = y / W.sun.w * TAU;
  return vec3f(sin(t * 2.0 - q + phase) * 0.20 + sin(t * 5.0 + phase * 3.0) * 0.05, sin(t * 3.0 - q + phase * 1.7) * 0.10, 0.0) * k;
}
`,an=`
${Xe}
${Sn}
struct Quill { root: vec4f, dir: vec4f, nor: vec4f, bend: vec4f };  // 长 | 宽 | 种类 | 后弯, 上翘, 随机, 飘带波
@group(1) @binding(0) var<storage, read> quills: array<Quill>;
struct Body { x: vec4f, y: vec4f, z: vec4f, at: vec4f };
@group(1) @binding(1) var<uniform> B: Body;
@group(1) @binding(2) var vol: texture_3d<f32>;
@group(1) @binding(3) var smp: sampler;
struct O { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) @interpolate(flat) k: vec4f };
const STEPS = 12u;
@vertex fn quillVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> O {
  let q = quills[ii];
  let cell = vi / 6u;
  var c = array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));
  let k = c[vi % 6u];
  let t = 1.0 - pow(1.0 - f32(cell + k.y) / f32(STEPS), 1.9);   // 尖端多分几段，圆得起来
  let s = f32(k.x) * 2.0 - 1.0;
  let L = q.root.w; let kind = q.nor.w;
  let side = normalize(cross(q.nor.xyz, q.dir.xyz));
  var p = q.root.xyz + q.dir.xyz * L * t + side * q.bend.x * L * t * t + q.nor.xyz * q.bend.y * L * t * t;
  var w = q.dir.w * mix(0.45, 1.0, smoothstep(0.0, 0.35, t)) * sqrt(max(1.0 - pow(max(t - 0.80, 0.0) / 0.20, 2.0), 0.0));
  if (kind > 2.5) {
    // 尾后的长飘带：越往后摆得越开，末端展成一枚羽眼
    let ph = W.sunV.w * TAU;
    let far = t * t;
    p += (side * sin(ph * 5.0 - t * 5.5 + q.bend.z * 6.0) * 0.16 + q.nor.xyz * cos(ph * 4.0 - t * 4.5 + q.bend.z * 9.0) * 0.12) * L * far;
    w = q.dir.w * (0.30 + 1.0 * smoothstep(0.70, 0.90, t) * sqrt(max(1.0 - pow(max(t - 0.88, 0.0) / 0.12, 2.0), 0.0))) * 1.0;
  }
  p += side * s * w * 0.5;
  var o: O;
  o.pos = F.viewProj * vec4f(p, 1.0);
  o.p = p; o.n = q.nor.xyz; o.uv = vec2f(s, t); o.k = vec4f(kind, q.bend.z, L, w);
  return o;
}
fn shade(p: vec3f, n0: vec3f, albedo: vec3f, thin: f32) -> vec3f {
  let e = normalize(F.eye.xyz - p);
  var n = normalize(n0); if (dot(n, e) < 0.0) { n = -n; }
  let sun = textureSampleLevel(vol, smp, toSun(p), 0.0).r * 0.7 + 0.3;
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, n.z * 0.5 + 0.5);
  let nl = dot(n, W.sun.xyz);
  let ahead = pow(sat(dot(-e, W.sun.xyz)), 4.0);
  return albedo * (amb * 0.7 + W.sunCol.rgb * sun * max(nl, 0.0)) + W.sunCol.rgb * sun * thin * (0.10 + 0.32 * ahead) * W.bird.w;
}
@fragment fn quillFS(v: O) -> @location(0) vec4f {
  let kind = v.k.x; let x = v.uv.x; let t = v.uv.y;
  let shaft = smoothstep(0.10, 0.03, abs(x));
  let barb = 0.88 + 0.12 * sin((t * 60.0 - abs(x) * 7.0) * v.k.z * 3.0);
  let bars = smoothstep(0.25, 0.75, sin(t * v.k.z * 52.0 + v.k.y * 0.4) * 0.5 + 0.5);
  var albedo = mix(vec3f(0.10, 0.09, 0.12), vec3f(0.26, 0.23, 0.27), bars) * barb;
  // 飞羽在覆羽以外的部分透光，横斑在里面投下影子
  var thin = vec3f(1.0, 0.70, 0.38) * smoothstep(0.30, 0.62, t) * mix(0.62, 1.0, bars) * (1.0 - 0.8 * shaft) * barb;
  thin *= mix(0.5, 1.0, smoothstep(0.0, 0.7, abs(x))) * smoothstep(1.0, 0.86, abs(x));
  albedo *= smoothstep(1.05, 0.7, abs(x)) * 0.6 + 0.4;
  if (kind > 0.5 && kind < 1.5) { thin *= 0.05; albedo *= 0.8; }
  if (kind > 2.5) {
    let eye = length(vec2f(x * 0.7, (t - 0.90) / 0.055));
    let glow = smoothstep(1.0, 0.5, eye);
    albedo = mix(vec3f(0.35, 0.33, 0.45), vec3f(0.25, 0.65, 0.75), glow);
    thin = mix(vec3f(0.9, 0.62, 0.75) * 0.5, vec3f(0.35, 0.85, 1.0) * 1.2, glow) * smoothstep(0.0, 0.3, t);
    thin = mix(thin, vec3f(0.12, 0.05, 0.35), smoothstep(0.42, 0.30, eye));
  }
  return vec4f(shade(v.p, v.n, albedo, 0.0) + shade(v.p, v.n, vec3f(0.0), 1.0) * thin, 1.0);
}
// 身体：沿体轴一串截面，半径与中心高各是一条曲线
fn girth(t: f32) -> vec2f {
  var x = array<f32, 9>(0.000, 0.040, 0.082, 0.100, 0.092, 0.066, 0.068, 0.052, 0.002);
  var z = array<f32, 9>(0.010, 0.005, -0.006, -0.012, -0.004, 0.014, 0.026, 0.028, 0.020);
  let f = sat(t) * 8.0; let i = min(i32(f), 7); let u = f - f32(i); let w = u * u * (3.0 - 2.0 * u);
  return vec2f(mix(x[i], x[i + 1], w), mix(z[i], z[i + 1], w));
}
const RINGS = 24u; const SPOKES = 18u;
@vertex fn bodyVS(@builtin(vertex_index) vi: u32) -> O {
  var c = array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));
  let cell = vi / 6u; let k = c[vi % 6u];
  let t = f32(cell / SPOKES + k.y) / f32(RINGS);
  let a = f32(cell % SPOKES + k.x) / f32(SPOKES) * TAU;
  let g = girth(t);
  let l = vec3f(mix(-0.34, 0.36, t), cos(a) * g.x, g.y + sin(a) * g.x * 0.9);
  let p = B.at.xyz + B.x.xyz * l.x + B.y.xyz * l.y + B.z.xyz * l.z;
  var o: O;
  o.pos = F.viewProj * vec4f(p, 1.0);
  o.p = p; o.n = B.y.xyz * cos(a) + B.z.xyz * sin(a); o.uv = vec2f(a, t); o.k = vec4f(0.0);
  return o;
}
@fragment fn bodyFS(v: O) -> @location(0) vec4f {
  let f = vnoise(vec3f(cos(v.uv.x) * 6.0, sin(v.uv.x) * 6.0, v.uv.y * 34.0));
  return vec4f(shade(v.p, v.n, vec3f(0.17, 0.155, 0.19) * (0.6 + 0.6 * f), 0.0), 1.0);
}`,Gn=105,Gt=12,Dt=5,cn=Gn*2+Gt+Dt;function Dn(n){return{phase:le*14*(n-.96*Math.sin(2*le*n+.9)/(2*le)),effort:.5-.5*.96*Math.cos(2*le*n+.9)}}function Tt(n,e){const t=le*n,s=[1,0,0],r=C(re(s,e)),o=E(e,7.4+.5*Math.sin(t+1));return _(o,_(E(s,1.55*Math.sin(t)+.25*Math.sin(2*t+.6)),E(r,.35+.95*Math.cos(t+.35))))}class Hn{constructor(e,t,s,r){this.g=e,this.buf=e.storage(this.data.byteLength),this.bodyU=e.uniform(16),this.pq=e.render({code:an,vs:"quillVS",fs:"quillFS",samples:st}),this.pb=e.render({code:an,vs:"bodyVS",fs:"bodyFS",samples:st}),this.fq=e.bind(this.pq,0,[t,s]),this.fb=e.bind(this.pb,0,[t,s]),this.bq=e.bind(this.pq,1,{0:this.buf,2:r,3:e.linear}),this.bb=e.bind(this.pb,1,{1:this.bodyU,2:r,3:e.linear})}g;data=new Float32Array(cn*16);buf;bodyU;pq;pb;bq;bb;fq;fb;at=[0,0,0];pose(e,t,s,r,o){const c=Tt(e-.001,s),p=Tt(e,s),d=Tt(e+.001,s),z=_(r,E(Q(d,c),1/(2*.001*o))),x=E(_(Q(d,p),Q(c,p)),1/(.001*o)**2);this.at=_(t,p);const{phase:M,effort:m}=Dn(e);this.at[2]-=Math.sin(M-.5)*.05*m;const i=C(_(z,[0,0,.12])),S=C(re([0,0,1],i)),b=.85*Math.tanh(ge(x,S)*1.6),v=je(S,i,-b),w=C(re(i,v)),T=i;this.bodyU.v(0,...T).v(1,...v).v(2,...w).v(3,...this.at).push();let U=0;const R=this.data,f=(y,h,L,F,I,V,D,u,q)=>{R.set([...y,F,...h,I,...L,V,D,u,q,0],U++*16)},l=(y,h,L)=>_(E(T,y),_(E(v,h),E(w,L)));for(const y of[1,-1]){const F=[_(this.at,l(.1,.055*y,.035))],I=[],V=[],D=.5-.5*Math.cos(M);for(let g=0;g<=24;g++){const A=g/24,N=Math.sin(M-1.25*A)*(.42+.5*A)*m,j=.2-.3*A+N+(1-m)*(.12-.05*Math.sin(le*3*e+A)),O=m*K(.2,1,Math.cos(M))*.4,B=X(-.1,.42,K(0,.45,A))-(.62+O)*K(.45,.95,A),W=l(Math.sin(B),Math.cos(B)*Math.cos(j)*y,Math.cos(B)*Math.sin(j)),G=C(W);I.push(G);const H=C(Q(E(T,-1),E(G,ge(E(T,-1),G))));V.push(E(C(re(G,H)),-y)),g<24&&F.push(ye(F[g],G,.86/24*(1-.1*D*m*A)))}const u=g=>{const A=ne(g)*24,N=Math.min(Math.floor(A),23),j=A-N,O=ye(F[N],Q(F[N+1],F[N]),j),B=C(_(E(I[N],1-j),E(I[N+1],j))),W=C(_(E(V[N],1-j),E(V[N+1],j))),G=C(Q(E(T,-1),E(B,ge(E(T,-1),B))));return{p:O,dir:B,nor:W,back:G}},q=1+.18*m*D;for(let g=0;g<23;g++){const A=(g+.4)/23,N=u(.06+.94*A),j=1.5*Math.pow(K(.34,1.02,A),1.1)*q,O=C(_(E(N.back,Math.cos(j)),E(N.dir,Math.sin(j)))),B=X(.36,.4,A)+.17*K(.45,.8,A)-.1*K(.9,1,A);f(ye(N.p,N.nor,.003*(g%2)),O,N.nor,B,X(.086,.072,A),0,-y*.14*j*.8,.03+.06*(1-m)*A,g*.37)}const P=[[20,.21,.066,-.006,.004],[22,.13,.054,-.011,0],[24,.075,.048,-.015,.012],[16,.05,.06,.004,.022]];for(const[g,A,N,j,O]of P)for(let B=0;B<g;B++){const W=(B+.5)/g,G=u(.02+.93*W),H=1.15*Math.pow(K(.45,1.05,W),1.3),Z=C(_(E(G.back,Math.cos(H)),E(G.dir,Math.sin(H))));f(_(G.p,_(E(G.nor,j),E(G.back,-O))),Z,G.nor,A*(1+.25*K(.4,.8,W)),N,1,-y*.06*H,.02,B*.61)}}const k=.3+.12*Math.abs(b);for(let y=0;y<Gt;y++){const h=(y/(Gt-1)*2-1)*k;f(_(this.at,l(-.26,.018*Math.sin(h)*3,.004+.002*(y%2))),C(l(-Math.cos(h),Math.sin(h),-.03)),w,.3-.03*Math.abs(h),.066,0,.05*h,0,y*.7)}for(let y=0;y<Dt;y++){const h=(y/(Dt-1)*2-1)*.24;f(_(this.at,l(-.27,.02*h,0)),C(l(-Math.cos(h),Math.sin(h),-.05)),w,1.25-.55*Math.abs(h)*4*.5,.05,3,.12*h,0,y*.23)}this.g.write(this.buf,R)}draw(e){e.setPipeline(this.pb),e.setBindGroup(0,this.fb),e.setBindGroup(1,this.bb),e.draw(432*6),e.setPipeline(this.pq),e.setBindGroup(0,this.fq),e.setBindGroup(1,this.bq),e.draw(72,cn)}}const Ht=512,ln=8,$n=`
@group(0) @binding(0) var<uniform> A: vec4f;  // 层号

struct Ink { rgb: vec3f, a: f32 };
fn over(dst: ptr<function, Ink>, rgb: vec3f, a: f32) {
  let k = sat(a);
  (*dst).rgb = mix((*dst).rgb, rgb, k);
  (*dst).a = max((*dst).a, k);
}
fn cover(d: f32) -> f32 { return sat(0.5 - d * f32(${Ht}) * 0.8); }
fn seg(p: vec2f, a: vec2f, b: vec2f, ra: f32, rb: f32) -> f32 {
  let h = sat(dot(p - a, b - a) / dot(b - a, b - a));
  return length(p - a - (b - a) * h) - mix(ra, rb, h);
}
fn rot(p: vec2f, a: f32) -> vec2f { return vec2f(cos(a) * p.x + sin(a) * p.y, -sin(a) * p.x + cos(a) * p.y); }

/// 一片叶：基部在 o，朝 ang，长 L，宽 W；返回 (距离, 沿叶 0..1, 横向 -1..1)
fn blade(p: vec2f, o: vec2f, ang: f32, L: f32, W: f32) -> vec3f {
  let q = rot(p - o, ang);
  let t = q.x / L;
  let s = sat(t);
  let w = W * pow(sin(PI * pow(s, 0.72)), 0.85) * (1.0 - 0.25 * s) + 0.0006;
  let d = max(abs(q.y) - w, max(-q.x, q.x - L));
  return vec3f(d * 0.8, t, q.y / w);
}
fn leaf(ink: ptr<function, Ink>, p: vec2f, o: vec2f, ang: f32, L: f32, W: f32, id: u32) {
  let b = blade(p, o, ang, L, W);
  if (b.x > 0.004) { return; }
  let r = rand4(id + 91u);
  let vein = abs(fract((b.y * 7.0 - abs(b.z) * 1.6)) - 0.5) * 2.0;
  let mid = smoothstep(0.10, 0.0, abs(b.z));
  var v = 0.62 + 0.3 * r.x + 0.10 * (vein - 0.5) + 0.12 * sign(b.z) * (r.y - 0.4);
  v = mix(v, 0.98, mid * 0.5) * (0.86 + 0.14 * smoothstep(1.0, 0.7, abs(b.z)));
  over(ink, vec3f(v, 1.0, sat(r.z * 0.7 + 0.4 * b.y)), cover(b.x));
}
/// 五瓣小花
fn flower(ink: ptr<function, Ink>, p: vec2f, o: vec2f, R: f32, id: u32) {
  let r = rand4(id * 7u + 13u);
  var q = p - o;
  let sq = rot(q, r.x * TAU);
  q = vec2f(sq.x, sq.y / mix(0.55, 1.0, r.y));   // 有的侧着开
  let l = length(q);
  if (l > R * 1.15) { return; }
  let a = atan2(q.y, q.x) + r.z * TAU;
  let k = abs(fract(a / TAU * 5.0) - 0.5) * 2.0;           // 瓣中为 0
  let edge = R * (0.62 + 0.38 * sqrt(max(1.0 - k * k, 0.0))) * (1.0 - 0.10 * smoothstep(0.14, 0.0, k));
  let t = l / edge;
  let v = 0.70 + 0.28 * smoothstep(0.1, 0.9, t) - 0.18 * smoothstep(0.75, 1.0, k) * t + (r.w - 0.5) * 0.16;
  let eye = smoothstep(0.24, 0.12, t);
  over(ink, vec3f(mix(v, 0.95, eye), 1.0, mix(sat(0.55 - 0.5 * t + 0.3 * r.y), 1.0, eye)), cover(l - edge));
}

@fragment fn fs(s: Screen) -> @location(0) vec4f {
  let p = vec2f(s.uv.x, s.uv.y);   // y = 0 处是挂在枝上的一端
  let layer = i32(A.x);
  var ink = Ink(vec3f(0.72, 1.0, 0.4), 0.0);
  let wood = vec3f(0.35, 0.0, 0.2);
  if (layer == 0) {
    var last = vec2f(0.5, 0.0);
    for (var i = 1u; i <= 6u; i++) {
      let t = f32(i) / 6.0;
      let at = vec2f(0.5 + 0.045 * sin(t * 4.2), t * 0.78);
      over(&ink, wood, cover(seg(p, last, at, 0.0075 * (1.15 - t), 0.0075 * (1.0 - t))));
      last = at;
    }
    for (var i = 0u; i < 11u; i++) {
      let r = rand4(i + 400u);
      let t = 0.10 + 0.88 * f32(i) / 10.0;
      let at = vec2f(0.5 + 0.045 * sin(t * 4.2), t * 0.78);
      let side = select(-1.0, 1.0, (i & 1u) == 0u);
      var ang = PI * 0.5 - side * mix(1.25, 0.55, t) + (r.x - 0.5) * 0.35;
      if (i == 10u) { ang = PI * 0.5 + 0.1; }
      let L = (0.33 - 0.10 * abs(t - 0.45)) * (0.85 + 0.3 * r.y);
      leaf(&ink, p, at, ang, L, L * (0.21 + 0.05 * r.z), i);
    }
  } else if (layer == 1) {
    over(&ink, wood, cover(seg(p, vec2f(0.5, 0.0), vec2f(0.5, 0.92), 0.007, 0.002)));
    for (var i = 0u; i < 118u; i++) {
      let r = rand4(i + 900u);
      let t = f32(i) / 117.0;
      let w = 0.40 * pow(1.0 - t, 0.62) * smoothstep(-0.05, 0.16, t) + 0.02;
      let o = vec2f(0.5 + (r.x * 2.0 - 1.0) * w, 0.035 + t * 0.92 + (r.y - 0.5) * 0.03);
      let R = mix(0.052, 0.018, t) * (0.8 + 0.4 * r.z);
      // 一朵蝶形花：上面一片旗瓣，下面两片小瓣
      let q = p - o;
      let d0 = length(q * vec2f(1.0, 1.25)) - R;
      let d1 = min(length(q - vec2f(R * 0.4, R * 0.75)), length(q - vec2f(-R * 0.4, R * 0.75))) - R * 0.55;
      let d = min(d0, d1);
      if (d < 0.003) {
        let lit = 0.60 + 0.34 * r.w - 0.22 * smoothstep(-0.2, 1.0, q.y / R) + 0.12 * smoothstep(0.0, -1.0, q.y / R);
        let shade = 1.0 - 0.30 * smoothstep(-R * 0.35, 0.0, d);
        over(&ink, vec3f(lit * shade, 1.0, sat(0.15 + t * 0.75 + (r.z - 0.5) * 0.3)), cover(d));
      }
    }
  } else if (layer == 2) {
    for (var i = 0u; i < 5u; i++) {
      let r = rand4(i + 70u);
      let a = PI * 0.5 + (f32(i) - 2.0) * 0.42;
      over(&ink, wood, cover(seg(p, vec2f(0.5, 0.0), vec2f(0.5, 0.06) + vec2f(cos(a), sin(a)) * (0.45 + 0.25 * r.x), 0.008, 0.003)));
    }
    for (var i = 0u; i < 34u; i++) {
      let r = rand4(i + 1700u);
      let a = PI * 0.5 + (r.x - 0.5) * 2.5;
      let l = 0.10 + 0.72 * sqrt(r.y);
      let o = vec2f(0.5, 0.08) + vec2f(cos(a) * 0.62, sin(a)) * l;
      flower(&ink, p, clamp(o, vec2f(0.10), vec2f(0.90)), 0.062 + 0.030 * r.z, i);
    }
  } else {
    // 空枝：一根主枝，两侧之字形分叉，枝头挂冰珠
    for (var i = 0u; i < 9u; i++) {
      let r = rand4(i + 2300u);
      let t0 = f32(i) / 9.0; let t1 = f32(i + 1u) / 9.0;
      let a = vec2f(0.5 + 0.03 * sin(t0 * 9.0), t0 * 0.92);
      let b = vec2f(0.5 + 0.03 * sin(t1 * 9.0), t1 * 0.92);
      over(&ink, vec3f(0.75, 0.6, 0.5), cover(seg(p, a, b, 0.0105 * (1.1 - t0), 0.0105 * (1.1 - t1))));
      let side = select(-1.0, 1.0, (i & 1u) == 0u);
      let L = (0.34 - 0.20 * t0) * (0.8 + 0.4 * r.x);
      let e = b + vec2f(side * L * 0.80, L * 0.62);
      over(&ink, vec3f(0.80, 0.7, 0.5), cover(seg(p, b, e, 0.0070, 0.0040)));
      for (var k = 1u; k < 4u; k++) {
        let m = mix(b, e, f32(k) / 3.6);
        let s2 = select(-1.0, 1.0, (k & 1u) == 0u);
        let f = m + vec2f(side * 0.35 + s2 * 0.35, 0.75 - s2 * side * 0.4) * L * 0.32;
        over(&ink, vec3f(0.85, 0.8, 0.5), cover(seg(p, m, f, 0.0050, 0.0032)));
        over(&ink, vec3f(1.0, 1.0, r.y), cover(length(p - f) - 0.0130));
      }
      over(&ink, vec3f(1.0, 1.0, r.z), cover(length(p - e) - 0.016));
    }
  }
  return vec4f(ink.rgb, ink.a);
}`,jn=`
@group(0) @binding(0) var src: texture_2d<f32>;
@fragment fn fs(s: Screen) -> @location(0) vec4f {
  let b = vec2i(s.pos.xy) * 2;
  var c = vec3f(0.0); var w = 0.0; var a = 0.0;
  for (var i = 0; i < 4; i++) {
    let t = textureLoad(src, b + vec2i(i & 1, i >> 1), 0);
    c += t.rgb * (t.a + 0.001); w += t.a + 0.001; a += t.a;
  }
  // 缩小后略微抬高覆盖，远处的树冠才不会越来越稀
  return vec4f(c / w, sat(a * 0.25 * 1.08));
}`;function Zn(n){const e=n.device.createTexture({size:[Ht,Ht,4],format:"rgba8unorm",mipLevelCount:ln,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),t=n.screen($n,["rgba8unorm"]),s=n.screen(jn,["rgba8unorm"]),r=n.device.createCommandEncoder(),o=(a,c)=>e.createView({dimension:"2d",baseArrayLayer:a,arrayLayerCount:1,baseMipLevel:c,mipLevelCount:1});for(let a=0;a<4;a++){const c=n.uniform(4).v(0,a);c.push();for(let p=0;p<ln;p++){const d=r.beginRenderPass({colorAttachments:[{view:o(a,p),loadOp:"clear",storeOp:"store"}]}),z=p===0?t:s;d.setPipeline(z),d.setBindGroup(0,p===0?n.bind(z,0,[c]):n.bind(z,0,[o(a,p-1)])),d.draw(3),d.end()}}return n.device.queue.submit([r.finish()]),e}const ht=[{name:"紫藤",hint:"清晨，花穗垂进光里",sunCol:[5.2,4.3,3.4],through:1,shaft:[.2,.36,.62],haze:.026,air:[.014,.034,.066],g:.6,ambUp:[.16,.2,.32],ambLow:[.03,.04,.075],skyTop:[.26,.27,.42],skyLow:[.07,.13,.24],skyGlow:[.95,.66,.5],stars:0,aurora:0,disc:1,bark:[.16,.14,.18],mote:[1.5,1.25,.95],leaves:{a:[.07,.2,.15],b:[.2,.3,.2],layer:0,keep:.8},trails:{a:[.36,.16,.72],b:[.8,.5,.95],layer:1,keep:1},feather:.5,look:{exposure:.84,saturation:1.12,cool:[.92,.98,1.14],warm:[1.05,.99,.94],toe:[.006,.008,.02],crush:.09}},{name:"樱暮",hint:"黄昏，落瓣如雨",sunCol:[5.4,3.5,2.5],through:.95,shaft:[.62,.34,.2],haze:.024,air:[.022,.018,.05],g:.6,ambUp:[.14,.13,.27],ambLow:[.035,.025,.065],skyTop:[.3,.24,.42],skyLow:[.13,.09,.24],skyGlow:[1.15,.6,.27],stars:0,aurora:0,disc:1,bark:[.17,.11,.12],mote:[1.25,.72,.78],leaves:{a:[.78,.26,.42],b:[.95,.74,.78],layer:2,keep:.86},trails:{a:[.85,.3,.42],b:[1,.7,.62],layer:1,keep:.75},feather:.55,look:{exposure:.86,saturation:1.08,cool:[1,.94,1.08],warm:[1.06,.99,.93],toe:[.018,.006,.016],crush:.07}},{name:"星霜",hint:"寒夜，枝上只剩光",sunCol:[1.7,2.2,3.2],through:.95,shaft:[.1,.24,.5],haze:.019,air:[.004,.013,.03],g:.6,ambUp:[.12,.19,.33],ambLow:[.03,.045,.09],skyTop:[.008,.016,.055],skyLow:[.01,.03,.075],skyGlow:[.12,.2,.34],stars:1,aurora:1,disc:.7,bark:[.17,.2,.27],mote:[1,1.2,1.5],leaves:{a:[.55,.72,.95],b:[.85,.9,1],layer:3,keep:.85},trails:{a:[.3,.42,1],b:[.75,.7,1],layer:1,keep:.34},feather:.42,look:{exposure:.92,saturation:1.12,cool:[.9,.98,1.14],warm:[.97,1,1.05],toe:[.004,.01,.024],crush:.03}}];function Kn(n,e,t){const s=(r,o)=>typeof r=="number"?X(r,o,t):Array.isArray(r)?r.map((a,c)=>s(a,o[c])):r&&typeof r=="object"?Object.fromEntries(Object.keys(r).map(a=>[a,s(r[a],o[a])])):r;return s(n,e)}const Xn=`// 光里的微粒：春天是金尘，暮色里是落瓣，寒夜是雪。位置是相位的函数，一圈循环后回到原处。
@group(1) @binding(0) var vol: texture_3d<f32>;
@group(1) @binding(1) var smp: sampler;
struct MO { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) petal: f32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> MO {
  let r = rand4(ii * 3u + 11u); let r2 = rand4(ii * 3u + 12u);
  let t = W.sunV.w; let L = W.sun.w;
  let kind = W.mote.w;
  let petal = smoothstep(0.0, 1.0, 1.0 - abs(kind - 1.0));
  let snow = sat(kind - 1.0);
  let H = 15.0;
  // 尘飘着，瓣与雪落着：下落的圈数取整，循环才接得上
  let falls = floor(1.0 + r2.x * 1.99);
  let fall = select(0.0, 1.0, kind > 0.02);
  var p = vec3f((r.x - 0.5) * 17.0, r.y * L, r.z * H);
  let w = TAU * t;
  p += vec3f(sin(w * floor(1.0 + r2.y * 3.0) + r2.z * TAU), sin(w * floor(1.0 + r2.z * 3.0) + r2.w * TAU), cos(w * floor(1.0 + r2.w * 2.0) + r2.y * TAU) * 0.6) * mix(0.22, 0.55, max(petal, snow));
  p.z -= falls * t * H * fall;
  p.z = p.z - floor(p.z / H) * H - 1.0 + F.eye.z * 0.0;
  let dy = p.y - F.eye.y + 1.0;
  p.y = F.eye.y - 1.0 + dy - floor(dy / L) * L;
  let v = p - F.eye.xyz;
  let dist = length(v);
  let away = dot(v, F.fwd.xyz);
  let dir = v / dist;
  let base = mix(mix(0.0032, 0.024, petal), 0.0075, snow) * (0.6 + 0.9 * r.w);
  let size = max(base, F.fwd.w * away * 0.9);
  let dim = base * base / (size * size);
  var quad = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
  let q = quad[vi % 6u];
  let ex = normalize(F.right.xyz); let ey = normalize(F.up.xyz);
  let a = r2.x * TAU + w * floor(2.0 + r2.y * 6.0) * sign(r2.z - 0.5);
  let tilt = mix(1.0, 0.25 + 0.75 * abs(sin(w * floor(3.0 + r2.w * 6.0) + r2.x * TAU)), petal);
  let ox = ex * cos(a) + ey * sin(a); let oy = (ey * cos(a) - ex * sin(a)) * tilt;
  let s = toSun(p);
  let sun = textureSampleLevel(vol, smp, s, 0.0);
  let c = dot(dir, W.sun.xyz);
  let glint = pow(0.5 + 0.5 * sin(w * floor(4.0 + r2.y * 14.0) + r2.z * TAU), 3.0);
  let phase = phaseHG(c, 0.6) * 4.0 * PI;
  var col = W.mote.rgb * (sun.r * (0.25 + phase) + 0.05);
  col *= mix(0.4 + 1.6 * glint, 0.8, max(petal, snow));
  let near = smoothstep(0.8, 2.2, away) * smoothstep(17.0, 12.0, away);
  var o: MO;
  o.pos = F.viewProj * vec4f(p + (ox * q.x + oy * q.y) * size, 1.0);
  if (near <= 0.0) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.uv = q; o.petal = petal;
  o.c = vec4f(col, dim * near);
  return o;
}
@fragment fn fs(v: MO) -> @location(0) vec4f {
  let l = length(v.uv);
  let dot0 = exp(-l * l * 3.5) * smoothstep(1.0, 0.7, l);
  // 花瓣：一头尖、一头带个小缺口的椭圆
  let q = v.uv; let w = 0.62 * sqrt(max(1.0 - q.y * q.y, 0.0)) * (0.75 + 0.25 * q.y);
  let notch = smoothstep(0.12, 0.0, abs(q.x)) * smoothstep(0.62, 0.95, q.y);
  let pet = smoothstep(0.08, -0.02, abs(q.x) - w) * (1.0 - notch);
  let a = mix(dot0, pet * 0.92, v.petal) * v.c.a;
  if (a < 0.003) { discard; }
  return vec4f(v.c.rgb * a * mix(1.0, 0.75 + 0.25 * q.y, v.petal), a * v.petal);
}
`,fn=`@group(0) @binding(2) var vol: texture_3d<f32>;
@group(0) @binding(3) var smp: sampler;
@group(0) @binding(4) var depthMS: texture_depth_multisampled_2d;
@group(0) @binding(5) var shafts: texture_2d<f32>;

/// 沿林子周期重复的三维雾团，绕一个小圆漂一圈，循环因此闭合
fn mist(p: vec3f) -> f32 {
  let t = W.sunV.w * TAU;
  let a = p.y / W.sun.w * TAU;
  let q = vec3f(cos(a) * 1.9, sin(a) * 1.9, p.x * 0.22) + vec3f(0.35 * cos(t), 0.35 * sin(t), p.z * 0.17 - 0.3 * cos(t));
  return vnoise(q * 1.15) * 0.65 + vnoise(q * 2.7 + 5.0) * 0.35;
}
@fragment fn march(v: Screen) -> @location(0) vec4f {
  let px = vec2i(v.pos.xy) * 2;
  let ray = viewRay(v.uv);
  let k = length(ray);
  let dir = ray / k;
  let seen = viewDepth(textureLoad(depthMS, min(px, vec2i(textureDimensions(depthMS)) - 1), 0)) * k;
  // 只走雾里的一段：眼前几米是清的，树冠以上没有雾
  let top = select(70.0, min(70.0, (30.0 - F.eye.z) / max(dir.z, 1e-3)), dir.z > 0.0);
  let t0 = 5.0;
  let t1 = min(seen, top);
  if (t1 <= t0) { return vec4f(0.0, 0.0, 0.0, 1.0); }
  const N = 34;
  let c = dot(dir, W.sun.xyz);
  let phase = phaseHG(c, W.air.w) * 0.82 + phaseHG(c, 0.15) * 0.18;
  let j = dither(v.pos.xy, 0.0);
  var light = vec3f(0.0); var T = 1.0;
  for (var i = 0; i < N; i++) {
    // 近处步子密一些
    let a = (f32(i) + j) / f32(N);
    let t = t0 + (t1 - t0) * a * (0.45 + 0.55 * a);
    let h = (t1 - t0) / f32(N) * (0.45 + 1.10 * a);
    let p = F.eye.xyz + dir * t;
    let s = toSun(p - swayAt(p.y, 17.0, 0.0) * W.ambUp.w);
    let L = textureSampleLevel(vol, smp, vec3f(s.xy, s.z), 0.0);
    let m = mix(1.0, mist(p) * 1.9, W.ambLow.w);
    let sigma = W.shaft.w * m * exp(-max(p.z - 3.0, 0.0) * 0.045) * smoothstep(t0, t0 + 5.0, t);
    light += T * sigma * h * (W.shaft.rgb * L.r * phase * 4.0 * PI + W.air.rgb * L.g);
    T *= exp(-sigma * h * 0.55);
  }
  return vec4f(light, T);
}
/// 放大回全分辨率：只采纳深度相近的格子，树干边上才不会有光晕
@fragment fn lay(v: Screen) -> @location(0) vec4f {
  let here = viewDepth(textureLoad(depthMS, vec2i(v.pos.xy), 0));
  let size = vec2i(textureDimensions(shafts));
  let full = vec2i(textureDimensions(depthMS));
  let base = vec2i(floor(v.pos.xy * 0.5 - 0.5));
  let f = fract(v.pos.xy * 0.5 - 0.5);
  var sum = vec4f(0.0); var w = 0.0;
  for (var y = -1; y <= 2; y++) {
    for (var x = -1; x <= 2; x++) {
      let q = clamp(base + vec2i(x, y), vec2i(0), size - 1);
      let z = viewDepth(textureLoad(depthMS, min(q * 2, full - 1), 0));
      let g = vec2f(f32(x), f32(y)) - f;
      let k = exp(-dot(g, g) * 0.55) * (exp(-abs(log(z / here)) * 14.0) + 1e-4);
      sum += textureLoad(shafts, q, 0) * k; w += k;
    }
  }
  return sum / w;
}
`,Yn=`/// 梦境的天：近太阳处是奶油与蜜桃色，往外沉到季节自己的颜色；夜里有星和一道极光
fn dreamSky(d: vec3f) -> vec3f {
  let c = dot(d, W.sun.xyz);
  let h = sat(d.z);
  var col = mix(W.skyLow.rgb, W.skyTop.rgb, pow(h, 0.7));
  let a = acos(clamp(c, -1.0, 1.0));
  // 高空的薄云，被太阳照透
  let q = d / max(d.z + 0.15, 0.05);
  let t = W.sunV.w * TAU;
  let cl = fbm(vec3f(q.xy * 1.7 + vec2f(cos(t), sin(t)) * 0.06, 2.0), 4);
  col *= 0.80 + 0.45 * smoothstep(0.35, 0.8, cl);
  col += W.skyGlow.rgb * (exp(-a * 4.2) * 1.25 + exp(-a * a * 90.0) * 3.0);
  col += W.skyGlow.rgb * smoothstep(0.035, 0.028, a) * 22.0 * W.skyGlow.w;
  if (W.skyTop.w > 0.01) {
    let g = q.xy * 34.0;
    let i = floor(g);
    let r = rand4(u32(i32(i.x) + 5000) * 7919u + u32(i32(i.y) + 5000) * 104729u);
    let s = length(fract(g) - 0.5 - (r.xy - 0.5) * 0.7);
    let tw = 0.7 + 0.3 * sin(t * floor(2.0 + r.w * 9.0) + r.z * TAU);
    col += vec3f(0.8, 0.9, 1.1) * smoothstep(0.085, 0.0, s) * step(0.78, r.z) * r.w * 3.5 * tw * W.skyTop.w;
    let band = q.y * 0.9 + 0.5 * fbm(vec3f(q.x * 1.2, sin(t) * 0.15, 4.0), 3) - 1.0;
    let ray = 0.55 + 0.45 * vnoise(vec3f(q.x * 9.0 + sin(t) * 0.4, 1.0, 3.0));
    col += mix(vec3f(0.10, 0.55, 0.42), vec3f(0.42, 0.20, 0.75), sat(band * 1.3 + 0.4)) * exp(-band * band * 5.0) * ray * 0.55 * W.skyLow.w;
  }
  return col;
}
@fragment fn skyFS(v: Screen) -> @location(0) vec4f { return vec4f(dreamSky(normalize(viewRay(v.uv))), 1.0); }
`,un=`// 太阳图的读取。第一张只存“沿这条光线最先遇到的叶子有多深”，第二张存从它往后四段距离以内累计遮了多少层。
@group(0) @binding(2) var sunFront: texture_depth_2d;
@group(0) @binding(3) var sunLayers: texture_2d<f32>;
const REACH = vec4f(0.35, 1.2, 3.2, 9.0);   // 米

fn layersBehind(uv: vec2f, z: f32) -> f32 {
  let size = vec2f(textureDimensions(sunFront));
  let at = clamp(vec2i(uv * size), vec2i(0), vec2i(size) - 1);
  let d = (z - textureLoad(sunFront, at, 0)) * W.mapB.x;
  if (d <= 0.02) { return 0.0; }
  let c = textureLoad(sunLayers, at, 0);
  if (d < REACH.x) { return c.x * d / REACH.x; }
  if (d < REACH.y) { return mix(c.x, c.y, (d - REACH.x) / (REACH.y - REACH.x)); }
  if (d < REACH.z) { return mix(c.y, c.z, (d - REACH.y) / (REACH.z - REACH.y)); }
  return mix(c.z, c.w, sat((d - REACH.z) / (REACH.w - REACH.z)));
}
/// 一处能分到多少阳光（四点柔化）
fn sunlight(p: vec3f, turn0: f32) -> f32 {
  let s = toSun(p - swayAt(p.y, 17.0, 0.0) * 0.7);
  if (s.z <= 0.0) { return 1.0; }
  var sum = 0.0;
  for (var i = 0; i < 4; i++) {
    let a = turn0 * TAU + f32(i) * 1.5708;
    let r = select(0.030, 0.012, (i & 1) == 0);
    sum += exp(-0.85 * layersBehind(s.xy + vec2f(cos(a) / (2.0 * W.mapA.x), sin(a) / (2.0 * W.mapA.z)) * r, s.z));
  }
  return sum * 0.25;
}
`,Qn={giant:{height:24,bare:.44,limbs:9,limbLen:7.6,boughs:8,twigs:7,cards:15,trails:1.7,size:.5,sway:.9},middle:{height:12.5,bare:.36,limbs:8,limbLen:4.2,boughs:6,twigs:6,cards:13,trails:1,size:.4,sway:.6},young:{height:5.4,bare:.22,limbs:9,limbLen:2.1,boughs:5,twigs:5,cards:10,trails:.25,size:.3,sway:.25}},Jn=.011**2;function e0(n,e){const t=new rt(e*7919+17),s=[],r=n.height,o=(u,q,P,g,A,N,j)=>{const O=[u];let B=u,W=C(q);const G=t.dir();for(let H=1;H<=g;H++){const Z=H/g,$=A*(.9-1.7*Z*Z);W=C(_(_(W,[0,0,$/g]),_(E(t.dir(),N),E(re(G,W),N*1.6/g)))),B=ye(B,W,P/g),O.push(B)}return{pts:O,kids:[],r:[],level:j}},a=({pts:u},q)=>{const P=u[q-1]??u[q],g=u[q+1]??u[q];return C(Q(g,P))},c=u=>{const q=n.cards;for(let g=0;g<q;g++){const A=X(.12,1,(g+t.u()*.6)/q)*(u.pts.length-1),N=Math.min(Math.floor(A),u.pts.length-2),j=ye(u.pts[N],Q(u.pts[N+1],u.pts[N]),A-N),O=a(u,N),B=E(C(re(O,[0,0,1])),g&1?1:-1),W=C(_(_(E(O,.7),E(B,g===q-1?.1:.95)),_([0,0,t.range(-.35,.3)],E(t.dir(),.35)))),G=C(_([0,0,1],E(t.dir(),.75))),H=C(Q(G,E(W,ge(G,W))));s.push({p:j,axis:W,nor:H,size:n.size*t.range(.75,1.25),kind:0,deep:0})}let P=n.trails*t.range(.4,1.6);for(;P>t.u();){P-=1;const g=1+Math.floor(t.u()*(u.pts.length-1)),A=u.pts[Math.min(g,u.pts.length-1)],N=1+Math.floor(t.u()*2.4),j=n.size*t.range(1.2,2);for(let O=0;O<N;O++){const B=C([t.range(-.1,.1),t.range(-.1,.1),-1]),W=t.u()*le,G=C(Q([Math.cos(W),Math.sin(W),0],E(B,ge([Math.cos(W),Math.sin(W),0],B))));s.push({p:[A[0]+t.range(-.04,.04),A[1]+t.range(-.04,.04),A[2]-O*j*.62],axis:B,nor:G,size:j*(1-.18*O),kind:1,deep:0})}}},p=16,d=o([0,0,0],[t.range(-.06,.06),t.range(-.06,.06),1],r*.86,p,.25,.035*n.sway*10/p+.02,0),z=2.39996,x=t.u()*le;for(let u=0;u<n.limbs;u++){const q=u/(n.limbs-1),P=X(n.bare/.86,.97,Math.pow(q,.8))*p,g=ne(Math.floor(P),1,p-1),A=ye(d.pts[g],Q(d.pts[g+1]??d.pts[g],d.pts[g]),P-g),N=x+u*z+t.range(-.3,.3),j=X(.42,1.15,q),O=n.limbLen*X(1,.5,q*q)*t.range(.85,1.12),B=o(A,[Math.cos(N),Math.sin(N),j],O,9,.85,.075,1);d.kids.push({at:g,b:B});for(let W=0;W<n.boughs;W++){const G=X(.3,1,(W+.5*t.u())/n.boughs),H=ne(Math.round(G*9),1,9),Z=a(B,H),$=je(rn(Z),Z,0),se=C(re(Z,[0,0,1])),oe=C(_(E(Z,.62),_(E(Math.abs(Z[2])>.95?$:se,W&1?.85:-.85),[0,0,t.range(-.1,.45)]))),ue=O*.42*X(1.1,.6,G)*t.range(.8,1.2),te=o(B.pts[H],oe,ue,6,.55,.11,2);B.kids.push({at:H,b:te});for(let ve=0;ve<n.twigs;ve++){const qe=X(.22,1,(ve+.5*t.u())/n.twigs),Ee=ne(Math.round(qe*6),1,6),Oe=a(te,Ee),_e=C(re(Oe,[0,0,1])),Lt=C(_(E(Oe,.6),_(E(_e,ve&1?.8:-.8),E(t.dir(),.35)))),J=o(te.pts[Ee],Lt,ue*.55*t.range(.7,1.2),4,.1,.13,3);te.kids.push({at:Ee,b:J}),c(J)}}}const M=u=>{const q=u.pts.length,P=new Array(q).fill(0);for(const A of u.kids)P[A.at]+=M(A.b);let g=Jn;for(let A=q-1;A>=0;A--){g+=P[A]*.52;const N=u.level===0?1+.75*Math.exp(-u.pts[A][2]/(r*.035)):1;u.r[A]=Math.sqrt(g)*N}return g};M(d);const m=[],i=u=>{m.push({b:u,thick:u.r[0]}),u.kids.forEach(q=>i(q.b))};i(d),m.sort((u,q)=>q.thick-u.thick);let S=0,b=0;const v=u=>u.b.level===0?14:u.b.level===1?8:u.b.level===2?5:3;for(const u of m){const q=v(u),P=u.b.pts.length;S+=(q+1)*P,b+=q*(P-1)*6}const w=new ArrayBuffer(S*32),T=new Float32Array(w),U=new Uint32Array(w),R=new Uint32Array(b);let f=0,l=0;const k=[0,0,0,0];for(const u of m){const q=v(u),{pts:P,r:g}=u.b,A=f;let N=rn(a(u.b,0)),j=0;for(let O=0;O<P.length;O++){const B=a(u.b,O);N=C(Q(N,E(B,ge(N,B))));const W=re(B,N);O&&(j+=Math.hypot(...Q(P[O],P[O-1])));for(let G=0;G<=q;G++){const H=G/q*le,Z=_(E(N,Math.cos(H)),E(W,Math.sin(H))),$=u.b.level===0?1+(.05+.22*Math.exp(-P[O][2]/1.1))*Math.sin(H*5+P[O][2]*.35):1,se=O===P.length-1?g[O]*.4:g[O]*$,oe=ye(P[O],Z,se);T.set([oe[0],oe[1],oe[2],g[O]],f*8),U[f*8+4]=nt(Z),T[f*8+5]=G/q,T[f*8+6]=j,T[f*8+7]=u.b.level,f++}}for(let O=0;O<P.length-1;O++)for(let B=0;B<q;B++){const W=A+O*(q+1)+B,G=W+q+1;R.set([W,W+1,G,G,W+1,G+1],l),l+=6}k[u.b.level]=l}for(let u=1;u<4;u++)k[u]=Math.max(k[u],k[u-1]);let y=0;for(const u of s)y=Math.max(y,Math.hypot(u.p[0],u.p[1]));const h=r*(n.bare+1)*.5,L=r*(1-n.bare)*.55;for(const u of s)u.deep=ne(1-Math.hypot(u.p[0]/y,u.p[1]/y,(u.p[2]-h)/L));for(let u=s.length-1;u>0;u--){const q=Math.floor(t.u()*(u+1));[s[u],s[q]]=[s[q],s[u]]}const F=new ArrayBuffer(s.length*32),I=new Float32Array(F),V=new Uint32Array(F);let D=0;return s.forEach((u,q)=>{I.set([...u.p,u.size],q*8),V[q*8+4]=nt(u.axis),V[q*8+5]=nt(u.nor),V[q*8+6]=Ze(t.u(),t.u(),t.u(),u.deep),I[q*8+7]=u.kind,D=Math.max(D,u.p[2])}),{barkVerts:w,barkIndex:R,barkCuts:k,cards:F,cardCount:s.length,radius:y+1,height:D+.6}}const t0=`// 树皮与花叶卡片。同一份顶点代码画三遍：画面、太阳图的“最先一层”、太阳图的“累计层数”。
struct Inst { pos: vec3f, yaw: f32, scale: f32, phase: f32, kind: f32, dist: f32 };
struct BarkV { pos: vec3f, r: f32, nor: u32, around: f32, along: f32, level: f32 };
struct Card { pos: vec3f, size: f32, axis: u32, nor: u32, rnd: u32, kind: f32 };
@group(1) @binding(0) var<storage, read> insts: array<Inst>;
@group(1) @binding(1) var<storage, read> barkV: array<BarkV>;
@group(1) @binding(2) var<storage, read> cardV: array<Card>;
@group(1) @binding(3) var atlas: texture_2d_array<f32>;
@group(1) @binding(4) var smp: sampler;
@group(1) @binding(5) var shy: texture_2d<f32>;
@group(1) @binding(6) var smpRepeat: sampler;
override SUNVIEW: bool = false;

fn yawed(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
fn project(p: vec3f) -> vec4f {
  if (SUNVIEW) {
    // 这里不折 y：各个副本各画各的
    return vec4f(p.x / W.mapA.x, (dot(p, W.sunV.xyz) - W.mapA.y) / W.mapA.z, (dot(p, -W.sun.xyz) - W.mapA.w) / W.mapB.x, 1.0);
  }
  return F.viewProj * vec4f(p, 1.0);
}

// ---------------- 树皮
struct BarkO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec3f };
@vertex fn barkVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> BarkO {
  let I = insts[ii]; let v = barkV[vi];
  let n = yawed(unpackDir(v.nor), I.yaw);
  // 细枝到远处慢慢收成一条线，下一级细节里就不再画它
  var thin = 1.0;
  if (v.level > 2.5) { thin = smoothstep(17.0, 12.0, I.dist); } else if (v.level > 1.5) { thin = smoothstep(36.0, 27.0, I.dist); }
  let c = yawed(v.pos, I.yaw) * I.scale - n * v.r * I.scale * (1.0 - select(thin, 1.0, SUNVIEW));
  let p = c + I.pos + swayAt(I.pos.y, c.z, I.phase);
  var o: BarkO;
  o.pos = project(p); o.p = p; o.n = n; o.uv = vec3f(v.around, v.along, v.r);
  return o;
}
@fragment fn barkFS(v: BarkO) -> @location(0) vec4f {
  var n = normalize(v.n);
  // 丝绸般竖向起伏的皮，带一点珠光
  let sides = max(round(v.uv.z * 40.0), 3.0);
  let q = vec3f(cos(v.uv.x * TAU) * sides * 0.5, sin(v.uv.x * TAU) * sides * 0.5, v.uv.y * 1.3);
  let f = fbm(q * vec3f(2.0, 2.0, 0.7), 3);
  let ring = smoothstep(0.62, 0.75, vnoise(vec3f(q.xy * 0.7, v.uv.y * 7.0)));
  let albedo = W.bark.rgb * (0.45 + 0.95 * f) * (1.0 - 0.35 * ring);
  n = normalize(n + (vec3f(vnoise(q * 3.0), vnoise(q * 3.0 + 7.0), vnoise(q * 3.0 + 13.0)) - 0.5) * 0.5);
  let e = normalize(F.eye.xyz - v.p);
  let s = sunlight(v.p + n * 0.05, dither(v.pos.xy, 0.0));
  let up = n.z * 0.5 + 0.5;
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, up) * mix(0.55, 1.0, sat(v.p.z / 16.0));
  let rim = pow(1.0 - sat(dot(n, e)), 4.0);
  let toSunCos = sat(dot(-e, W.sun.xyz));
  let c = albedo * (amb + W.sunCol.rgb * s * max(dot(n, W.sun.xyz), 0.0)) + W.sunCol.rgb * s * rim * 0.05 * (0.3 + toSunCos * 3.0) + amb * rim * 0.12;
  return vec4f(c, 1.0);
}
@fragment fn barkLayers(v: BarkO) -> @location(0) vec4f { return countLayers(v.pos, 7.0); }

// ---------------- 花叶
struct CardO {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) mat: vec4f,  // 层, 深, 随机, 季
  @location(4) @interpolate(flat) hue: vec2f,
};
@vertex fn cardVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> CardO {
  let I = insts[ii]; let id = vi / 6u; let c = cardV[id];
  var quad = array<vec2f, 6>(vec2f(-0.5, 0.0), vec2f(0.5, 0.0), vec2f(-0.5, 1.0), vec2f(-0.5, 1.0), vec2f(0.5, 0.0), vec2f(0.5, 1.0));
  let q = quad[vi % 6u];
  let r = unpack4x8unorm(c.rnd);
  let trail = c.kind > 0.5;
  let hub = yawed(c.pos, I.yaw) * I.scale;
  let w0 = hub + I.pos;
  let tree = fract(I.phase * 0.61803);

  // 季节：每张卡有自己的转折时刻，先缩到没有，再以新的样子长出来
  let order = 0.5 * r.x + 0.35 * tree + 0.15 * (1.0 - sat(w0.z / 24.0));
  let k = sat((W.mapB.w * 1.35 - order) / 0.35);
  let mood = i32(select(W.mapB.y, W.mapB.z, k > 0.5));
  let slot = mood * 4 + select(0, 2, trail);
  var size = c.size * I.scale * smoothstep(0.0, 1.0, abs(k * 2.0 - 1.0));
  size *= step(r.y, W.pal[slot + 1].w);

  // 树冠羞避：大树在彼此的边界和林道上空让出一条参差的光路
  let gap = textureSampleLevel(shy, smpRepeat, vec2f(w0.x / 64.0 + 0.5, w0.y / W.sun.w), 0.0);
  let ragged = 0.55 + 0.9 * r.z;
  if (I.kind < 0.5) { size *= smoothstep(0.35, 0.8, gap.r * 4.0 / ragged); }
  size *= smoothstep(0.6, 1.2, gap.g * 8.0 / ragged);
  // 飞鸟的航道
  size *= smoothstep(2.7, 3.6, length((vec2f(w0.x, w0.z) - vec2f(0.0, W.bird.z)) * vec2f(0.8, 1.0)) + r.z * 0.5);

  // 远处变稀，留下的变大
  if (SUNVIEW) { size *= 1.3; } else {
    let keep = mix(1.0, 0.30, smoothstep(13.0, 36.0, I.dist));
    let rank = f32(id) / f32(arrayLength(&cardV));
    size *= smoothstep(keep + 0.005, keep - 0.07, rank) / sqrt(mix(keep, 1.0, 0.25));
    size *= smoothstep(1.0, 0.82, I.dist / 64.0 + 0.16 * r.x);
  }
  // 风：绕挂点轻轻摆，一圈循环里摆整数次
  let t = W.sunV.w * TAU;
  let n0 = yawed(unpackDir(c.nor), I.yaw);
  var axis = yawed(unpackDir(c.axis), I.yaw);
  let beats = floor(3.0 + r.w * 0.0 + r.z * 7.0);
  let rock = sin(t * beats + r.x * TAU) * mix(0.16, 0.10, f32(trail)) * W.bark.w;
  axis = normalize(axis + cross(n0, axis) * rock + n0 * rock * 0.8 * sin(t * 2.0 + r.y * TAU));
  let side = normalize(cross(axis, n0));
  let nor = cross(side, axis);
  let aspect = select(1.0, 0.62, trail);
  // 小枝向叶尖微微下弯
  let droop = nor * -0.12 * q.y * q.y * f32(!trail);
  let p = w0 + swayAt(I.pos.y, w0.z, I.phase) + (side * q.x * aspect + axis * q.y + droop) * size;
  var o: CardO;
  o.pos = project(p);
  if (size < 0.004) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.p = p; o.n = nor; o.uv = vec2f(q.x + 0.5, q.y);
  o.mat = vec4f(W.pal[slot].w, r.w, r.y, f32(slot));
  o.hue = vec2f(r.z, tree);
  return o;
}
struct CardF { @location(0) c: vec4f };
@fragment fn cardFS(v: CardO, @builtin(front_facing) front: bool) -> CardF {
  let t = textureSample(atlas, smp, v.uv, i32(v.mat.x));
  let a = sat((t.a - 0.45) / max(fwidth(t.a), 0.02) + 0.5);
  if (a < 0.02) { discard; }
  let slot = i32(v.mat.w);
  let hue = sat(t.b * 0.6 + v.hue.x * 0.35 + v.hue.y * 0.25 - 0.1);
  let petal = mix(W.pal[slot].rgb, W.pal[slot + 1].rgb, hue);
  let albedo = mix(W.bark.rgb * 0.8, petal, t.g) * t.r * 1.25;
  let e = normalize(F.eye.xyz - v.p);
  var n = normalize(v.n);
  if (dot(n, e) < 0.0) { n = -n; }
  let S = W.sun.xyz;
  let s = sunlight(v.p, dither(v.pos.xy, 0.0));
  let nl = dot(n, S);
  let open = mix(1.0, 0.28, v.mat.y * 1.1) * mix(0.55, 1.0, sat(v.p.z / 15.0));
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, n.z * 0.35 + 0.5) * open;
  // 透光：光从背面穿过花瓣，颜色加深一层；迎着太阳看最亮
  let through = petal * (petal * 0.65 + 0.35) * t.r * 1.35 * t.g;
  let ahead = pow(sat(dot(-e, S)), 5.0);
  let lit = albedo * max(nl, 0.0) + through * W.sunCol.w * (max(-nl, 0.0) * 0.8 + 0.22 + 0.9 * ahead);
  return CardF(vec4f(albedo * amb + W.sunCol.rgb * s * lit, a));
}

// ---------------- 太阳图
@fragment fn cardFront(v: CardO) {
  if (textureSample(atlas, smp, v.uv, i32(v.mat.x)).a < 0.5) { discard; }
}
fn countLayers(pos: vec4f, weight: f32) -> vec4f {
  let d = (pos.z - textureLoad(sunFront, vec2i(pos.xy), 0)) * W.mapB.x;
  return weight * step(vec4f(d), vec4f(0.35, 1.2, 3.2, 9.0) - vec4f(0.0)) + vec4f(0.0, 0.0, 0.0, weight * step(9.0, d));
}
@fragment fn cardLayers(v: CardO) -> @location(0) vec4f {
  if (textureSample(atlas, smp, v.uv, i32(v.mat.x)).a < 0.5) { discard; }
  return countLayers(v.pos, 1.0);
}
`,be=18,pn=4096,dn=2048,n0=32,vn=26,mt=[256,128,64],s0=16e3;function r0(n){const e=new rt(n),t=[],s=(a,c,p)=>{const d=Math.abs(c-p.y);return Math.hypot(a-p.x,Math.min(d,be-d))},r=(a,c,p,d=1)=>t.push({sp:a,x:c,y:p,yaw:e.u()*6.283,scale:d*e.range(.92,1.1),phase:e.u()*6.283});r(0,-5.4,4.2,1.04),r(1,5.9,10.5,1),r(2,-7.2,13.6,.96);const o=(a,c,p,d,z,x)=>{let M=0;for(let m=0;m<a&&M<4e3;M++){const i=e.sign()*X(p,d,e.u()),S=e.u()*be;t.some(b=>x(b)&&s(i,S,b)<z)||(r(c[m%c.length],i,S),m++)}};return o(8,[0,1,2],6,27,6.2,a=>a.sp<3),o(8,[3,4],6.2,22,4.2,()=>!0),o(16,[5,6],3.6,15,2.3,()=>!0),t}function o0(n,e){const r=new Uint8Array(49152),o=e.filter(c=>c.sp<3);for(let c=0;c<64;c++)for(let p=0;p<192;p++){const d=((p+.5)/192-.5)*64,z=(c+.5)/64*be;let x=1e9,M=1e9;for(const i of o)for(const S of[-be,0,be]){const b=Math.hypot(d-i.x,z-i.y-S);b<x?(M=x,x=b):b<M&&(M=b)}const m=Math.abs(d-.7*Math.sin(z/be*Math.PI*2));r[(c*192+p)*4]=ne((M-x)/2/4)*255,r[(c*192+p)*4+1]=ne(m/8)*255}const a=n.device.createTexture({size:[192,64],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return n.device.queue.writeTexture({texture:a},r,{bytesPerRow:768},[192,64]),a}async function a0(n,e){const t=+(Me.get("sun")??53)*Math.PI/180,s=[0,Math.cos(t),Math.sin(t)],r=new kn(n),o=new Mn(n,r,!1),a=n.uniform(108),c=()=>new Promise(J=>setTimeout(J)),p=[["giant",3],["giant",8],["giant",21],["middle",5],["middle",13],["young",2],["young",9]],d=[];for(const[J,me]of p){const fe=e0(Qn[J],me);d.push({tree:fe,kind:J==="giant"?0:J==="middle"?1:2,cards:n.storage(new Uint8Array(fe.cards)),bark:n.storage(new Uint8Array(fe.barkVerts)),index:n.index(fe.barkIndex)}),await c()}const z=r0(+(Me.get("seed")??7)),x=Zn(n),M=o0(n,z),m=C(re(s,[1,0,0]));let i=1e9,S=-1e9,b=1e9,v=-1e9;for(const J of[0,be])for(const me of[-1,vn]){const fe=ge([0,J,me],m),ze=-ge([0,J,me],s);i=Math.min(i,fe),S=Math.max(S,fe),b=Math.min(b,ze),v=Math.max(v,ze)}b-=1;const w=(S-i)/2+.2;a.v(0,...s,be).v(2,n0,(i+S)/2,w,b);const T=n.target(pn,dn,$e),U=n.target(pn,dn,xe),f=n.volume(...mt,"rgba8unorm").createView(),l=Xe+Sn,k=l+un+t0,y={SUNVIEW:1},h={bark:n.render({code:k,vs:"barkVS",fs:"barkFS",cull:"none"}),card:n.render({code:k,vs:"cardVS",fs:"cardFS",a2c:!0}),barkZ:n.render({code:k,vs:"barkVS",fs:null,samples:1,constants:y}),cardZ:n.render({code:k,vs:"cardVS",fs:"cardFront",targets:[],samples:1,constants:y}),barkN:n.render({code:k,vs:"barkVS",fs:"barkLayers",samples:1,depth:null,blend:Re,constants:y}),cardN:n.render({code:k,vs:"cardVS",fs:"cardLayers",samples:1,depth:null,blend:Re,constants:y}),sky:n.render({code:l+Yn,vs:"fullscreen",fs:"skyFS",depth:{write:!1,compare:"less-equal"}}),motes:n.render({code:l+Xn,depth:{write:!1,compare:"less"},blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}),bake:n.compute(l+un+Vn,"bake"),march:n.screen(l+fn,[xe],"march"),lay:n.screen(l+fn,[xe],"lay",{color:{srcFactor:"one",dstFactor:"src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}})},L=1200,F=new Float32Array(L*8),I=n.storage(F.byteLength),V=new Float32Array(z.length*6*8),D=n.storage(V.byteLength),u=r.u,q=T.createView(),P=U.createView(),g={0:u,1:a,2:q,3:P},A={bark:n.bind(h.bark,0,g),card:n.bind(h.card,0,g),barkZ:n.bind(h.barkZ,0,{0:u,1:a}),cardZ:n.bind(h.cardZ,0,{0:u,1:a}),barkN:n.bind(h.barkN,0,{0:u,1:a,2:q}),cardN:n.bind(h.cardN,0,{0:u,1:a,2:q}),sky:n.bind(h.sky,0,{0:u,1:a}),motes:n.bind(h.motes,0,{0:u,1:a}),bake:n.bind(h.bake,0,{1:a,2:q,3:P})},N=n.bind(h.motes,1,[f,n.linear]),j=n.bind(h.bake,1,[f]),O=x.createView({dimension:"2d-array"}),B=M.createView(),W=d.map(J=>{const me=(ze,pe)=>n.bind(ze,1,{0:pe,1:J.bark}),fe=(ze,pe)=>n.bind(ze,1,{0:pe,2:J.cards,5:B,6:n.linearRepeat,3:O,4:n.aniso});return{bark:me(h.bark,I),card:fe(h.card,I),barkZ:me(h.barkZ,D),cardZ:fe(h.cardZ,D),barkN:me(h.barkN,D),cardN:fe(h.cardN,D)}}),G=new Hn(n,u,a,f),H=Math.ceil(vn/Math.tan(t)/be)+1,Z=[];{let J=0;d.forEach((me,fe)=>{const ze=J;for(const pe of z)if(pe.sp===fe)for(let ee=-1;ee<=H&&J<z.length*6;ee++)V.set([pe.x,pe.y+ee*be,0,pe.yaw,pe.scale,pe.phase,d[fe].kind,0],J++*8);Z.push({sp:fe,first:ze,count:J-ze})}),n.write(D,V)}const $={time:0,play:!0,speed:1,mood:ne(+(Me.get("mood")??0),0,2.999),haze:1,shafts:1,sway:.7,mist:.75,wind:1,dust:1,feather:1,exposure:1,near:Me.has("bird")};let se=Math.floor($.mood),oe=Math.min(2,Math.ceil($.mood)),ue=$.mood-se,te=!1;ue===0&&(oe=se),e.choices(ht,J=>{J!==oe&&(se=ue>.5?oe:se,oe=J,ue=0,te=!0)})(ue>.5?oe:se),e.slider($,"haze","雾浓度",0,2.5,.01),e.slider($,"shafts","光束",0,2.5,.01),e.slider($,"mist","雾团",0,1,.01),e.slider($,"wind","风",0,2.5,.01),e.slider($,"dust","微粒",0,1,.01),e.slider($,"feather","羽毛透光",0,2.5,.01),e.slider($,"exposure","曝光",.3,2,.01),e.toggle($,"near","近看飞鸟"),e.toggle($,"play","播放");let qe=-1,Ee,Oe,_e;const Lt=J=>{const me=(ee,Ve,qt,Fe,Et,it,ct)=>{ee.setPipeline(Ve),ee.setBindGroup(0,Fe);for(const Se of Z){const Ye=d[Se.sp];ee.setBindGroup(1,W[Se.sp][it]),ee.setIndexBuffer(Ye.index,"uint32"),ee.drawIndexed(Ye.tree.barkCuts[2],Se.count,0,0,Se.first)}ee.setPipeline(qt),ee.setBindGroup(0,Et);for(const Se of Z)ee.setBindGroup(1,W[Se.sp][ct]),ee.draw(6*Math.floor(d[Se.sp].tree.cardCount*.62),Se.count,0,Se.first)},fe=J.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:q,depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});me(fe,h.barkZ,h.cardZ,A.barkZ,A.cardZ,"barkZ","cardZ"),fe.end();const ze=J.beginRenderPass({colorAttachments:[{view:P,loadOp:"clear",storeOp:"store"}]});me(ze,h.barkN,h.cardN,A.barkN,A.cardN,"barkN","cardN"),ze.end();const pe=J.beginComputePass();pe.setPipeline(h.bake),pe.setBindGroup(0,A.bake),pe.setBindGroup(1,j),pe.dispatchWorkgroups(mt[0]/4,mt[1]/4,mt[2]/4),pe.end()};return{loop:be,state:$,resize(J,me){if(!o.resize(J,me))return;Ee?.destroy(),Ee=n.target(J/2,me/2);const fe=o.depthMS.createView();Oe=n.bind(h.march,0,{0:u,1:a,2:f,3:n.linear,4:fe}),_e=n.bind(h.lay,0,{0:u,4:fe,5:Ee.createView()})},draw(J,me,fe,ze){const pe=Ne($.time,be)/be;te&&(ue+=fe/3.2,ue>=1&&(ue=0,se=oe,te=!1));const ee=Kn(ht[se],ht[oe],K(.1,.9,ue)),Ve=pe*Math.PI*2,qt=pe*be,Fe=[.32*Math.sin(Ve),qt,1.7+.05*Math.sin(Ve*2)],Et=o.w/o.h,it=K(.55,1.7,Et),ct=X(43,26.5,it),Se=(X(41,45,it)+1.2*Math.cos(Ve))*Math.PI/180,Ye=.045*Math.sin(Ve-.4),Pt=[Math.sin(Ye)*Math.cos(Se),Math.cos(Ye)*Math.cos(Se),Math.sin(Se)];G.pose(pe,Fe,s,[0,1,0],be);const Tn=$.near?G.at:[Fe[0]+Pt[0],Fe[1]+Pt[1],Fe[2]+Pt[2]];r.set(Fe,Tn,Math.tan(($.near?ct*.36:ct)*Math.PI/180),o.w,o.h,.25,120,$.time,ze);const Un=(Y,ae)=>{a.v(15+Y*4,...ae.leaves.a,ae.leaves.layer).v(16+Y*4,...ae.leaves.b,ae.leaves.keep),a.v(17+Y*4,...ae.trails.a,ae.trails.layer).v(18+Y*4,...ae.trails.b,ae.trails.keep)};ht.forEach((Y,ae)=>Un(ae,Y)),a.v(1,...m,pe).v(3,v-b,se,oe,ue),a.v(4,...ee.sunCol,ee.through),a.v(5,ee.shaft[0]*$.shafts,ee.shaft[1]*$.shafts,ee.shaft[2]*$.shafts,ee.haze*$.haze),a.v(6,...ee.air,ee.g).v(7,...ee.ambUp,$.sway).v(8,...ee.ambLow,$.mist),a.v(9,...ee.skyTop,ee.stars).v(10,...ee.skyLow,ee.aurora).v(11,...ee.skyGlow,ee.disc),a.v(12,...ee.bark,$.wind),a.v(13,...ee.mote,X(se,oe,K(.3,.7,ue))).v(14,G.at[0],G.at[1],G.at[2],ee.feather*$.feather),a.push();const nn=te?se+oe*10+ue*.99+1:se+oe*10+ue;nn!==qe&&(Lt(J),qe=nn);const sn=d.flatMap(()=>[[],[],[]]);for(const Y of z){const ae=d[Y.sp].tree,dt=d[Y.sp].kind===2?36:64;for(let ke=-1;ke<=4;ke++){const Qe=Y.y+ke*be,vt=Math.hypot(Y.x-Fe[0],Qe-Fe[1]);vt>dt||!r.sees([Y.x,Qe,ae.height*.5*Y.scale],Math.hypot(ae.radius,ae.height*.5)*Y.scale)||sn[Y.sp*3+(vt<17?0:vt<36?1:2)].push({s:Y,y:Qe,d:vt})}}let lt=0;const ft=[];sn.forEach((Y,ae)=>{if(!Y.length)return;Y.sort((ke,Qe)=>ke.d-Qe.d);const dt=lt;for(const ke of Y)lt<L&&F.set([ke.s.x,ke.y,0,ke.s.yaw,ke.s.scale,ke.s.phase,d[ke.s.sp].kind,d[ke.s.sp].kind===2?ke.d*1.7:ke.d],lt++*8);ft.push({sp:Math.floor(ae/3),lod:ae%3,first:dt,count:lt-dt,d:Y[0].d})}),ft.sort((Y,ae)=>Y.lod-ae.lod||Y.d-ae.d),n.write(I,F);const he=o.begin(J);G.draw(he),he.setPipeline(h.bark),he.setBindGroup(0,A.bark);for(const Y of ft){const ae=d[Y.sp];he.setBindGroup(1,W[Y.sp].bark),he.setIndexBuffer(ae.index,"uint32"),he.drawIndexed(ae.tree.barkCuts[3-Y.lod],Y.count,0,0,Y.first)}he.setPipeline(h.card),he.setBindGroup(0,A.card);for(const Y of ft){const ae=d[Y.sp].kind===2?1:[1,.86,.36][Y.lod];he.setBindGroup(1,W[Y.sp].card),he.draw(6*Math.floor(d[Y.sp].tree.cardCount*ae),Y.count,0,Y.first)}he.setPipeline(h.sky),he.setBindGroup(0,A.sky),he.draw(3),$.dust>0&&(he.setPipeline(h.motes),he.setBindGroup(0,A.motes),he.setBindGroup(1,N),he.draw(6,Math.floor(s0*$.dust))),he.end();const ut=J.beginRenderPass({colorAttachments:[{view:Ee.createView(),loadOp:"clear",storeOp:"store"}]});ut.setPipeline(h.march),ut.setBindGroup(0,Oe),ut.draw(3),ut.end();const pt=J.beginRenderPass({colorAttachments:[{view:o.hdr.createView(),loadOp:"load",storeOp:"store"}]});pt.setPipeline(h.lay),pt.setBindGroup(0,_e),pt.draw(3),pt.end(),o.look={...Jt(),bloom:.16,threshold:1.1,vignette:.34,grain:.016,contrast:1.12,...ee.look},o.look.exposure*=$.exposure,o.run(J,ze,me)}}}const i0=`// 萤火虫：飞、分格、投影、去噪。每个入口只用到其中一部分绑定。
struct Fly { p: vec3f, glow: f32, c: vec3f, seen: f32 };
struct Need {
  a: vec4f,        // 循环相位, 只数, 编织的比例, 亮度
  b: vec4f,        // 帧号, 投影 1 + 逐灯累加 2, 宽, 高（光照缓冲）
  prev: mat4x4f, prevEye: vec4f,
  lens: vec4f,     // 对焦距离, 无穷远弥散, 最大弥散, 光雾
};
struct Pick { id: u32, w: f32 };
const SIDE = 16u; const PICKS = 8u;
const BOX0 = vec3f(-0.44, -0.44, -0.24); const CELL = 0.055;
const LEAF_TINT = vec3f(0.22, 0.38, 0.08);

/// 单位照度：平方反比，夜里的潮气再吃掉一些
fn fall(d2: f32) -> f32 { return exp(-sqrt(d2) / 0.14) / max(d2, 6.4e-5); }

//#fly
@group(0) @binding(0) var<uniform> N: Need;
@group(0) @binding(1) var<storage, read> pts: array<vec4f>;
@group(0) @binding(2) var<storage, read> strands: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> flies: array<Fly>;
@group(0) @binding(4) var<uniform> F: Frame0;
struct Frame0 { viewProj: mat4x4f, eye: vec4f };

/// 沿枝条爬：绕着它转圈，t 为 0..1 的位置
fn along(id: u32, t: f32, turn: f32) -> vec3f {
  let s = strands[id];
  let x = t * f32(s.y - 2u); let k = u32(x);
  let a = pts[s.x + k]; let b = pts[s.x + k + 1u];
  let ax = normalize(b.xyz - a.xyz + vec3f(1e-7));
  let u = normalize(cross(ax, vec3f(0.23, 0.41, 0.88))); let v = cross(ax, u);
  return mix(a.xyz, b.xyz, x - f32(k)) + (u * cos(turn) + v * sin(turn)) * (a.w + 0.0030);
}
fn azimuth(p: vec3f) -> f32 { return atan2(p.y, p.x); }

@compute @workgroup_size(64) fn fly(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= u32(N.a.y)) { return; }
  let T = N.a.x; let r = rand4(i + 17u); let q = rand4(i + 9001u);
  var p: vec3f;
  if (r.x < N.a.z) {
    // 编织：六成时间在一根枝条上爬，其余时间随群飞一圈回到枝头
    let outer = q.x < 0.80;
    let id = select(2900u + u32(q.y * 3100.0), u32(q.y * 2890.0), outer);
    let flock = floor(q.z * 5.0) / 5.0 + 0.10 * q.w;
    let ph = fract(T + select(flock, r.y, r.z < 0.35));
    let from0 = 0.08 + 0.25 * r.w; let to0 = 0.60 + 0.35 * fract(r.w * 7.0);
    let turns = TAU * floor(2.0 + 5.0 * fract(r.y * 13.0));
    const STAY = 0.62;
    if (ph < STAY) {
      let k = ph / STAY; let e = k * k * (3.0 - 2.0 * k);
      p = along(id, mix(from0, to0, e), turns * e);
    } else {
      let k = (ph - STAY) / (1.0 - STAY);
      let A = along(id, to0, turns); let B = along(id, from0, 0.0);
      var gap = azimuth(B) - azimuth(A); gap -= TAU * floor(gap / TAU + 0.5);
      let az = azimuth(A) + (TAU + gap) * k;
      let tube = 0.018 + 0.040 * r.y; let roll = az * 3.0 + r.w * TAU + TAU * 2.0 * T;
      let R = 0.200 + 0.030 * (q.z - 0.5) + tube * cos(roll);
      let ring = vec3f(R * cos(az), R * sin(az), 0.072 + 0.030 * sin(az * 2.0 + q.z * 5.0) + tube * sin(roll));
      p = mix(mix(A, ring, smoothstep(0.0, 0.34, k)), B, smoothstep(0.66, 1.0, k));
    }
  } else {
    // 游荡：花叶丛上方，几条整数倍频率的正弦叠出来的闲逛
    let a = q.x * TAU; let d = 0.17 + 0.46 * sqrt(q.y);
    p = vec3f(cos(a) * d, sin(a) * d + 0.08, mix(0.0, 0.24, q.z * q.z) - 0.02 + 0.16 * d * d);
    let f = floor(vec3f(1.0, 1.0, 2.0) + 3.0 * vec3f(r.y, r.z, r.w));
    p += vec3f(sin(TAU * (f.x * T + r.z)), cos(TAU * (f.y * T + r.w)), 0.5 * sin(TAU * (f.z * T + r.y))) * 0.040;
    p += vec3f(sin(TAU * (f.z * 3.0 * T + r.y)), sin(TAU * (f.x * 4.0 * T + r.w)), cos(TAU * (f.y * 3.0 * T + r.z))) * 0.009;
  }
  // 一明一灭
  let beat = fract(T * floor(6.0 + 7.0 * q.w) + r.y * 5.0);
  let flash = smoothstep(0.0, 0.05, beat) * smoothstep(0.32, 0.13, beat);
  let near = smoothstep(0.07, 0.16, length(p - F.eye.xyz));
  var o: Fly;
  o.p = p; o.glow = (0.07 + flash) * N.a.w * near; o.seen = 1.0;
  o.c = mix(vec3f(0.70, 1.0, 0.20), vec3f(1.0, 0.70, 0.22), smoothstep(0.15, 0.80, fract(r.w * 31.0)));
  flies[i] = o;
}

//#grid
@group(0) @binding(0) var<uniform> N: Need;
@group(0) @binding(1) var<storage, read> flies: array<Fly>;
@group(0) @binding(2) var<storage, read_write> cells: array<Pick>;
/// 每格留 8 盏灯：按对这一格的贡献分层抽样。w 是抽中概率的倒数，拿它一乘，期望就等于全部灯加起来。
@compute @workgroup_size(4, 4, 4) fn grid(@builtin(global_invocation_id) g: vec3u) {
  let c = BOX0 + (vec3f(g) + 0.5) * CELL; let me = g.x + SIDE * (g.y + SIDE * g.z);
  let n = u32(N.a.y); var all = 0.0;
  for (var i = 0u; i < n; i++) { let f = flies[i]; let d = f.p - c; all += f.glow * fall(dot(d, d) + CELL * CELL * 0.35); }
  let u = rand1(me + u32(N.b.x) * 4099u);
  var k = 0u; var run = 0.0; let gap = all / f32(PICKS);
  for (var i = 0u; i < n && k < PICKS; i++) {
    let f = flies[i]; let d = f.p - c; let w = f.glow * fall(dot(d, d) + CELL * CELL * 0.35);
    run += w;
    while (k < PICKS && (f32(k) + u) * gap < run) { cells[me * PICKS + k] = Pick(i, gap / max(w, 1e-20)); k++; }
  }
  while (k < PICKS) { cells[me * PICKS + k] = Pick(0u, 0.0); k++; }
}

//#trace
struct Frame0 { viewProj: mat4x4f, eye: vec4f, right: vec4f, up: vec4f, fwd: vec4f, range: vec4f };
struct Prim { a: vec4f, b: vec4f, c: vec4f };
@group(0) @binding(0) var<uniform> N: Need;
@group(0) @binding(1) var<uniform> F: Frame0;
@group(0) @binding(2) var<storage, read> nodes: array<vec4f>;
@group(0) @binding(3) var<storage, read> prims: array<Prim>;
@group(0) @binding(4) var<storage, read> flies: array<Fly>;
@group(0) @binding(5) var<storage, read> cells: array<Pick>;
@group(0) @binding(6) var<storage, read> kept0: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> kept1: array<vec4f>;
@group(0) @binding(8) var surf: texture_2d<f32>;
@group(0) @binding(9) var surf0: texture_2d<f32>;
@group(0) @binding(10) var front0: texture_2d<f32>;
@group(0) @binding(11) var back0: texture_2d<f32>;
@group(0) @binding(12) var front1: texture_storage_2d<rgba16float, write>;
@group(0) @binding(13) var back1: texture_storage_2d<rgba16float, write>;

/// 影子射线：返回穿过几片叶子，被枝条挡住则为 -1
fn leavesBetween(o: vec3f, to: vec3f) -> f32 {
  let full = to - o; let L = length(full); let d = full / L; let far = L - 0.0022;
  if (far < 0.0016) { return 0.0; }
  let inv = 1.0 / select(d, vec3f(1e-9), abs(d) < vec3f(1e-9));
  var at = 0u; let end = u32(nodes[0].w); var crossed = 0.0;
  while (at < end) {
    let lo = nodes[at * 2u]; let hi = nodes[at * 2u + 1u];
    let t0 = (lo.xyz - o) * inv; let t1 = (hi.xyz - o) * inv;
    let n = max(max(min(t0.x, t1.x), min(t0.y, t1.y)), min(t0.z, t1.z));
    let f = min(min(max(t0.x, t1.x), max(t0.y, t1.y)), max(t0.z, t1.z));
    if (f < max(n, 0.0) || n > far) { at = u32(lo.w); continue; }
    if (hi.w >= 0.0) {
      let code = u32(hi.w); let first = code / 4u;
      for (var i = first; i < first + (code & 3u); i++) {
        let P = prims[i];
        if (P.b.w < 0.5) {
          // 胶囊：两条线段最近的距离
          let e = P.b.xyz; let w = o - P.a.xyz;
          let ee = dot(e, e); let de = dot(d, e); let dw = dot(d, w); let ew = dot(e, w);
          var s = clamp((ew - dw * de) / max(ee - de * de, 1e-12), 0.0, 1.0);
          let t = clamp(s * de - dw, 0.0, far);
          s = clamp((ew + t * de) / max(ee, 1e-12), 0.0, 1.0);
          let v = w + d * t - e * s;
          if (t > 0.0009 && dot(v, v) < P.a.w * P.a.w) { return -1.0; }
        } else {
          let h = cross(d, P.c.xyz); let det = dot(P.b.xyz, h);
          let k = 1.0 / select(det, 1e-12, abs(det) < 1e-12);
          let s = o - P.a.xyz; let u = dot(s, h) * k; let q = cross(s, P.b.xyz); let v = dot(d, q) * k;
          let t = dot(P.c.xyz, q) * k;
          if (u >= 0.0 && v >= 0.0 && u + v <= 1.0 && t > select(0.010, 0.0009, P.b.w > 1.5) && t < far) {
            if (P.b.w > 1.5) { return -1.0; }
            crossed += 1.0; if (crossed > 2.5) { return -1.0; }
          }
        }
      }
      at = u32(lo.w); continue;
    }
    at++;
  }
  return crossed;
}
struct Spot { p: vec3f, n: vec3f, leaf: f32 };
/// 不管遮挡时，这盏灯给这个点多少光（亮度）
fn worth(i: u32, s: Spot) -> f32 {
  let f = flies[i]; let v = f.p - s.p; let d2 = dot(v, v);
  let c = dot(s.n, v) / sqrt(max(d2, 1e-10));
  return f.glow * luma(f.c) * fall(d2) * (max(c, 0.0) + s.leaf * max(-c, 0.0));
}
fn shadow(i: u32, s: Spot) -> f32 {
  if ((u32(N.b.y) & 1u) == 0u) { return 0.0; }
  let to = flies[i].p; let side = select(-1.0, 1.0, dot(to - s.p, s.n) >= 0.0);
  return leavesBetween(s.p + s.n * side * 0.0009, to);
}
@compute @workgroup_size(8, 8) fn trace(@builtin(global_invocation_id) g: vec3u) {
  let size = vec2u(N.b.zw); if (any(g.xy >= size)) { return; }
  let px = vec2i(g.xy); let me = g.x + g.y * size.x; let S = textureLoad(surf, px, 0);
  if (S.x <= 0.0) { kept1[me] = vec4f(0.0); textureStore(front1, px, vec4f(0.0)); textureStore(back1, px, vec4f(0.0)); return; }
  let uv = (vec2f(px) + 0.5) / N.b.zw;
  let ray = normalize(F.fwd.xyz + F.right.xyz * (uv.x * 2.0 - 1.0) + F.up.xyz * (1.0 - uv.y * 2.0));
  let s = Spot(F.eye.xyz + ray * S.x, openNormal(S.y), S.z);
  let fr = u32(N.b.x); let r = rand4(me * 7u + fr * 3266489u);

  if (N.b.y > 1.5) {
    // 对照用的标准答案：所有灯挨个算，每盏一条射线
    var a = vec4f(0.0); var b = vec3f(0.0);
    for (var i = 0u; i < u32(N.a.y); i++) {
      if (worth(i, s) <= 0.0) { continue; }
      let k = shadow(i, s); if (k < 0.0) { continue; }
      let f = flies[i]; let v = f.p - s.p; let l = normalize(v); let c = dot(l, s.n);
      let e = f.glow * fall(dot(v, v)) * f.c * pow(LEAF_TINT, vec3f(k));
      a += vec4f(e * max(c, 0.0), luma(e) * pow(max(dot(normalize(l - ray), s.n), 0.0), 40.0) * step(0.0, c)); b += e * max(-c, 0.0);
    }
    kept1[me] = vec4f(0.0); textureStore(front1, px, a); textureStore(back1, px, vec4f(b, 9.0)); return;
  }

  // 上一帧这一点在哪儿：找得到就接着用它挑好的灯
  var old = vec4f(0.0); var seen0 = vec4f(0.0); var seen1 = vec4f(0.0); var known = false;
  let c0 = N.prev * vec4f(s.p, 1.0); let uv0 = vec2f(c0.x, -c0.y) / c0.w * 0.5 + 0.5;
  if (c0.w > 0.0 && all(uv0 > vec2f(0.0)) && all(uv0 < vec2f(1.0))) {
    let q = vec2i(uv0 * N.b.zw); let P = textureLoad(surf0, q, 0);
    let far0 = length(s.p - N.prevEye.xyz);
    if (P.x > 0.0 && abs(P.x - far0) < 0.004 + 0.006 * far0 && dot(openNormal(P.y), s.n) > 0.75) {
      known = true;
      old = kept0[u32(q.x) + u32(q.y) * size.x];
      seen0 = textureLoad(front0, q, 0); seen1 = textureLoad(back0, q, 0);
      old.z = min(old.z, 14.0);
      if (u32(old.x) >= u32(N.a.y)) { old = vec4f(0.0); }
    }
  }
  // 每帧只有一条射线：三回里两回验新来的，一回复查手里这盏
  let review = known && old.y > 0.0 && rand1(me * 5u + fr * 104729u) < 0.33;
  var pick = old;
  if (review) {
    let k = shadow(u32(old.x), s);
    if (k < 0.0) { pick.y = 0.0; pick.w = 0.0; } else { pick.w = k; }
  } else {
    let at = vec3u(clamp((s.p - BOX0) / CELL + r.xyz - 0.5, vec3f(0.0), vec3f(f32(SIDE) - 1.0)));
    let cell = at.x + SIDE * (at.y + SIDE * at.z);
    var sum = 0.0; var chosen = 0u; var its = 0.0; var u = r.w;
    for (var k = 0u; k < PICKS; k++) {
      let c = cells[cell * PICKS + k]; let v = worth(c.id, s); let w = v * c.w;
      if (w <= 0.0) { continue; }
      sum += w; let p = w / sum;
      if (u < p) { chosen = c.id; its = v; u = u / p; } else { u = (u - p) / max(1.0 - p, 1e-6); }
    }
    var fresh = vec4f(f32(chosen), 0.0, 1.0, 0.0);
    if (its > 0.0) {
      let k = shadow(chosen, s);
      if (k >= 0.0) { fresh.y = sum / its; fresh.w = k; }
    }
    // 新旧两盏按各自的份量竞争
    let a = worth(chosen, s) * pow(luma(LEAF_TINT), fresh.w); let b = worth(u32(old.x), s) * pow(luma(LEAF_TINT), old.w);
    let wa = a * fresh.y * fresh.z; let wb = b * old.y * old.z; let M = fresh.z + old.z;
    let takeNew = rand1(me * 13u + fr * 7919u + 5u) * (wa + wb) < wa;
    pick = select(old, fresh, takeNew);
    let v = select(b, a, takeNew);
    pick.y = select(0.0, (wa + wb) / max(v * M, 1e-20), v > 0.0); pick.z = M;
  }
  kept1[me] = pick;

  var f1 = vec4f(0.0); var b1 = vec4f(0.0);
  if (pick.y > 0.0) {
    let f = flies[u32(pick.x)]; let v = f.p - s.p; let d2 = dot(v, v); let l = normalize(v); let c = dot(l, s.n);
    let e = min(f.glow * fall(d2) * pick.y, 60.0) * f.c * pow(LEAF_TINT, vec3f(pick.w));
    let h = normalize(l - ray);
    f1 = vec4f(e * max(c, 0.0), luma(e) * pow(max(dot(h, s.n), 0.0), 40.0) * step(0.0, c));
    b1 = vec4f(e * max(-c, 0.0), 0.0);
  }
  let age = select(1.0, min(seen1.a + 1.0, 9.0), known);
  let k = 1.0 / age;
  textureStore(front1, px, mix(seen0, f1, k));
  textureStore(back1, px, vec4f(mix(seen1.rgb, b1.rgb, k), age));
}

//#smooth
struct Step { a: vec4f };
@group(0) @binding(0) var<uniform> K: Step;   // 步长
@group(0) @binding(1) var surf: texture_2d<f32>;
@group(0) @binding(2) var frontIn: texture_2d<f32>;
@group(0) @binding(3) var backIn: texture_2d<f32>;
@group(0) @binding(4) var frontOut: texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var backOut: texture_storage_2d<rgba16float, write>;
/// 带孔的双边平滑：只和同一片表面上、亮度相近的邻居平均
@compute @workgroup_size(8, 8) fn smoothen(@builtin(global_invocation_id) g: vec3u) {
  let size = vec2i(textureDimensions(surf)); let px = vec2i(g.xy);
  if (any(px >= size)) { return; }
  let S = textureLoad(surf, px, 0); let f0 = textureLoad(frontIn, px, 0); let b0 = textureLoad(backIn, px, 0);
  if (S.x <= 0.0) { textureStore(frontOut, px, f0); textureStore(backOut, px, b0); return; }
  let n = openNormal(S.y); let l0 = log2(luma(f0.rgb + b0.rgb) + 0.02);
  // 头一遍不看亮度，先把零星的黑点抹掉；历史越短也越放宽
  let edge = select(1.0 / (2.4 + 7.0 / b0.a), 0.0, K.a.x < 1.5);
  var f = f0; var b = b0.rgb; var w = 1.0; let step = i32(K.a.x);
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    if (x == 0 && y == 0) { continue; }
    let q = px + vec2i(x, y) * step; if (any(q < vec2i(0)) || any(q >= size)) { continue; }
    let P = textureLoad(surf, q, 0); if (P.x <= 0.0) { continue; }
    let fq = textureLoad(frontIn, q, 0); let bq = textureLoad(backIn, q, 0);
    let gap = abs(P.x - S.x) / (0.0025 * f32(step) + 0.002);
    let k = exp(-gap * gap - edge * abs(log2(luma(fq.rgb + bq.rgb) + 0.02) - l0)) * pow(max(dot(openNormal(P.y), n), 0.0), 6.0) * select(0.75, 0.5, x != 0 && y != 0);
    f += fq * k; b += bq.rgb * k; w += k;
  } }
  textureStore(frontOut, px, f / w); textureStore(backOut, px, vec4f(b / w, b0.a));
}

//#draw
@group(1) @binding(0) var<uniform> N: Need;
@group(1) @binding(1) var<storage, read> flies: array<Fly>;
@group(1) @binding(2) var depthMS: texture_depth_multisampled_2d;
struct Dot { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f, @location(2) @interpolate(flat) s: vec4f };
/// 虫子本身：在景深之后画，自己算弥散圆，能量摊薄在圆里
@vertex fn dotVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> Dot {
  let f = flies[i]; var o: Dot; o.pos = vec4f(2.0, 2.0, 2.0, 1.0);
  let c = F.viewProj * vec4f(f.p, 1.0); let z = c.w;
  if (z < 0.04) { return o; }
  let unit = F.fwd.w * z;                                   // 一个像素多大
  let body = 0.0012 / unit;
  let coc = min(abs(N.lens.y * (z - N.lens.x) / z), N.lens.z);
  let R = sqrt(body * body + coc * coc + 0.8);
  let halo = 0.016 / unit + coc;
  let k = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0))[vi];
  o.q = k * halo; o.pos = vec4f(c.xy / z + k * halo * 2.0 / vec2f(F.right.w, F.up.w), 0.5, 1.0);
  o.c = f.c * f.glow; o.s = vec4f(R, body * body / (R * R), halo, z);
  return o;
}
@fragment fn dotFS(v: Dot) -> @location(0) vec4f {
  // 挡住没有：在弥散圆里看几个深度
  let top = vec2i(vec2f(F.right.w, F.up.w)) - 1; let mid = v.pos.xy - v.q;
  var open = 0.0;
  for (var i = 0; i < 6; i++) {
    let a = f32(i) * 2.4; let p = vec2i(mid + vec2f(cos(a), sin(a)) * sqrt(f32(i) / 6.0) * v.s.x);
    open += step(v.s.w - 0.0015, viewDepth(textureLoad(depthMS, clamp(p, vec2i(0), top), 0)));
  }
  open /= 6.0;
  let r = length(v.q);
  let disc = smoothstep(v.s.x + 0.7, v.s.x - 0.7, r) * v.s.y * (0.8 + 0.4 * smoothstep(0.4, 1.0, r / v.s.x));
  let x = r / v.s.z; let mist = pow(max(1.0 - x, 0.0), 2.0) / (0.06 + x) * N.lens.w;
  return vec4f(v.c * (disc * 900.0 * open + mist * mix(0.35, 1.0, open)), 0.0);
}
`;class c0{constructor(e,t,s,r=!0){if(this.at=s,this.eye=t,this.base={eye:t,at:s},!r)return;e.style.cursor="grab",e.addEventListener("pointerdown",a=>{e.setPointerCapture(a.pointerId),this.touches.set(a.pointerId,[a.clientX,a.clientY]),this.pinch=0,e.style.cursor="grabbing"}),e.addEventListener("pointermove",a=>{const c=this.touches.get(a.pointerId);if(!c)return;const p=[a.clientX,a.clientY];if(this.touches.set(a.pointerId,p),this.touches.size===1)this.vy=(c[0]-p[0])*.005,this.vp=(p[1]-c[1])*.005,this.yaw+=this.vy,this.pitch+=this.vp;else{const[d,z]=[...this.touches.values()],x=Math.hypot(d[0]-z[0],d[1]-z[1]);this.pinch&&(this.zoom=ne(this.zoom*(this.pinch/x),.35,3)),this.pinch=x}});const o=a=>{this.touches.delete(a.pointerId),this.pinch=0,e.style.cursor="grab"};e.addEventListener("pointerup",o),e.addEventListener("pointercancel",o),e.addEventListener("wheel",a=>{a.preventDefault(),this.zoom=ne(this.zoom*Math.exp(a.deltaY*.0012),.35,3)},{passive:!1}),e.addEventListener("dblclick",()=>{this.yaw=this.pitch=this.vy=this.vp=0,this.zoom=1})}at;eye;base;yaw=0;pitch=0;zoom=1;vy=0;vp=0;touches=new Map;pinch=0;set(e,t){this.base={eye:e,at:t}}step(e){if(!this.touches.size){const p=Math.exp(-e*5);this.vy*=p,this.vp*=p,this.yaw+=this.vy,this.pitch+=this.vp}const t=Q(this.base.eye,this.base.at),s=Le(t),r=Math.atan2(t[1],t[0]),o=Math.asin(t[2]/s),a=ne(o+this.pitch,-.15,1.5);this.pitch=a-o;const c=r+this.yaw;this.at=this.base.at,this.eye=_(this.at,E([Math.cos(a)*Math.cos(c),Math.cos(a)*Math.sin(c),Math.sin(a)],s*this.zoom))}}const Ut=[[0,-.074],[.045,-.071],[.088,-.054],[.119,-.022],[.129,.012],[.122,.04],[.106,.054],[.09,.047],[.079,.022],[.062,-.004],[.034,-.0185],[0,-.022]],We=400,we=[],Ue=[0];{const n=t=>Ut[Math.max(0,Math.min(Ut.length-1,t))],e=Ut.length-1;for(let t=0;t<=We;t++){const s=t/We*e,r=Math.min(Math.floor(s),e-1),o=s-r,[a,c,p,d]=[n(r-1),n(r),n(r+1),n(r+2)],z=x=>.5*(2*c[x]+(p[x]-a[x])*o+(2*a[x]-5*c[x]+4*p[x]-d[x])*o*o+(3*c[x]-a[x]-3*p[x]+d[x])*o*o*o);we.push([Math.max(0,z(0)),z(1)]),t&&Ue.push(Ue[t-1]+Math.hypot(we[t][0]-we[t-1][0],we[t][1]-we[t-1][1]))}}const Mt=Ue[We],Ce=(()=>{let n=0,e=0;return we.forEach(([t,s],r)=>{s>we[n][1]&&(n=r),t>we[e][0]&&(e=r)}),{rim:Ue[n]/Mt,wide:Ue[e]/Mt}})();function $t(n){const e=ne(n)*Mt;let t=0,s=We;for(;s-t>1;){const M=t+s>>1;Ue[M]<=e?t=M:s=M}const r=ne((e-Ue[t])/Math.max(Ue[s]-Ue[t],1e-9)),o=we[t],a=we[s],c=we[Math.max(0,t-3)],p=we[Math.min(We,s+3)];let d=p[0]-c[0],z=p[1]-c[1];const x=Math.hypot(d,z);return d/=x,z/=x,[o[0]+(a[0]-o[0])*r,o[1]+(a[1]-o[1])*r,z,-d]}function jt(n,e){let t=1e9,s=!1;for(let a=0;a<We;a++){const[c,p]=we[a],[d,z]=we[a+1],x=d-c,M=z-p,m=n-c,i=e-p,S=ne((m*x+i*M)/Math.max(x*x+M*M,1e-12));t=Math.min(t,Math.hypot(m-x*S,i-M*S)),p>e!=z>e&&n<c+(e-p)/(z-p)*x&&(s=!s)}const[,r]=we[0],[,o]=we[We];return r>e!=o>e&&n<0&&(s=!s),s?-t:t}const ce={w:96,h:96,rho:.24,z0:-.16,z1:.16};function Ln(){const{w:n,h:e,rho:t,z0:s,z1:r}=ce,o=new Float32Array(n*e);for(let a=0;a<e;a++)for(let c=0;c<n;c++)o[a*n+c]=jt(c/(n-1)*t,s+(r-s)*a/(e-1));return o}const hn=`
fn nestCell(i: vec2i) -> f32 { let c = clamp(i, vec2i(0), vec2i(${ce.w-1}, ${ce.h-1})); return nestTable[c.y * ${ce.w} + c.x]; }
/// 到巢壁的有符号距离（米），里面为负
fn nestDistance(p: vec3f) -> f32 {
  let q0 = vec2f(length(p.xy) / ${ce.rho} * ${ce.w-1}.0, (p.z - (${ce.z0})) / ${(ce.z1-ce.z0).toFixed(4)} * ${ce.h-1}.0);
  let q = clamp(q0, vec2f(0.0), vec2f(${ce.w-1}.0, ${ce.h-1}.0));
  let i = vec2i(floor(q)); let f = q - floor(q);
  let a = mix(nestCell(i), nestCell(i + vec2i(1, 0)), f.x);
  let b = mix(nestCell(i + vec2i(0, 1)), nestCell(i + vec2i(1, 1)), f.x);
  return mix(a, b, f.y) + length(q0 - q) * ${(ce.rho/(ce.w-1)).toFixed(6)};
}`,l0=(n,e)=>.045*Math.sin(n*5.1+1.3)*Math.cos(e*4.3)+.035*Math.sin(n*11+e*7)+.02*Math.sin(n*23-e*19),It=(n,e)=>-.07+.2*K(.2,1,e)+.3*K(.22,.85,Math.abs(n))*K(-.3,.3,e)-.1*K(-.05,-.42,e)+l0(n,e)*K(.12,.45,Math.hypot(n,e));function f0(n){const e=new rt(n.seed),t=[],s=[],r=[],o=C(Q([0,0,.01],n.eye)),a=Le(Q([0,0,.01],n.eye)),c=(i,S)=>{if(n.nest&&jt(Math.hypot(i[0],i[1]),i[2])<S||n.nest&&Math.hypot(i[0],i[1])<.12&&i[2]>0)return!1;const b=Q(i,n.eye),v=ge(b,o);return v>0&&v<a&&Le(Q(b,E(o,v)))<.05+(n.nest?.115:.05)*v/a||v<.2&&Le(b)<.2?!1:n.clear(i)},p=(i,S,b,v,w,T)=>{!c(i,.006)||!c(ye(i,S,v*.75),w?.004:.001)||(t.push({p:i,axis:S,nor:b,size:v,flower:w}),s.push({open:T,curl:e.u(),rnd:Ze(e.u(),e.u(),e.u(),e.u())}))};for(let i=0;i<n.shoots;i++){const S=X(-.5,1.5,Math.pow(e.u(),1.25)),b=e.range(-1,1)*X(.62,1.75,K(-.5,1.6,S)),v=It(b,S)+e.range(-.16,.05)+(e.u()<.07?e.range(.03,.15):0),w=e.range(.24,.42),T=[e.g()*.33+b*.12,e.g()*.3-.08,1];let U=C(T),R=Q([b,S,v],E(U,w*.93));const f=9,l=e.range(.0011,.0022),k=Math.round(e.range(8,13));let y=0;const h=e.u()*le;for(let L=0;L<f;L++){U=C(_(U,_(E(e.dir(),.12),[0,0,-.015*L])));const F=ye(R,U,w/f);for(c(R,.003)&&c(F,.003)&&r.push(...R,l*(1-L/f*.75),...F,l*(1-(L+1)/f*.75));y<(L+1)/f*k;){const I=y/k,V=X(.18,1,I),D=ye(R,Q(F,R),e.u()),u=h+y*Math.PI+e.range(-.6,.6),q=C([Math.cos(u),Math.sin(u),0]),P=C(_(_(E(q,1),E(U,e.range(.1,.7))),[0,0,e.range(-.55,.15)])),g=C(_([0,.25,.85],E(e.dir(),.62))),A=C(Q(g,E(P,ge(g,P)))),N=It(D[0],D[1])-D[2];p(D,P,A,e.range(.036,.07)*X(1.12,.72,V),!1,ne(1-N/.26,.05,1)),y++}R=F}if(p(R,U,C(re(U,C([e.g(),e.g(),.1]))),e.range(.035,.055),!1,1),e.u()<n.flowers&&v>It(b,S)-.1){const L=3+Math.floor(e.u()*5);for(let F=0;F<L;F++){const I=C(_(U,E(e.dir(),1.1))),V=ye(R,I,e.range(.012,.032));r.push(...R,7e-4,...V,6e-4);const D=C(re(I,e.dir()));p(V,I,D,e.range(.011,.02),!0,1)}}}for(const i of n.perches){const S=e.u()*le;for(let b=0;b<14;b++){const v=w=>{const T=w/14-.72;return[i[0]+Math.cos(S)*T*.34,i[1]+Math.sin(S)*T*.34,i[2]-.0022-T*T*.4]};r.push(...v(b),.0024*(1.25-b/14),...v(b+1),.0024*(1.25-(b+1)/14))}}for(let i=0;n.nest&&i<11;i++){const S=i/11*le+e.range(-.2,.2);let b=[Math.cos(S)*.3,Math.sin(S)*.3,-.42],v=C([-Math.cos(S)*.5,-Math.sin(S)*.5,.9]);for(let w=0;w<14;w++){const T=C([b[0],b[1],.001]),U=jt(Math.hypot(b[0],b[1]),b[2]);v=C(_(v,_(E(e.dir(),.13),E(T,U<.03?.7:-.06))));const R=ye(b,v,.042),f=.0042*(1-w/18);if(c(b,.003)&&c(R,.003)&&r.push(...b,f,...R,f*.95),w>5&&e.u()<.8){const l=je(C(re(v,[0,0,1])),v,e.u()*le),k=C(_(l,E(v,.4))),y=C(_([0,.2,.9],E(e.dir(),.5)));p(b,k,C(Q(y,E(k,ge(y,k)))),e.range(.035,.06),!1,.8)}b=R}}const d=t.map((i,S)=>S).sort((i,S)=>+t[i].flower-+t[S].flower||Le(Q(t[i].p,n.eye))-Le(Q(t[S].p,n.eye))),z=new ArrayBuffer(t.length*32),x=new Float32Array(z),M=new Uint32Array(z);d.forEach((i,S)=>{const b=t[i],v=s[i];x.set([...b.p,b.size],S*8),M[S*8+4]=nt(b.axis),M[S*8+5]=nt(b.nor),M[S*8+6]=v.rnd,M[S*8+7]=Ze(v.open,v.curl,b.flower?1:0,0)});const m=t.filter(i=>i.flower).length;return{leaves:z,leafCount:t.length-m,flowerCount:m,stems:new Float32Array(r),stemCount:r.length/8,boxes:d.map(i=>t[i])}}const xt=`// 花叶丛：叶、花、小枝。叶子是真的网格（中脉对折、叶尖下垂），不用透明贴图。
struct Leaf { pos: vec3f, size: f32, axis: u32, nor: u32, rnd: u32, mat: u32 };   // mat: 开阔度, 弯曲, 种类, -
struct Stem { a: vec4f, b: vec4f };
@group(1) @binding(0) var<storage, read> leaves: array<Leaf>;
@group(1) @binding(1) var<storage, read> stems: array<Stem>;
override SUNVIEW: bool = false;

struct LO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) @interpolate(flat) mat: vec4f, @location(4) @interpolate(flat) rnd: vec4f, @location(5) rest: vec3f };

fn clip(p: vec3f) -> vec4f {
  if (SUNVIEW) { return vec4f(mapAt(p, E.leafMap, E.mapU.w), 1.0); }
  return F.viewProj * vec4f(p, 1.0);
}
/// 太阳图画的始终是没变形的灌木
fn seat(p: vec3f) -> vec3f { if (SUNVIEW) { return p; } return warp(p); }
fn breeze(p: vec3f, r: vec4f) -> vec3f {
  let t = E.sun.w * TAU;
  let k = smoothstep(0.17, 0.6, length(p.xy)) * E.ambLow.w;
  let g = p.y * 2.0 + p.x * 0.9;
  return vec3f(sin(t * 4.0 - g) + 0.4 * sin(t * 9.0 + r.x * 6.0 * FLUTTER), 0.5 * sin(t * 5.0 - g + 1.0), 0.35 * sin(t * 7.0 + r.y * 6.0 * FLUTTER)) * 0.0065 * k;
}
/// 叶面上一点。uv.x -1..1 横向，uv.y 0..1 沿叶
fn onLeaf(L: Leaf, r: vec4f, m: vec4f, uv: vec2f, size: f32) -> vec3f {
  let n = unpackDir(L.nor); var ax = unpackDir(L.axis);
  let t = E.sun.w * TAU;
  let flut = sin(t * floor(3.0 + r.z * 8.0) + r.w * TAU) * 0.10 * FLUTTER * E.ambLow.w * smoothstep(0.16, 0.5, length(L.pos.xy));
  ax = normalize(ax + n * flut);
  let sd = normalize(cross(ax, n)); let up = cross(sd, ax);
  if (m.z > 0.5) {
    // 花：uv.x 里藏着第几瓣（见顶点着色器），这里已经换算成 花瓣内坐标
    let petal = floor(uv.x * 0.25 + 0.5); let x = uv.x - petal * 4.0;
    let a = petal * TAU / 5.0 + r.x * TAU;
    let w = (0.10 + 0.46 * smoothstep(0.0, 0.62, uv.y)) * sqrt(max(1.0 - pow(uv.y, 5.0), 0.0));
    let out = sd * cos(a) + up * sin(a); let across = up * cos(a) - sd * sin(a);
    let cup = mix(0.25, 0.75, r.y);
    return L.pos + breeze(L.pos, r) + (out * uv.y * (1.0 - 0.25 * cup * uv.y) + across * x * w + ax * (cup * uv.y * uv.y + 0.10 * x * x * w)) * size;
  }
  let s = uv.y;
  let w = mix(0.27, 0.36, r.x) * pow(sin(PI * pow(s, 0.70)), 0.80) * (1.0 - 0.18 * s);
  let fold = mix(0.10, 0.55, r.y);
  let curl = mix(-0.05, 0.45, m.y);
  let wave = 0.045 * sin(s * 17.0 + r.z * 6.0) * abs(uv.x);
  return L.pos + breeze(L.pos, r) + (ax * s * (1.0 - curl * 0.25 * s) + sd * uv.x * w + up * (abs(uv.x) * w * fold - curl * s * s * 0.55 + wave)) * size;
}
const CROSSES = array<vec2f, 6>(vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, 1.0), vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0));

fn grownLeaf(ii: u32, uv: vec2f) -> LO {
  let L = leaves[ii]; let r = unpack4x8unorm(L.rnd); let m = unpack4x8unorm(L.mat);
  var size = L.size * roomFor(L.pos + unpackDir(L.axis) * L.size * 0.5);
  if (m.z > 0.5) { size *= E.leafB.w; }
  let e = 0.02;
  let p0 = onLeaf(L, r, m, uv, size);
  let sgn = select(1.0, -1.0, uv.x > 0.5);
  let p = seat(p0);
  let du = seat(onLeaf(L, r, m, uv + vec2f(e * sgn, 0.0), size)) - p;
  let dv = seat(onLeaf(L, r, m, uv + vec2f(0.0, select(e, -e, uv.y > 0.5)), size)) - p;
  var n = cross(du, dv) * sgn * select(1.0, -1.0, uv.y > 0.5);
  n = select(unpackDir(L.nor), normalize(n), dot(n, n) > 1e-18);
  var o: LO;
  o.pos = clip(p);
  if (size < 1e-4) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.p = p; o.n = n; o.uv = uv; o.mat = m; o.rnd = r; o.rest = p0;
  return o;
}
@vertex fn leafVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> LO {
  var c = CROSSES;                       // 2 × 6 格
  let cell = vi / 6u; let k = c[vi % 6u];
  return grownLeaf(ii, vec2f((f32(cell % 2u) + k.x) - 1.0, (f32(cell / 2u) + k.y) / 6.0));
}
@vertex fn flowerVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> LO {
  var c = CROSSES;                       // 五瓣，每瓣 2 × 6 格
  let cell = vi / 6u; let k = c[vi % 6u];
  let petal = f32(cell / 12u); let q = cell % 12u;
  return grownLeaf(ii, vec2f((f32(q % 2u) + k.x) - 1.0 + petal * 4.0, max((f32(q / 2u) + k.y) / 6.0, 0.02)));
}
struct Skin { albedo: vec3f, through: vec3f, gloss: f32 };
fn leafSkin(uv: vec2f, mat: vec4f, r: vec4f) -> Skin {
  var s: Skin;
  if (mat.z > 0.5) {
    let x = uv.x - floor(uv.x * 0.25 + 0.5) * 4.0;
    let vein = 0.92 + 0.08 * sin(x * 16.0 + uv.y * 3.0);
    let c = mix(E.bloomB.rgb, E.bloomA.rgb, sat(uv.y * 1.1 - 0.15 + 0.5 * (r.z - 0.5)));
    s.albedo = mix(vec3f(0.95, 0.75, 0.35), c, smoothstep(0.05, 0.22, uv.y)) * vein;
    s.through = s.albedo * 0.85; s.gloss = 0.15;
    return s;
  }
  // 侧脉自中脉斜出，脉间微微鼓起
  let k = abs(uv.x);
  let v = abs(fract(uv.y * 8.0 - k * 1.5) - 0.5) * 2.0;
  let vein = max(smoothstep(0.86, 1.0, v) * smoothstep(1.0, 0.5, k) * 0.6, smoothstep(0.07, 0.0, k));
  let hue = sat(r.w * 0.9 + 0.35 * uv.y * r.x - 0.12);
  let c = mix(E.leafA.rgb, E.leafB.rgb, hue * hue);
  s.albedo = c * (0.80 + 0.35 * r.z) * (1.0 + 0.35 * vein);
  s.through = mix(c * 1.15, E.leafB.rgb, 0.25) * (1.0 - 0.35 * vein) * (0.85 + 0.25 * v);
  s.gloss = 0.5;
  return s;
}
@fragment fn leafFS(v: LO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p);
  var n = normalize(v.n); if (dot(n, e) < 0.0) { n = -n; }
  let s = leafSkin(v.uv, v.mat, v.rnd);
  let S = E.sun.xyz;
  let sun = sunAt(v.rest, 0.004, 0.002) * E.sunCol.rgb;
  let open = v.mat.x * v.mat.x * 0.85 + 0.15;
  let nl = dot(n, S);
  let h = normalize(e + S);
  let gloss = pow(max(dot(n, h), 0.0), 34.0) * s.gloss * step(0.0, nl) * (0.25 + 2.0 * pow(1.0 - sat(dot(e, h)), 3.0));
  var c = s.albedo * (ambient(n) * open + sun * max(nl, 0.0) / PI) + sun * gloss;
  c += s.through * (sun * max(-nl, 0.0) * E.sunCol.w / PI + ambient(-n) * open * 0.35);
  c += pow(1.0 - sat(dot(n, e)), 4.0) * ambient(reflect(-e, n)) * 0.08 * open;
  c += extraLight(v.rest, v.p, n, s.albedo, s.through * 0.9, v.pos.xy);
  return vec4f(misted(c, v.p, F.eye.xyz), 1.0);
}

// ---------------- 小枝
struct SO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) rest: vec3f, @location(3) open: f32 };
@vertex fn stemVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> SO {
  var c = CROSSES;
  let cell = vi / 6u; let k = c[vi % 6u]; let s = stems[ii];
  let d = normalize(s.b.xyz - s.a.xyz);
  let x = normalize(cross(d, vec3f(0.31, 0.17, 0.93))); let y = cross(d, x);
  let a = (f32(cell) + k.x) / 5.0 * TAU;
  let n = x * cos(a) + y * sin(a);
  let q = mix(s.a, s.b, k.y);
  let rest = q.xyz + n * q.w * step(0.5, roomFor(q.xyz));
  let p = seat(rest + breeze(q.xyz, vec4f(0.3)));
  var o: SO; o.pos = clip(p); o.p = p; o.n = n; o.rest = rest; o.open = 0.45;
  return o;
}
@fragment fn stemFS(v: SO) -> @location(0) vec4f {
  let n = normalize(v.n);
  let albedo = vec3f(0.12, 0.075, 0.06) * (0.6 + 0.8 * vnoise(v.rest * 420.0));
  let sun = sunAt(v.rest, 0.006, 0.002) * E.sunCol.rgb;
  let c = albedo * (ambient(n) * v.open + sun * max(dot(n, E.sun.xyz), 0.0) / PI) + extraLight(v.rest, v.p, n, albedo, vec3f(0.0), v.pos.xy);
  return vec4f(misted(c, v.p, F.eye.xyz), 1.0);
}

// ---------------- 太阳图：先记最先一层，再数往后几层
fn tally(pos: vec4f, w: f32) -> vec4f {
  let d = (pos.z - textureLoad(leafFront, vec2i(pos.xy), 0)) * 2.0 * E.mapU.w;
  return vec4f(vec3f(w) * step(vec3f(d), vec3f(0.025, 0.09, 0.24)), w);
}
@fragment fn leafTally(v: LO) -> @location(0) vec4f { return tally(v.pos, select(1.0, 0.7, v.mat.z > 0.5)); }
@fragment fn stemTally(v: SO) -> @location(0) vec4f { return tally(v.pos, 3.0); }

// ---------------- 表面缓冲（萤火虫页用）：离眼睛多远、朝向、透不透光
@fragment fn leafSurface(v: LO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p); var n = normalize(v.n); if (dot(n, e) < 0.0) { n = -n; }
  return vec4f(length(F.eye.xyz - v.p), foldNormal(n), 0.55, 1.0);
}
@fragment fn stemSurface(v: SO) -> @location(0) vec4f { return vec4f(length(F.eye.xyz - v.p), foldNormal(normalize(v.n)), 0.0, 1.0); }
`,Bt=`// 鸟巢各页共用的环境：太阳、天光、雾、两张太阳图。页面自己的参数放在 E.page 里。
struct Env {
  sun: vec4f,       // 指向太阳；w = 循环相位 0..1
  sunCol: vec4f,    // w = 叶片透光
  ambUp: vec4f, ambLow: vec4f, ambSun: vec4f,   // w: 光斑强度 / 风 / 白昼 0..1
  leafMap: vec4f,   // 中心, 半径
  mapU: vec4f, mapV: vec4f,   // 光空间横纵轴；w = 深度半宽（叶图 / 巢图）
  nestMap: vec4f,   // 中心, 半径
  haze: vec4f,      // 雾色, 浓度
  leafA: vec4f, leafB: vec4f, bloomA: vec4f, bloomB: vec4f,  // w: 夜星 / 花的大小 / 巢天光 / 巢光泽
  page: array<vec4f, 16>,
};
@group(0) @binding(1) var<uniform> E: Env;

fn mapAt(p: vec3f, c: vec4f, half: f32) -> vec3f {
  let q = p - c.xyz;
  return vec3f(dot(q, E.mapU.xyz) / c.w, dot(q, E.mapV.xyz) / c.w, 0.5 - dot(q, E.sun.xyz) / (2.0 * half));
}
/// 远处的天：玫瑰金的雾、虚成一团的花树、绕太阳的放射光
fn farWood(d: vec3f) -> vec3f {
  let c = dot(d, E.sun.xyz);
  let a = acos(clamp(c, -1.0, 1.0));
  let day = E.ambSun.w;
  let flat0 = normalize(vec3f(d.xy, 0.0001));
  let az = atan2(d.x, d.y);
  let rise = d.z;
  var haze = mix(E.haze.rgb * 0.8, E.haze.rgb, smoothstep(-0.35, 0.1, rise));
  haze = mix(haze, E.ambUp.rgb * 1.6, smoothstep(0.35, 1.1, rise) * 0.8);
  haze += E.sunCol.rgb * (0.115 * exp(-a * 2.3) + 0.35 * exp(-a * a * 22.0));
  // 放射状的光与影：绕太阳的方位角上的噪声
  let s1 = normalize(cross(E.sun.xyz, vec3f(0.0, 0.0, 1.0))); let s2 = cross(s1, E.sun.xyz);
  let around = atan2(dot(d, s2), dot(d, s1));
  let ray = vnoise(vec3f(cos(around) * 5.0, sin(around) * 5.0, 3.0)) * 0.6 + vnoise(vec3f(cos(around) * 13.0, sin(around) * 13.0, 9.0)) * 0.4;
  haze *= mix(1.0, 0.55 + 0.9 * ray, exp(-a * 0.9) * 0.8);
  // 虚化的树影：两层，近的深一些
  for (var i = 0; i < 2; i++) {
    let k = f32(i);
    let q = vec3f(az * (3.2 + 2.6 * k) + k * 17.0, rise * (3.4 + 2.4 * k), 1.5 + k * 4.0);
    let crown = fbm(q, 4) + 0.16 - 0.42 * abs(rise - 0.10 + 0.12 * k) - 0.10 * smoothstep(0.55, 0.0, a);
    let m = smoothstep(0.44, 0.66, crown);
    let bl = vnoise(q * vec3f(3.1, 3.1, 1.0) + 21.0);
    let leaf = mix(E.leafA.rgb, mix(E.leafB.rgb, E.bloomA.rgb, 0.6), smoothstep(0.35, 0.8, bl));
    let glow = E.sunCol.rgb * leaf * (0.05 + 0.22 * exp(-a * 1.8)) + E.haze.rgb * 0.24;
    haze = mix(haze, glow, m * (0.50 + 0.2 * k));
  }
  // 地平线以下：灌木深处
  haze = mix(haze, E.haze.rgb * 0.10 + E.leafA.rgb * E.ambUp.rgb * 0.4, smoothstep(-0.34, -0.75, rise));
  return haze * mix(0.12, 1.0, day);
}
/// 雾里的光斑：远处树冠在这里漏下来的一片片太阳
fn dapple(p: vec3f) -> f32 {
  let q = vec2f(dot(p, E.mapU.xyz), dot(p, E.mapV.xyz));
  let n = fbm(vec3f(q * 3.1 + 4.0, 0.5), 3);
  return mix(1.0, smoothstep(0.36, 0.58, n) * 1.15, E.ambUp.w);
}
fn ambient(n: vec3f) -> vec3f {
  let s = normalize(vec3f(E.sun.xy, 0.25));
  let k = dot(n, s) * 0.5 + 0.5;
  return mix(E.ambLow.rgb, E.ambUp.rgb, n.z * 0.5 + 0.5) + E.ambSun.rgb * k * k;
}
/// 距离雾：巢这里是清的，往后渐渐化进去
fn misted(c: vec3f, p: vec3f, eye: vec3f) -> vec3f {
  let v = p - eye; let l = length(v);
  let g = max(l - 0.8, 0.0);
  let t = exp(-(g + g * g * 0.8) * E.haze.w);
  let d = v / l;
  let near = E.sunCol.rgb * 0.13 * exp(-acos(clamp(dot(d, E.sun.xyz), -1.0, 1.0)) * 1.7) + E.haze.rgb * 0.95;
  return mix(near * mix(0.12, 1.0, E.ambSun.w), c, t);
}
`,mn=`@group(0) @binding(2) var leafFront: texture_depth_2d;
@group(0) @binding(3) var leafLayers: texture_2d<f32>;
@group(0) @binding(4) var nestDepth: texture_depth_2d;
@group(0) @binding(5) var cmp: sampler_comparison;
const STEPS4 = vec4f(0.025, 0.09, 0.24, 0.6);

fn throughLeaves(p: vec3f, own: f32) -> vec3f {
  let m = mapAt(p, E.leafMap, E.mapU.w);
  if (any(abs(m.xy) > vec2f(0.995))) { return vec3f(1.0); }
  let size = vec2f(textureDimensions(leafFront));
  let at = vec2i(vec2f(m.x * 0.5 + 0.5, 0.5 - m.y * 0.5) * size);
  var n = 0.0;
  for (var i = 0; i < 4; i++) {
    let q = clamp(at + vec2i(i & 1, i >> 1), vec2i(0), vec2i(size) - 1);
    let d = (m.z - textureLoad(leafFront, q, 0)) * 2.0 * E.mapU.w - own;
    if (d <= 0.0) { continue; }
    let c = textureLoad(leafLayers, q, 0);
    if (d < STEPS4.x) { n += mix(0.0, c.x, d / STEPS4.x); }
    else if (d < STEPS4.y) { n += mix(c.x, c.y, (d - STEPS4.x) / (STEPS4.y - STEPS4.x)); }
    else if (d < STEPS4.z) { n += mix(c.y, c.z, (d - STEPS4.y) / (STEPS4.z - STEPS4.y)); }
    else { n += mix(c.z, c.w, sat((d - STEPS4.z) / (STEPS4.w - STEPS4.z))); }
  }
  n *= 0.25;
  return exp(-n * mix(vec3f(1.5), vec3f(2.4) * (1.05 - E.leafB.rgb), 0.45));   // 光穿过叶子会染上叶色
}
fn pastNest(p: vec3f, bias: f32) -> f32 {
  let m = mapAt(p, E.nestMap, E.mapV.w);
  if (any(abs(m.xy) > vec2f(0.99))) { return 1.0; }
  let uv = vec2f(m.x * 0.5 + 0.5, 0.5 - m.y * 0.5);
  let px = 1.0 / vec2f(textureDimensions(nestDepth));
  let z = m.z - bias / (2.0 * E.mapV.w);
  var s = 0.0;
  for (var i = 0; i < 5; i++) {
    let a = f32(i) * 2.4; let r = sqrt(f32(i)) * 1.3;
    s += textureSampleCompareLevel(nestDepth, cmp, uv + vec2f(cos(a), sin(a)) * r * px, z);
  }
  return s * 0.2;
}
fn sunAt(p: vec3f, own: f32, bias: f32) -> vec3f { return throughLeaves(p, own) * pastNest(p, bias) * dapple(p); }
`,Ot=`// 枝条。变形在计算着色器里一次做完，画面与阴影都只读变形后的点。
// 每一段是一张面向眼睛（或太阳）的窄条，片元里按圆柱还原法线。
@group(1) @binding(0) var<storage, read> pts: array<vec4f>;
@group(1) @binding(1) var<storage, read> tags: array<vec2u>;
@group(1) @binding(2) var<storage, read> strandInfo: array<vec4u>;
override SUNVIEW: bool = false;
struct SO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) x: vec3f, @location(2) u: f32, @location(3) @interpolate(flat) id: u32, @location(4) a: vec4f, @location(5) t: vec3f };

@vertex fn strandVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> SO {
  var o: SO;
  o.pos = vec4f(2.0, 2.0, 2.0, 1.0);
  let tag = tags[i].x;
  if ((tag >> 31u) == 1u) { return o; }
  let A = pts[i]; let B = pts[i + 1u];
  if (A.w <= 0.0 || B.w <= 0.0) { return o; }
  var c = array<vec2f, 6>(vec2f(-1.0, 0.0), vec2f(1.0, 0.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0));
  let k = c[vi];
  // 端点处的切线取前后两段的平均，相邻两段才接得严
  var t = B.xyz - A.xyz;
  if (dot(t, t) > 0.0012) { return o; }
  let id = tag & 0xfffffu;
  if (k.y < 0.5) { if (i > 0u && (tags[i - 1u].x & 0x800fffffu) == id) { let z = pts[i - 1u]; if (z.w > 0.0) { t = normalize(t) + normalize(A.xyz - z.xyz + 1e-7); } } }
  else if ((tags[i + 1u].x >> 31u) == 0u) { let z = pts[i + 2u]; if (z.w > 0.0) { t = normalize(t) + normalize(z.xyz - B.xyz + 1e-7); } }
  t = normalize(t);
  let q = mix(A, B, k.y);
  var toward = E.sun.xyz; var r = q.w;
  if (SUNVIEW) { r = max(r, E.nestMap.w / 2048.0 * 1.2); }
  else {
    toward = F.eye.xyz - q.xyz;
    r = max(r, F.fwd.w * dot(-toward, F.fwd.xyz) * 0.72);
    toward = normalize(toward);
  }
  let side = normalize(cross(t, toward));
  let p = q.xyz + side * k.x * r;
  if (SUNVIEW) { o.pos = vec4f(mapAt(p, E.nestMap, E.mapV.w), 1.0); } else { o.pos = F.viewProj * vec4f(p, 1.0); }
  o.p = p; o.x = side; o.u = k.x; o.id = id; o.t = t;
  o.a = mix(unpack4x8unorm(tags[i].y), unpack4x8unorm(tags[i + 1u].y), k.y);
  return o;
}
fn roundNormal(v: SO, e: vec3f) -> vec3f {
  let x = normalize(v.x); let u = clamp(v.u, -1.0, 1.0); let y = cross(x, v.t);
  return normalize(x * u + normalize(y * sign(dot(y, e))) * sqrt(max(1.0 - u * u, 0.0)));
}
fn hdrTone(id: u32) -> vec4f { let c = unpack4x8unorm(strandInfo[id].z); return vec4f(c.rgb * c.rgb, c.a); }
@fragment fn strandFS(v: SO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p);
  let n = roundNormal(v, e); let u = v.u;
  let tone = hdrTone(v.id);
  let far = sat(F.fwd.w * length(F.eye.xyz - v.p) * 900.0);
  let grain = mix(0.72 + 0.56 * vnoise(vec3f(dot(v.p, v.t) * 700.0, u * 2.0, tone.a * 90.0)), 1.0, far);
  let albedo = tone.rgb * grain;
  let S = E.sun.xyz;
  let open = mix(v.a.x, 0.8, E.page[15].x);
  let sun = sunAt(v.p + n * 0.0006, 0.004, 0.0009) * E.sunCol.rgb;
  let nl = dot(n, S);
  // 圆柱的高光是一整条带，逆光时最亮
  let ts = dot(normalize(v.t), S); let te = dot(normalize(v.t), e);
  let band = pow(sat(sqrt(max(1.0 - ts * ts, 0.0)) * sqrt(max(1.0 - te * te, 0.0)) - ts * te), 48.0);
  let graze = pow(sat(dot(-e, S) * 0.5 + 0.5), 2.0);
  var c = albedo * (ambient(n) * open * E.bloomA.w + sun * (max(nl, 0.0) * 0.85 + 0.12) / PI);
  c += sun * band * (0.018 + 0.10 * graze) * v.a.z * E.bloomB.w * (0.35 + 0.65 * sat(nl + 0.4));
  c += ambient(reflect(-e, n)) * pow(1.0 - sat(dot(n, e)), 3.0) * 0.10 * open;
  c += strandLight(v.p, n, albedo, v.id, v.a, v.pos.xy);
  return vec4f(c, 1.0);
}

// ---------------- 芯子
struct CO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) w: f32 };
@vertex fn coreVS(@builtin(vertex_index) vi: u32) -> CO {
  let q = pts[vi];
  var o: CO; o.p = q.xyz; o.w = q.w;
  if (SUNVIEW) { o.pos = vec4f(mapAt(q.xyz, E.nestMap, E.mapV.w), 1.0); } else { o.pos = F.viewProj * vec4f(q.xyz, 1.0); }
  return o;
}
@fragment fn coreFS(v: CO) -> @location(0) vec4f {
  let g = fract(sin(dot(floor(v.p * 900.0), vec3f(12.99, 78.23, 37.72))) * 43758.5);
  if (v.w < -0.5 + g * 0.45) { discard; }
  var n = normalize(cross(dpdx(v.p), dpdy(v.p)));
  let e = normalize(F.eye.xyz - v.p); if (dot(n, e) < 0.0) { n = -n; }
  let albedo = vec3f(0.050, 0.030, 0.019) * (0.5 + vnoise(v.p * 1300.0));
  let c = albedo * ambient(n) * 0.35 + strandLight(v.p, n, albedo, 0u, vec4f(0.3), v.pos.xy) * 0.6;
  return vec4f(c, 1.0);
}
@fragment fn coreZ(v: CO) { let g = fract(sin(dot(floor(v.p * 900.0), vec3f(12.99, 78.23, 37.72))) * 43758.5); if (v.w < -0.5 + g * 0.45) { discard; } }

@fragment fn strandSurface(v: SO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p);
  return vec4f(length(F.eye.xyz - v.p), foldNormal(roundNormal(v, e)), 0.0, 1.0);
}
@fragment fn coreSurface(v: CO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p); var n = normalize(cross(dpdx(v.p), dpdy(v.p))); if (dot(n, e) < 0.0) { n = -n; }
  return vec4f(length(F.eye.xyz - v.p), foldNormal(n), 0.0, 1.0);
}
`,Ct=[[[.115,.062,.034],3],[[.165,.1,.052],3],[[.072,.043,.027],2],[[.21,.135,.078],1.5],[[.15,.066,.032],2],[[.27,.185,.105],.9]],u0=[[[.41,.275,.125],2],[[.29,.185,.082],2],[[.53,.385,.185],1],[[.165,.095,.042],1.5]],xn=[[[.052,.031,.02],3],[[.09,.052,.03],3],[[.135,.082,.047],2],[[.27,.175,.083],.7]],qn={twig:{n:1420,len:[.13,.36],step:.0068,s:[.08,Ce.rim+.03],depth:[0,.011],weave:.004,tilt:.26,kink:.035,wander:.022,r:[4e-4,95e-5],taper:.45,stray:[.2,.01,.075],tones:Ct,gloss:.5},loose:{n:270,len:[.14,.42],step:.0072,s:[.14,Ce.rim+.05],depth:[-.015,-.003],weave:.006,tilt:.34,kink:.04,wander:.035,r:[45e-5,.001],taper:.45,stray:[.34,.03,.12],tones:Ct,gloss:.6},straw:{n:1210,len:[.14,.33],step:.0062,s:[.16,Ce.rim+.05],depth:[-.002,.007],weave:.0026,tilt:.24,kink:0,wander:.02,r:[22e-5,44e-5],taper:.6,stray:[.14,.01,.05],tones:u0,gloss:.9},lining:{n:3170,len:[.1,.28],step:.0058,s:[Ce.rim-.01,.93],depth:[-.0015,.004],weave:.0013,tilt:.14,kink:0,wander:.018,r:[16e-5,32e-5],taper:.3,stray:[0,0,0],tones:xn,gloss:.7},pad:{n:1580,len:[.05,.11],step:.0055,s:[.86,1],depth:[-.002,.0018],weave:.001,tilt:1.2,kink:0,wander:.05,r:[16e-5,32e-5],taper:.3,stray:[0,0,0],tones:xn,gloss:.7},across:{n:24,len:[.12,.24],step:.008,s:[Ce.rim,Ce.rim],depth:[0,0],weave:0,tilt:0,kink:0,wander:0,r:[7e-4,.0014],taper:.4,stray:[0,0,0],tones:Ct,gloss:.5}};Object.values(qn).reduce((n,e)=>n+e.n,0);const p0=(n,e,t)=>{const s=ne(e/ce.rho*(ce.w-1),0,ce.w-1.001),r=ne((t-ce.z0)/(ce.z1-ce.z0)*(ce.h-1),0,ce.h-1.001),o=Math.floor(s),a=Math.floor(r),c=a*ce.w+o;return X(X(n[c],n[c+1],s-o),X(n[c+ce.w],n[c+ce.w+1],s-o),r-a)},d0=(n,e)=>.0042*Math.sin(n*2+.7)*Math.sin(e*5)+.0034*Math.sin(n*3-1.1+e*6)+.0018*Math.sin(n*7+e*19)+.0011*Math.sin(n*13-e*31),Rt=(n,e,t)=>{const[s,r,o,a]=$t(e),c=d0(n,e)-t,p=s+o*c;return[p*Math.cos(n),p*Math.sin(n)*.97,r+a*c+.0035*Math.sin(n*3+1)*ne(r/.05)]};function En(n=24){const e=new rt(n),t=Ln(),s=[],r=[],o=[],a=[];let c=0;const p=(m,i,S)=>{const b=i.r[0]*.7;let v=[0,0,0];const w=s.length/4,T=i.tones.reduce((h,L)=>h+L[1],0);let U=e.u()*T,R=i.tones[0][0];for(const[h,L]of i.tones){if(U<L){R=h;break}U-=L}const f=e.range(.75,1.28),l=e.range(...i.r)*(S===0&&e.u()<.08?1.7:1);let k=0;m.forEach((h,L)=>{v=_(E(v,.8),E(e.dir(),b));const F=_(h,v),I=L/(m.length-1),V=l*(1-i.taper*I)*(L===m.length-1?.6:1);L&&(k+=Math.hypot(...Q(F,s.slice(-4,-1)))),s.push(F[0],F[1],F[2],V);const D=Math.hypot(F[0],F[1]),u=p0(t,D,F[2]),q=D<.095&&F[2]<.045?ne((.045-F[2])/.07):0,P=ne((-.02-F[2])/.06)*.35,g=X(.2,1,ne(1+u/.0075))*(1-.62*q)*(1-P);r.push((c|(L===m.length-1?2147483648:0))>>>0,Ze(g,e.u(),i.gloss,S/8))});const y=R.map(h=>Math.sqrt(ne(h*f)));o.push(w,m.length,Ze(y[0],y[1],y[2],e.u()),S),a.push(k),c++};Object.entries(qn).forEach(([m,i],S)=>{for(let b=0;b<i.n;b++){if(m==="across"){const P=e.u()*le,g=P+e.sign()*e.range(.6,1.7),A=[Math.cos(P)*e.range(.085,.125),Math.sin(P)*e.range(.085,.125),.053+e.u()*.006],N=[Math.cos(g)*e.range(.085,.125),Math.sin(g)*e.range(.085,.125),.053+e.u()*.006],j=[];for(let O=0;O<=16;O++){const B=X(-.2,1.2,O/16);j.push(_(_(A,E(Q(N,A),B)),[0,0,.006*Math.sin(Math.PI*ne(B))]))}p(j,i,S);continue}const v=e.range(...i.len),w=Math.max(6,Math.round(v/i.step));let T=e.u()*le,U=e.range(...i.s),R=e.g()*i.tilt;const f=e.sign(),l=e.range(...i.depth),k=e.range(.035,.1),y=e.u()*le;let h=0;const L=[],F=m==="pad"?e.u()*le:0;let I=[Math.cos(T)*.045*Math.sqrt(e.u()),Math.sin(T)*.045*Math.sqrt(e.u()),0],V=F;for(let P=0;P<w;P++){const g=l+i.weave*Math.sin(P*i.step*le/k+y);if(m==="pad"){V+=e.g()*.09,I=_(I,[Math.cos(V)*i.step,Math.sin(V)*i.step,0]);const N=Math.min(Math.hypot(I[0],I[1]),.075),j=Math.atan2(I[1],I[0]);let O=1;for(;O>Ce.rim+.05&&$t(O)[0]<N;)O-=.012;L.push(Rt(j,O,g));continue}L.push(Rt(T,U,g)),e.u()<i.kink&&(R+=e.g()*.3),h=h*.9+e.g()*i.wander,R=ne(R*.985+h,-1.1,1.1);const A=Math.max($t(U)[0],.028);T+=f*Math.cos(R)*i.step/A,U+=Math.sin(R)*i.step/Mt,(U<i.s[0]||U>i.s[1])&&(R=-R*.6,U=ne(U,i.s[0],i.s[1]))}const[D,u,q]=i.stray;for(const P of[0,1]){if(e.u()>=D)continue;const g=L.length,A=P?L[g-1]:L[0],N=P?L[g-3]:L[2],j=C([A[0],A[1],A[2]>.03?.09:.01]);let O=C(_(C(Q(A,N)),E(j,e.range(-.05,.3)))),B=A;const W=Math.round((u+(q-u)*e.u()**1.6)/i.step);for(let G=0;G<W;G++)O=C(_(O,[0,0,-.012])),B=ye(B,O,i.step),P?L.push(B):L.unshift(B)}p(L,i,S)}});const d=s.length/4,z=56,x=96,M=[];for(let m=0;m<=z;m++)for(let i=0;i<x;i++){const S=Rt(i/x*le,m/z,.0095);if(s.push(...S,0),r.push(1073741824,Ze(.25,0,0,1)),m<z){const b=m*x+i,v=m*x+(i+1)%x;M.push(b,v,b+x,b+x,v,v+x)}}return{points:new Float32Array(s),info:new Uint32Array(r),strands:new Uint32Array(o),lengths:new Float32Array(a),strandCount:c,strandPoints:d,coreIndex:new Uint32Array(M),coreCount:s.length/4-d}}const Nt={warp:"fn warp(p: vec3f) -> vec3f { return p; }",room:"fn roomFor(p: vec3f) -> f32 { return 1.0; }",sway:"const FLUTTER = 1.0;",light:`fn extraLight(rest: vec3f, p: vec3f, n: vec3f, albedo: vec3f, through: vec3f, px: vec2f) -> vec3f { return vec3f(0.0); }
fn strandLight(p: vec3f, n: vec3f, albedo: vec3f, id: u32, tag: vec4f, px: vec2f) -> vec3f { return vec3f(0.0); }`,sky:"fn stageSky(d: vec3f) -> vec3f { return farWood(d); }",deform:"fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f { return p; }"};class ot{constructor(e,t,s={}){this.g=e;const r={...Nt,...s.rules},o=s.eye??[0,-.42,.36],a=s.at??[0,.03,-.01];this.frame=new kn(e),this.post=new Mn(e,this.frame,!0),this.E=e.uniform(120),this.orbit=new c0(t.canvas,o,a,!s.still),this.table=e.storage(Ln()),this.geo=s.nest===!1?null:En(),this.bush=f0({seed:5,shoots:1750,eye:o,clear:()=>!0,flowers:.3,nest:s.nest!==!1,perches:[],...s.bush}),this.leaves=e.storage(new Uint8Array(this.bush.leaves)),this.stems=e.storage(this.bush.stems),this.fine={c:s.nestCentre??[0,0,.01],r:s.nestReach??.29,half:Math.max(1,(s.nestReach??.29)*2)},this.leafFront=e.target(2048,2048,$e),this.leafLayers=e.target(2048,2048,xe),this.nestDepth=e.target(2048,2048,$e);const c=e.target(4,4,$e),p=e.target(4,4,xe),d=this.L0=e.layout("uudtdcs","render"),z=e.layout("ss","render"),x=e.layout("sss","render");this.extraLayout=s.extra?e.layout(s.extra,"render"):null;const M=this.extraLayout?[this.extraLayout]:[],m=e.pipeLayout(d,z,...M),i=e.pipeLayout(d,x,...M),S=`@group(0) @binding(6) var<storage, read> nestTable: array<f32>;
${hn}`;this.code=[Xe,Bt,S,mn,r.sway,r.warp,r.room,r.light,r.sky].join(`
`);const b=this.code+xt,v=this.code+Ot,w=this.code+`
@fragment fn skyFS(v: Screen) -> @location(0) vec4f { return vec4f(stageSky(normalize(viewRay(v.uv))), 1.0); }`,U={samples:1,constants:{SUNVIEW:1}};if(this.P={leaf:e.render({code:b,vs:"leafVS",fs:"leafFS",layout:m}),flower:e.render({code:b,vs:"flowerVS",fs:"leafFS",layout:m}),stem:e.render({code:b,vs:"stemVS",fs:"stemFS",layout:m}),leafZ:e.render({code:b,vs:"leafVS",fs:null,layout:m,...U}),flowerZ:e.render({code:b,vs:"flowerVS",fs:null,layout:m,...U}),stemZ:e.render({code:b,vs:"stemVS",fs:null,layout:m,...U}),leafN:e.render({code:b,vs:"leafVS",fs:"leafTally",layout:m,depth:null,blend:Re,...U}),flowerN:e.render({code:b,vs:"flowerVS",fs:"leafTally",layout:m,depth:null,blend:Re,...U}),stemN:e.render({code:b,vs:"stemVS",fs:"stemTally",layout:m,depth:null,blend:Re,...U}),sky:e.render({code:w,vs:"fullscreen",fs:"skyFS",layout:e.pipeLayout(d),depth:{write:!1,compare:"less-equal"}}),strand:e.render({code:v,vs:"strandVS",fs:"strandFS",layout:i}),strandZ:e.render({code:v,vs:"strandVS",fs:null,layout:i,...U}),core:e.render({code:v,vs:"coreVS",fs:"coreFS",layout:i}),coreZ:e.render({code:v,vs:"coreVS",fs:"coreZ",targets:[],layout:i,...U})},s.surfaces){const f={samples:1,targets:["rgba32float"]},l=e.pipeLayout(d,z),k=e.pipeLayout(d,x),y=[Xe,Bt,S,mn,r.sway,r.warp,r.room,Nt.light,Nt.sky].join(`
`);this.PS={leaf:e.render({code:y+xt,vs:"leafVS",fs:"leafSurface",layout:l,...f}),flower:e.render({code:y+xt,vs:"flowerVS",fs:"leafSurface",layout:l,...f}),stem:e.render({code:y+xt,vs:"stemVS",fs:"stemSurface",layout:l,...f}),strand:e.render({code:y+Ot,vs:"strandVS",fs:"strandSurface",layout:k,...f}),core:e.render({code:y+Ot,vs:"coreVS",fs:"coreSurface",layout:k,...f})}}const R=(f,l,k)=>e.group(d,[this.frame.u,this.E,f.createView(),l.createView(),k.createView(),e.compare,this.table]);if(this.group0=R(this.leafFront,this.leafLayers,this.nestDepth),this.groupZ=R(c,p,c),this.groupN=R(this.leafFront,p,c),this.gBush=e.group(z,[this.leaves,this.stems]),this.geo){const f=this.geo;this.src=e.storage(f.points),this.tags=e.storage(f.info),this.strands=e.storage(f.strands),this.out=e.storage(f.points.byteLength+64),this.coreIndex=e.index(f.coreIndex.map(h=>h+f.strandPoints)),this.gStr=e.group(x,[this.out,this.tags,this.strands]);const l=e.layout("ssswuss","compute"),k=`${Bt.replace("@group(0) @binding(1)","@group(0) @binding(4)")}
@group(0) @binding(0) var<storage, read> src: array<vec4f>;
@group(0) @binding(1) var<storage, read> tags: array<vec2u>;
@group(0) @binding(2) var<storage, read> strandInfo: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> dst: array<vec4f>;
@group(0) @binding(5) var<storage, read> nestTable: array<f32>;
@group(0) @binding(6) var<storage, read> aux: array<vec4f>;
${hn}
${r.deform}
@compute @workgroup_size(256) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x + id.y * 65536u;
  if (i >= arrayLength(&src)) { return; }
  dst[i] = deform(i, src[i], tags[i]);
}`,y=e.compute(k,"main",e.pipeLayout(l));this.gDeform=e.group(l,[this.src,this.tags,this.strands,this.out,this.E,this.table,s.aux??e.storage(64)]),this.runDeform=h=>{const L=Math.ceil(f.points.length/4/256),F=h.beginComputePass();F.setPipeline(y),F.setBindGroup(0,this.gDeform),F.dispatchWorkgroups(Math.min(L,256),Math.ceil(L/256)),F.end()}}}g;frame;post;E;orbit;geo;bush;table;out;src;tags;strands;leaves;stems;L0;code;group0;extraGroup=null;extraLayout;light={sun:C([.19,.89,.41]),sunCol:[14.5,10.2,6.8],through:1.5,ambUp:[.44,.4,.6],ambLow:[.08,.07,.09],ambSun:[.85,.56,.46],haze:[.98,.68,.76],fog:.95,dapple:.72,wind:1,day:1,stars:0,flower:1,nestAmb:1.35,nestGloss:1.5};tint={leafA:[.05,.15,.1],leafB:[.42,.46,.2],bloomA:[.85,.5,.78],bloomB:[.98,.86,.8]};fstop=2.8;focusOn=[0,0,.01];warming=!1;nestMoved=!0;lightMoved=!0;P;PS=null;leafFront;leafLayers;nestDepth;gStr;gBush;gDeform;groupZ;groupN;coreIndex;wide={c:[0,.35,-.05],r:1.7,half:2.2};fine;drawExtra=null;before=null;after=null;runDeform=()=>{};resize(e,t){return this.post.resize(e,t)}page(e,t,s=0,r=0,o=0){this.E.v(14+e,t,s,r,o)}render(e,t,s,r,o,a){const{post:c,E:p,light:d,tint:z}=this;this.orbit.step(o);const{eye:x,at:M}=this.orbit,m=18/35,i=c.w>=c.h?m:m*c.h/c.w;this.frame.set(x,M,i,c.w,c.h,.03,60,s,a);const S=C(re(d.sun,Math.abs(d.sun[2])>.98?[0,1,0]:[0,0,1])),b=re(S,d.sun);if(p.v(0,...d.sun,r).v(1,...d.sunCol,d.through).v(2,...d.ambUp,d.dapple).v(3,...d.ambLow,d.wind).v(4,...d.ambSun,d.day),p.v(5,...this.wide.c,this.wide.r).v(6,...S,this.wide.half).v(7,...b,this.fine.half).v(8,...this.fine.c,this.fine.r),p.v(9,...d.haze,d.fog).v(10,...z.leafA,d.stars).v(11,...z.leafB,d.flower).v(12,...z.bloomA,d.nestAmb),p.v(13,...z.bloomB,d.nestGloss),p.push(),this.geo&&this.nestMoved&&this.runDeform(e),this.before?.(e),this.warming)return;const v=f=>this.extraGroup&&f.setBindGroup(2,this.extraGroup);if(this.lightMoved){const f=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:this.leafFront.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});f.setBindGroup(0,this.groupZ),v(f),this.drawBush(f,this.P.leafZ,this.P.flowerZ,this.P.stemZ),f.end();const l=e.beginRenderPass({colorAttachments:[{view:this.leafLayers.createView(),loadOp:"clear",storeOp:"store"}]});l.setBindGroup(0,this.groupN),v(l),this.drawBush(l,this.P.leafN,this.P.flowerN,this.P.stemN),l.end()}if(this.nestMoved||this.lightMoved){const f=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:this.nestDepth.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});this.geo&&(f.setBindGroup(0,this.groupZ),v(f),this.drawNest(f,this.P.strandZ,this.P.coreZ)),f.end()}this.nestMoved=this.lightMoved=!1;const w=c.begin(e);w.setBindGroup(0,this.group0),v(w),this.geo&&this.drawNest(w,this.P.strand,this.P.core),this.drawBush(w,this.P.leaf,this.P.flower,this.P.stem),this.drawExtra?.(w),w.setBindGroup(0,this.group0),w.setPipeline(this.P.sky),w.draw(3),w.end(),this.after?.(e);const T=Math.max(Le(Q(this.focusOn,x)),.1),R=.035/this.fstop*.035/(T-.035)/.036*Math.min(c.w,c.h)*.5;c.focus(T,R,Math.min(R*2.4,46)),c.run(e,a,t)}drawBush(e,t,s,r){const o=this.bush;e.setBindGroup(1,this.gBush),e.setPipeline(t),e.draw(72,o.leafCount),e.setPipeline(s),e.draw(360,o.flowerCount,0,o.leafCount),e.setPipeline(r),e.draw(30,o.stemCount)}surfaces(e,t,s){const r=this.PS,o=e.beginRenderPass({colorAttachments:[{view:t,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:s,depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:1}});o.setBindGroup(0,this.group0),this.geo&&this.drawNest(o,r.strand,r.core),this.drawBush(o,r.leaf,r.flower,r.stem),o.end()}drawNest(e,t,s){const r=this.geo;e.setBindGroup(1,this.gStr),e.setPipeline(t),e.draw(6,r.strandPoints),e.setPipeline(s),e.setIndexBuffer(this.coreIndex,"uint32"),e.drawIndexed(r.coreIndex.length)}}const at=()=>({...Jt(),exposure:1,contrast:1.12,bloom:.2,threshold:1,vignette:.32,white:[1.03,.98,.95],cool:[.96,.96,1.1],warm:[1.04,.99,.95],grain:.014,crush:.07,saturation:1.14}),kt=48,Ae=[0,0,.044],v0=.047,Wt=7,Pn=`
fn stageSky(d: vec3f) -> vec3f {
  let day = E.ambSun.w;
  var c = farWood(d);
  let g = luma(c);
  c = mix(g * vec3f(0.55, 0.72, 1.15), c, day);
  // 星：把方向切成小格，每格至多一颗，亮的少暗的多
  let q = d * 170.0; let i = vec3i(floor(q));
  let r = rand4((u32(i.x + 512) * 73856093u) ^ (u32(i.y + 512) * 19349663u) ^ (u32(i.z + 512) * 83492791u));
  let off = length(fract(q) - 0.5 - (r.xyz - 0.5) * 0.6);
  let tw = 0.75 + 0.25 * sin(E.sun.w * TAU * floor(5.0 + r.x * 22.0) + r.y * TAU);
  c += mix(vec3f(0.7, 0.85, 1.2), vec3f(1.2, 0.9, 0.7), step(0.8, r.y)) * smoothstep(0.34, 0.02, off) * step(0.955, r.w) * (0.10 + pow(r.z, 6.0) * 1.4) * tw * smoothstep(-0.10, 0.16, d.z) * E.leafA.w;
  return c;
}`,h0={deform:`
const HUB = vec3f(0.0, 0.0, 0.03);
/// 绕巢心、从正下方量起的角拉长，巢沿就在头顶合拢
fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f {
  let v = p.xyz - HUB; let r = max(length(v), 1e-5);
  let a = acos(clamp(-v.z / r, -1.0, 1.0)) * mix(1.0, ${(Math.PI/1.78).toFixed(5)}, E.page[1].w);
  let h = v.xy / max(length(v.xy), 1e-5);
  let b = min(a, PI - 0.015);
  return vec4f(HUB + vec3f(h * sin(b), -cos(b)) * r, select(p.w, -E.page[1].w, p.w == 0.0));   // 合拢时芯子化开，光从缝里透出来
}`,light:`
const HUB = vec3f(0.0, 0.0, 0.03);
fn uncurl(q: vec3f) -> vec3f {
  let v = q - HUB; let r = max(length(v), 1e-5);
  let a = acos(clamp(-v.z / r, -1.0, 1.0)) / mix(1.0, ${(Math.PI/1.78).toFixed(5)}, E.page[1].w);
  return HUB + vec3f(v.xy / max(length(v.xy), 1e-5) * sin(a), -cos(a)) * r;
}
/// 从 p 到光之间穿过多厚的巢壁
fn throughWall(p: vec3f, o: vec3f, j: f32) -> f32 {
  let d = o - p; let l = length(d);
  let a = min(0.004, l * 0.5); let h = (l - a) / 10.0;
  if (l > 0.6) { return select(1.0, 0.25, o.z < p.z && length(o.xy) < 0.1); }
  var thick = 0.0;
  for (var i = 0; i < 10; i++) {
    let q = uncurl(p + d / l * (a + h * (f32(i) + j)));
    thick += h * smoothstep(0.003, -0.003, nestDistance(q));
  }
  return exp(-thick * 15.0);
}
fn orbOn(p: vec3f, n: vec3f, front: vec3f, back: vec3f, wrap: f32, px: vec2f) -> vec3f {
  if (E.page[1].x + E.page[1].y + E.page[1].z < 1e-4) { return vec3f(0.0); }
  let v = E.page[0].xyz - p; let d2 = max(dot(v, v), E.page[0].w * E.page[0].w);
  let c = dot(n, normalize(v));
  let e = E.page[1].xyz / d2 * throughWall(p, E.page[0].xyz, 0.5);
  let lit = mix(max(c, 0.0), pow(c * 0.5 + 0.5, 2.0), wrap);
  return (front * lit + back * max(-c, 0.0)) * e / PI;
}
fn extraLight(rest: vec3f, p: vec3f, n: vec3f, albedo: vec3f, through: vec3f, px: vec2f) -> vec3f { return orbOn(p, n, albedo, through * 1.3, 0.0, px); }
fn strandLight(p: vec3f, n: vec3f, albedo: vec3f, id: u32, tag: vec4f, px: vec2f) -> vec3f { return orbOn(p, n, albedo * 1.7, albedo * 0.35, 0.8, px); }`,sky:Pn},_t=`
struct O { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f };
@vertex fn orbVS(@builtin(vertex_index) vi: u32) -> O {
  var c = array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));
  let k = c[vi % 6u]; let cell = vi / 6u;
  let a = f32(cell % 56u + k.x) / 56.0 * TAU; let b = f32(cell / 56u + k.y) / 28.0 * PI;
  let n = vec3f(sin(b) * cos(a), sin(b) * sin(a), cos(b));
  var o: O; o.n = n; o.p = E.page[0].xyz + n * E.page[0].w; o.pos = F.viewProj * vec4f(o.p, 1.0);
  return o;
}
@fragment fn orbFS(v: O) -> @location(0) vec4f {
  let n = normalize(v.n);
  let seas = smoothstep(0.42, 0.66, fbm(n * 1.9 + 3.0, 4));
  // 环形山：几层散点，坑底暗、坑沿亮
  var pits = 0.0;
  for (var k = 0; k < 3; k++) {
    let q = n * (4.0 + 5.0 * f32(k)) + f32(k) * 7.0; let i = floor(q);
    let r = rand4((u32(i32(i.x) + 99) * 7919u) ^ (u32(i32(i.y) + 99) * 104729u) ^ (u32(i32(i.z) + 99) * 1299709u));
    let d = length(fract(q) - 0.5 - (r.xyz - 0.5) * 0.4) / mix(0.18, 0.34, r.w);
    pits += (smoothstep(0.75, 1.0, d) * smoothstep(1.35, 1.0, d) * 0.16 - smoothstep(0.95, 0.5, d) * 0.12) * step(0.45, r.x);
  }
  let moon = (1.0 - 0.38 * seas + pits) * vec3f(1.0, 0.98, 0.95);
  let boil = 0.88 + 0.24 * fbm(n * 5.0 + vec3f(0.0, 0.0, sin(E.sun.w * TAU * 6.0)), 3);
  let e = normalize(F.eye.xyz - v.p);
  let limb = mix(0.62, 1.0, sqrt(sat(dot(n, e))));
  return vec4f(E.page[2].xyz * mix(moon, vec3f(boil), E.page[2].w) * limb, 1.0);
}
@group(1) @binding(0) var depthMS: texture_depth_multisampled_2d;
/// 夜雾里的光晕：点光沿视线的单次散射有闭式解 ∫ dt / (h² + (t - t₀)²)
@fragment fn haloFS(v: Screen) -> @location(0) vec4f {
  let ray = viewRay(v.uv); let k = length(ray); let d = ray / k;
  let end = min(viewDepth(textureLoad(depthMS, vec2i(v.pos.xy), 0)) * k, 40.0);
  let to = E.page[0].xyz - F.eye.xyz;
  let mid = dot(to, d);
  let h = sqrt(max(dot(to, to) - mid * mid, E.page[0].w * E.page[0].w * 0.35));
  return vec4f(E.page[3].xyz * (atan((end - mid) / h) + atan(mid / h)) / h, 0.0);
}`,Te={moon:[.68,.8,1],sun:[1,.76,.46],ray:[14.5,10.2,6.8],night:[.044,.06,.098],dawn:[.62,.38,.5]},An=(n,e)=>{const t=n*Math.PI/180,s=e*Math.PI/180;return[Math.sin(t)*Math.cos(s),Math.cos(t)*Math.cos(s),Math.sin(s)]},Zt=An(-7,5.2),yn=An(160,68),m0=(n,e,t)=>{const s=Math.acos(ne(ge(n,e),-1,1)),r=Math.sin(s);return r<1e-4?n:C(_(E(n,Math.sin((1-t)*s)/r),E(e,Math.sin(t*s)/r)))};function x0(n){const e=Ne(n,kt),t=ye(Ae,Zt,Wt),s=(z,x,M,m)=>de(de(z,x,m),de(x,M,m),m);let r;e<4?r=t:e<15?r=s(t,[.3,1.9,.62],Ae,1-(1-K(4,15,e))**1.7):e<30?r=_(Ae,[0,0,.0025*Math.sin((e-15)*1.25)*K(15,16,e)*K(30,29,e)]):e<35?r=s(Ae,[0,0,1.5],ye(Ae,yn,Wt),K(30,35,e)**1.35):e<44?r=ye(Ae,m0(yn,Zt,K(35,44,e)),Wt):r=t;const o=Le(Q(r,Ae)),a=K(.6,3.2,o),c=K(16,20,e)*(1-K(26,30,e)),p=K(20,26,e)*(1-K(44,47.6,e)),d=K(25.5,33,e)*(1-K(41,47.2,e));return{t:e,at:r,d:o,away:a,close:c,sun:p,day:d,radius:v0+o*.043}}function y0(n,e){const t=new ot(n,e,{rules:h0,eye:[0,-.57,.235],at:[0,.05,.08],bush:{flowers:.36,eye:[0,-.57,.235]}}),s=n.render({code:t.code+_t,vs:"orbVS",fs:"orbFS",layout:n.pipeLayout(t.L0)}),r=n.layout("m","render"),o=n.device.createRenderPipeline({layout:n.pipeLayout(t.L0,r),vertex:{module:n.module(t.code+_t),entryPoint:"fullscreen"},fragment:{module:n.module(t.code+_t),entryPoint:"haloFS",targets:[{format:xe,blend:Re}]}});let a;t.drawExtra=m=>{m.setPipeline(s),m.draw(1568*6)},t.after=m=>{const i=m.beginRenderPass({colorAttachments:[{view:t.post.hdr.createView(),loadOp:"load",storeOp:"store"}]});i.setPipeline(o),i.setBindGroup(0,t.group0),i.setBindGroup(1,a),i.draw(3),i.end()};const c=at(),p={...t.light},d={...t.tint},z={time:0,play:!0,speed:1,mist:1,night:1,exposure:1};e.slider(z,"time","时刻",0,kt,.01,()=>z.play=!1),e.slider(z,"speed","快慢",0,3,.05),e.toggle(z,"play","播放"),e.slider(z,"mist","夜雾",0,3,.01),e.slider(z,"night","夜色亮度",.3,3,.01),e.slider(z,"exposure","曝光",.3,2,.01);let x=[0,0,0],M=-1;return{loop:kt,state:z,resize(m,i){t.resize(m,i)&&(a=n.group(r,[t.post.depthMS.createView()]))},draw(m,i,S,b){const v=x0(z.time),w=t.light,T=E(de(E(Te.moon,.085),E(Te.sun,.42),v.sun),(1-v.away)*(1+1.7*v.close)),U=de(E(Te.moon,2.6),E(Te.sun,10+46*v.away),v.sun);t.page(0,...v.at,v.radius),t.page(1,...T,v.close),t.page(2,...U,v.sun),t.page(3,...E(T,.0125*z.mist*(1-.75*v.day)*(1-.62*v.close)),0),t.page(15,v.close*.3);const R=v.d<.35?Zt:C(Q(v.at,Ae));w.sun=R,w.sunCol=E(de(E(Te.moon,.62),Te.ray,v.sun),v.away);const f=v.day<.5?de(Te.night,Te.dawn,v.day*2):de(Te.dawn,[1,1,1],v.day*2-1),l=h=>[h[0]*f[0],h[1]*f[1],h[2]*f[2]],k=X(2.1*z.night,1,v.day);w.ambUp=E(l(p.ambUp),k),w.ambLow=E(l(p.ambLow),k),w.ambSun=E(l(p.ambSun),k);const y=1-Math.abs(v.day*2-1);w.haze=de([.42,.56,.92],p.haze,v.day),w.haze=_(w.haze,E([.22,-.04,0],y)),w.day=v.day,w.nestAmb=X(6.5,p.nestAmb,v.day),w.stars=1-K(0,.4,v.day),w.dapple=p.dapple*v.day,t.tint={...d},Le(Q(R,x))>1e-4&&(t.lightMoved=!0,x=R),v.close!==M&&(t.nestMoved=!0,M=v.close),t.focusOn=v.d>.5?de(Ae,v.at,.1):Ae,t.post.look={...c,exposure:c.exposure*z.exposure*X(1.7,1,v.day),white:de([.98,.99,1.06],c.white,v.day),bloom:X(.3,.2,v.day),crush:X(.03,.07,v.day)},t.render(m,i,z.time,v.t/kt,S,b)}}}function g0(n,e,t){const s=[],r=[],o=[],a=(f,l,k)=>{s.push(...f,k,l[0]-f[0],l[1]-f[1],l[2]-f[2],0,0,0,0,0);for(let y=0;y<3;y++)r.push(Math.min(f[y],l[y])-k),o.push(Math.max(f[y],l[y])+k)},c=(f,l,k,y=1)=>{s.push(...f,0,l[0]-f[0],l[1]-f[1],l[2]-f[2],y,k[0]-f[0],k[1]-f[1],k[2]-f[2],0);for(let h=0;h<3;h++)r.push(Math.min(f[h],l[h],k[h])),o.push(Math.max(f[h],l[h],k[h]))},p=n.points;for(let f=0;f<n.strandCount;f++){const l=n.strands[f*4],k=n.strands[f*4+1];for(let y=0;y<k-1;y+=3){const h=(l+y)*4,L=(l+Math.min(y+3,k-1))*4;a([p[h],p[h+1],p[h+2]],[p[L],p[L+1],p[L+2]],Math.max(p[h+3],p[L+3]))}}const d=f=>{const l=(f+n.strandPoints)*4;return[p[l],p[l+1],p[l+2]]};for(let f=0;f<n.coreIndex.length;f+=3)c(d(n.coreIndex[f]),d(n.coreIndex[f+1]),d(n.coreIndex[f+2]),2);for(let f=0;f<t.length;f+=8)a([t[f],t[f+1],t[f+2]],[t[f+4],t[f+5],t[f+6]],t[f+3]);for(const f of e){if(f.flower){const D=C(f.nor),u=C(re(f.axis,D)),q=_(f.p,E(f.axis,f.size*.2)),P=[0,1,2,3].map(g=>_(q,_(E(u,Math.cos(g*1.5708)*f.size*.9),E(D,Math.sin(g*1.5708)*f.size*.9))));c(P[0],P[1],P[2]),c(P[0],P[2],P[3]);continue}const l=C(re(f.axis,f.nor)),k=re(l,f.axis),y=(D,u,q)=>_(f.p,E(_(_(E(f.axis,D),E(l,u)),E(k,q)),f.size)),h=y(0,0,0),L=y(.55,0,-.03),F=y(.95,0,-.16),I=y(.45,-.28,.06),V=y(.45,.28,.06);c(h,I,L),c(h,L,V),c(I,F,L),c(L,F,V)}const z=r.length/3,x=new Float32Array(r),M=new Float32Array(o),m=new Uint32Array(z).map((f,l)=>l),i=[],S=12,b=(f,l)=>{const k=l[0]-f[0],y=l[1]-f[1],h=l[2]-f[2];return k*y+y*h+h*k},v=new Uint32Array(S),w=new Float64Array(S*3),T=new Float64Array(S*3),U=(f,l)=>{const k=i.length/8,y=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9],L=[1e9,1e9,1e9],F=[-1e9,-1e9,-1e9];for(let D=f;D<l;D++){const u=m[D]*3;for(let q=0;q<3;q++){y[q]=Math.min(y[q],x[u+q]),h[q]=Math.max(h[q],M[u+q]);const P=x[u+q]+M[u+q];L[q]=Math.min(L[q],P),F[q]=Math.max(F[q],P)}}i.push(...y,0,...h,-1);const I=l-f;let V=-1;if(I>2){let D=I*b(y,h),u=-1,q=0;for(let P=0;P<3;P++){const g=F[P]-L[P];if(g<1e-7)continue;v.fill(0),w.fill(1e9),T.fill(-1e9);for(let B=f;B<l;B++){const W=m[B]*3,G=Math.min(S-1,Math.floor((x[W+P]+M[W+P]-L[P])/g*S));v[G]++;for(let H=0;H<3;H++)x[W+H]<w[G*3+H]&&(w[G*3+H]=x[W+H]),M[W+H]>T[G*3+H]&&(T[G*3+H]=M[W+H])}const A=new Float64Array(S);let N=[1e9,1e9,1e9],j=[-1e9,-1e9,-1e9],O=0;for(let B=S-1;B>0;B--){O+=v[B];for(let W=0;W<3;W++)N[W]=Math.min(N[W],w[B*3+W]),j[W]=Math.max(j[W],T[B*3+W]);A[B]=O?O*b(N,j):1e18}N=[1e9,1e9,1e9],j=[-1e9,-1e9,-1e9],O=0;for(let B=0;B<S-1;B++){O+=v[B];for(let G=0;G<3;G++)N[G]=Math.min(N[G],w[B*3+G]),j[G]=Math.max(j[G],T[B*3+G]);if(!O||O===I)continue;const W=O*b(N,j)+A[B+1];(W<D||u<0)&&(D=W,u=P,q=L[P]+g*(B+1)/S)}}if(u>=0){let P=f,g=l-1;for(;P<=g;){const A=m[P]*3;if(x[A+u]+M[A+u]<q)P++;else{const N=m[P];m[P]=m[g],m[g--]=N}}V=P}(V<=f||V>=l)&&(V=f+l>>1)}V<0?i[k*8+7]=f*4+I:(U(f,V),U(V,l)),i[k*8+3]=i.length/8};U(0,z);const R=new Float32Array(z*12);for(let f=0;f<z;f++)for(let l=0;l<12;l++)R[f*12+l]=s[m[f]*12+l];return{nodes:new Float32Array(i),prims:R,nodeCount:i.length/8,primCount:z}}const Pe=24,gn=4096,yt=16,Je=n=>{const[e,...t]=i0.split(/^\/\/#/m);return e+t.find(s=>s.startsWith(n+`
`)).slice(n.length)},b0={sway:"const FLUTTER = 0.0;",light:`
@group(2) @binding(0) var litSurf: texture_2d<f32>;
@group(2) @binding(1) var litFront: texture_2d<f32>;
@group(2) @binding(2) var litBack: texture_2d<f32>;
struct Lit { front: vec4f, back: vec3f };
/// 从低分辨率的光照缓冲里取：四个邻居里挑同一片表面的
fn litAt(p: vec3f, n: vec3f, px: vec2f) -> Lit {
  let size = vec2f(textureDimensions(litSurf)); let q = px / vec2f(F.right.w, F.up.w) * size - 0.5;
  let i = vec2i(floor(q)); let f = q - floor(q); let far = length(p - F.eye.xyz);
  var o = Lit(vec4f(0.0), vec3f(0.0)); var w = 0.0;
  for (var k = 0; k < 4; k++) {
    let c = vec2i(k & 1, k >> 1); let at = clamp(i + c, vec2i(0), vec2i(size) - 1); let S = textureLoad(litSurf, at, 0);
    if (S.x <= 0.0) { continue; }
    let b = mix(1.0 - f, f, vec2f(c)); let g = (S.x - far) / 0.004;
    let e = (b.x * b.y + 0.02) * (exp(-g * g) + 1e-4) * (0.05 + pow(max(dot(openNormal(S.y), n), 0.0), 4.0));
    o.front += textureLoad(litFront, at, 0) * e; o.back += textureLoad(litBack, at, 0).rgb * e; w += e;
  }
  let k = 1.0 / max(w, 1e-9); o.front *= k; o.back *= k;
  return o;
}
fn extraLight(rest: vec3f, p: vec3f, n: vec3f, albedo: vec3f, through: vec3f, px: vec2f) -> vec3f {
  let l = litAt(p, n, px); return (albedo * l.front.rgb + through * 1.4 * l.back) / PI + l.front.rgb * 0.03 * l.front.a / (l.front.a + 1.0);
}
fn strandLight(p: vec3f, n: vec3f, albedo: vec3f, id: u32, tag: vec4f, px: vec2f) -> vec3f {
  let l = litAt(p, n, px); return albedo * 1.9 * l.front.rgb / PI + l.front.rgb * 0.05 * l.front.a / (l.front.a + 1.0);
}`,sky:Pn};function w0(n,e){const t=new ot(n,e,{rules:b0,eye:[.02,-.5,.27],at:[0,.03,.02],bush:{flowers:.32,eye:[.02,-.5,.27]},extra:"ntt",surfaces:!0}),s=g0(t.geo,t.bush.boxes,t.bush.stems),r=n.storage(s.nodes),o=n.storage(s.prims),a=n.storage(gn*32),c=n.storage(yt**3*8*8),p=n.uniform(32),d=n.layout("usswu","compute"),z=n.layout("usw","compute"),x=n.layout("uussssswnnttoo","compute"),M=n.layout("unttoo","compute"),m=n.layout("usm","render"),i=n.compute(Je("fly"),"fly",n.pipeLayout(d)),S=n.compute(Je("grid"),"grid",n.pipeLayout(z)),b=n.compute(Je("trace"),"trace",n.pipeLayout(x)),v=n.compute(Je("smooth"),"smoothen",n.pipeLayout(M)),w=n.module(Xe+Je("draw")),T=n.layout("u","render"),U=n.device.createRenderPipeline({layout:n.pipeLayout(T,m),vertex:{module:w,entryPoint:"dotVS"},fragment:{module:w,entryPoint:"dotFS",targets:[{format:xe,blend:Re}]}}),R=n.group(d,[p,t.out,t.strands,a,t.frame.u]),f=n.group(z,[p,a,c]),l=n.group(T,[t.frame.u]),k=[1,2,4].map(H=>{const Z=n.uniform(4);return Z.v(0,H).push(),Z});let y=0,h=0,L=[],F,I=[],V=[],D=[],u=[],q;const P=()=>{for(const te of L)te.surf.destroy(),te.front.destroy(),te.back.destroy(),te.kept.destroy();I.forEach(te=>te.destroy()),F?.destroy();const H=()=>n.target(y,h,xe,{storage:!0});L=[0,1].map(()=>({surf:n.target(y,h,"rgba32float"),front:H(),back:H(),kept:n.storage(y*h*16)})),F=n.target(y,h,"depth32float"),I=[H(),H(),H(),H()];const Z=te=>te.createView(),[$,se,oe,ue]=I.map(Z);V=[0,1].map(te=>{const ve=L[te],qe=L[1-te];return n.group(x,[p,t.frame.u,r,o,a,c,qe.kept,ve.kept,Z(ve.surf),Z(qe.surf),Z(qe.front),Z(qe.back),Z(ve.front),Z(ve.back)])}),D=[0,1].map(te=>{const ve=Z(L[te].surf);return[n.group(M,[k[0],ve,Z(L[te].front),Z(L[te].back),$,se]),n.group(M,[k[1],ve,$,se,oe,ue]),n.group(M,[k[2],ve,oe,ue,$,se])]}),u=[0,1].map(te=>n.group(t.extraLayout,[Z(L[te].surf),N?Z(L[te].front):$,N?Z(L[te].back):se])),q=n.group(m,[p,a,t.post.depthMS.createView()])},g={time:0,play:!0,speed:1,count:1200,weave:.82,bright:1,shadow:!0,mist:1,exposure:1};e.slider(g,"time","时刻",0,Pe,.01,()=>g.play=!1),e.slider(g,"speed","快慢",0,3,.05),e.toggle(g,"play","播放"),e.slider(g,"count","萤火虫",50,gn,1),e.slider(g,"weave","编织的比例",0,1,.01),e.slider(g,"bright","亮度",.1,4,.01),e.toggle(g,"shadow","投影"),e.slider(g,"mist","光晕",0,3,.01),e.slider(g,"exposure","曝光",.3,2,.01);const A=t.light;Object.assign(A,{sun:C([-.35,.8,.5]),sunCol:[.03,.05,.085],ambUp:[.012,.02,.036],ambLow:[.003,.006,.008],ambSun:[.006,.01,.018],haze:[.16,.26,.36],day:0,stars:.7,wind:.3});const N=Me.has("brute");let j=0,O=new Float32Array(16),B=[0,0,0],W=0;t.before=H=>{const Z=Math.max(Le(Q(t.focusOn,t.orbit.eye)),.1),$=.035/t.fstop*.035/(Z-.035)/.036*Math.min(t.post.w,t.post.h)*.5;j||(O=new Float32Array(t.frame.viewProj),B=t.frame.eye),p.v(0,(g.time%Pe+Pe)%Pe/Pe,g.count,g.weave,.0048*g.bright),p.v(1,j,(g.shadow?1:0)+(N?2:0),y,h).set(8,O).v(6,...B).v(7,Z,$,Math.min($*2.4,46),.22*g.mist),p.push(),O=new Float32Array(t.frame.viewProj),B=[...t.frame.eye],t.surfaces(H,L[W].surf.createView(),F.createView());const se=H.beginComputePass(),oe=(ve,qe,Ee,Oe=1,_e=1)=>{se.setPipeline(ve),se.setBindGroup(0,qe),se.dispatchWorkgroups(Ee,Oe,_e)};oe(i,R,Math.ceil(g.count/64)),oe(S,f,yt/4,yt/4,yt/4);const ue=Math.ceil(y/8),te=Math.ceil(h/8);oe(b,V[W],ue,te);for(const ve of N?[]:D[W])oe(v,ve,ue,te);se.end(),j++},t.post.over=(H,Z)=>{const $=H.beginRenderPass({colorAttachments:[{view:Z,loadOp:"load",storeOp:"store"}]});$.setPipeline(U),$.setBindGroup(0,l),$.setBindGroup(1,q),$.draw(6,Math.round(g.count)),$.end()};const G=at();return{loop:Pe,state:g,warm:H=>{t.warming=H},resize(H,Z){if(!t.resize(H,Z))return;const $=Math.min(1,Math.sqrt(11e5/(H*Z)));y=Math.max(8,Math.round(H*$)),h=Math.max(8,Math.round(Z*$)),j=0,P()},draw(H,Z,$,se){g.count=Math.round(g.count),W=j&1,t.extraGroup=u[W],t.post.look={...G,exposure:1.35*g.exposure,white:[.98,1,1.02],cool:[.9,.98,1.12],warm:[1.02,1,.94],bloom:.26,crush:.03,saturation:1.1},t.render(H,Z,g.time,(g.time%Pe+Pe)%Pe/Pe,$,se)}}}const en=3,Ke=4,St=10,et=en+2*Ke+St,Fn=.15,z0=`
// aux：每枝两个 vec4：(枝长, 航线长, 圈数, 离巢次序) 与四个随机数
struct Ring { R: f32, H: f32, core: f32, wind: f32, flutter: f32, band: f32, flocks: f32, climb: f32 };
fn ring() -> Ring { let a = E.page[0]; let b = E.page[1]; return Ring(a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w); }
/// 匀加速—匀速—匀减速的位移（速度按 sin² 起落），x 与返回值都是 0..1
fn glide(x: f32) -> f32 {
  let r = ${Fn};
  let y = min(x, 1.0 - x);
  let ramp = 0.5 * y - r / TAU * sin(PI * y / r);
  let d = select(y - 0.5 * r, ramp, y < r);
  let s = d / (1.0 - r);
  return select(1.0 - s, s, x < 0.5);
}
fn course(q: f32, T: vec3f, S: vec3f, turns: f32, rnd: vec4f) -> vec3f {
  let R = ring();
  let a0 = atan2(T.y, T.x);
  let sweep = (fract((atan2(S.y, S.x) - a0) / TAU) + turns) * TAU;
  let th = a0 + sweep * q;
  // 离巢入环、离环归巢各占多少
  let part = clamp(R.climb / (R.R * sweep + 2.0 * R.climb), 0.02, 0.45);
  let up = smoothstep(0.0, part, q) * smoothstep(0.0, part, 1.0 - q);
  let flock = floor(rnd.x * R.flocks);
  let lone = step(fract(rnd.y * 9.17), 0.035);
  let spread = pow(rnd.zw * 2.0 - 1.0, vec2f(3.0));
  let fold = fract(flock * 0.381966);
  let rad = R.core * mix(0.42 + 0.58 * fract(flock * 0.7548), 0.2 + 1.3 * rnd.z, lone) + spread.x * R.band;
  let phi = mix(fold * TAU + spread.y * R.band / max(R.core, 0.01), rnd.w * TAU, lone) + R.wind * th;
  let big = R.R * (1.0 + 0.24 * (mix(fract(flock * 0.5698), rnd.y, lone) - 0.5));
  let rho = mix(mix(length(T.xy), length(S.xy), q), big + rad * cos(phi), up);
  let z = mix(mix(T.z, S.z, q), R.H + rad * sin(phi), up);
  let p = vec3f(rho * cos(th), rho * sin(th), z);
  let k = rnd.xyz * 6.0;
  return p + sin(p.yzx * vec3f(23.0, 19.0, 21.0) + p.zxy * vec3f(17.0, 27.0, 13.0) + k) * R.flutter * up;
}
/// 第 id 根枝条的闭环上，距根 s 米处
fn onLoop(id: u32, s0: f32) -> vec3f {
  let st = strandInfo[id]; let a = aux[id * 2u]; let rnd = aux[id * 2u + 1u];
  let total = a.x + a.y;
  let s = s0 - floor(s0 / total) * total;
  let n = f32(st.y - 1u);
  if (s <= a.x) {
    let f = min(s / a.x * n, n - 0.0001); let i = u32(floor(f));
    return mix(src[st.x + i].xyz, src[st.x + i + 1u].xyz, fract(f));
  }
  let T = src[st.x + st.y - 1u].xyz; let S = src[st.x].xyz;
  let tT = normalize(T - src[st.x + st.y - 2u].xyz); let tS = normalize(src[st.x + 1u].xyz - S);
  let d = s - a.x; let left = a.y - d;
  var p = course(d / a.y, T, S, a.z, rnd);
  // 出发与归来都先沿着枝条自己的方向走一小段
  p = mix(T + tT * d, p, smoothstep(0.0, 0.055, d));
  return mix(S - tS * left, p, smoothstep(0.0, 0.055, left));
}
fn slide(id: u32) -> f32 {
  let a = aux[id * 2u];
  let begin = ${(en/2).toFixed(3)} + ${Ke}.0 * a.w;
  let span = ${St}.0 + ${2*Ke}.0 * (1.0 - a.w);
  let x = (E.page[2].x - begin) / span;
  if (x <= 0.0 || x >= 1.0) { return 0.0; }
  return glide(x) * (a.x + a.y);
}
fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f {
  if (p.w == 0.0) {
    // 芯子：挨着的那根枝条在不在家
    let own = coreOwner(i);
    let s = slide(own.x); let a = aux[own.x * 2u];
    let k = f32(own.y) / f32(strandInfo[own.x].y - 1u) * a.x;
    let gone = s > k && s < a.y + k;
    return vec4f(p.xyz, select(0.0, -1.0, gone));
  }
  let id = tag.x & 0xfffffu;
  let s = slide(id);
  if (s == 0.0) { return p; }
  let st = strandInfo[id];
  let at = f32(i - st.x) / f32(st.y - 1u) * aux[id * 2u].x;
  return vec4f(onLoop(id, s + at), p.w);
}`;function Vt(n,e,t,s,r){const o=R=>R-Math.floor(R),a=Math.atan2(e[1],e[0]),c=(o((Math.atan2(t[1],t[0])-a)/le)+s)*le,p=ne(n.climb/(n.R*c+2*n.climb),.02,.45),d=Math.floor(r[0]*n.flocks),z=o(r[1]*9.17)<=.035,x=(r[2]*2-1)**3,M=(r[3]*2-1)**3,m=n.core*(z?.2+1.3*r[2]:.42+.58*o(d*.7548))+x*n.band,i=z?r[3]*le:o(d*.381966)*le+M*n.band/Math.max(n.core,.01),S=n.R*(1+.24*((z?r[1]:o(d*.5698))-.5)),b=Math.hypot(e[0],e[1]),v=Math.hypot(t[0],t[1]);let w=0,T=e;const U=40;for(let R=1;R<=U;R++){const f=R/U,l=a+c*f,k=K(0,p,f)*K(0,p,1-f),y=i+n.wind*l,h=X(X(b,v,f),S+m*Math.cos(y),k),L=X(X(e[2],t[2],f),n.H+m*Math.sin(y),k),F=[h*Math.cos(l),h*Math.sin(l),L];w+=Math.hypot(F[0]-T[0],F[1]-T[1],F[2]-T[2]),T=F}return w}function k0(n,e){const t=En(),s={R:.24,H:.31,core:.085,wind:3,flutter:.014,band:.026,flocks:5,climb:.22},r=l=>[t.points[l*4],t.points[l*4+1],t.points[l*4+2]],o=t.strandCount,a=new rt(77),c=Array.from({length:o},(l,k)=>r(t.strands[k*4]+t.strands[k*4+1]-1)[2]+.03*a.u()),p=c.map((l,k)=>k).sort((l,k)=>c[k]-c[l]),d=new Float32Array(o);p.forEach((l,k)=>d[l]=k/(o-1));const z=new Float32Array(o*8);for(let l=0;l<o;l++)z.set([t.lengths[l],1,1,d[l],a.u(),a.u(),a.u(),a.u()],l*8);const x=n.storage(z),M={time:0,play:!0,speed:1,pace:.32,exposure:1,follow:!0},m=()=>{for(let l=0;l<o;l++){const k=t.strands[l*4],y=t.strands[l*4+1],h=r(k+y-1),L=r(k),F=[...z.subarray(l*8+4,l*8+8)],I=M.pace*(1-Fn)*(St+2*Ke*(1-d[l]))-t.lengths[l],V=Vt(s,h,L,1,F),D=Vt(s,h,L,2,F),u=Math.max(1,1+Math.round((I-V)/Math.max(D-V,.05)));z[l*8+1]=Vt(s,h,L,u,F),z[l*8+2]=u}n.write(x,z)};m();const i=.007,S=new Map,b=(l,k,y)=>(Math.floor(l/i)+64)*16384+(Math.floor(k/i)+64)*128+Math.floor(y/i)+64;for(let l=0;l<t.strandPoints;l+=2){const k=b(t.points[l*4],t.points[l*4+1],t.points[l*4+2]),y=S.get(k);y?y.push(l):S.set(k,[l])}const v=new Uint32Array(t.coreCount);for(let l=0;l<t.coreCount;l++){const[k,y,h]=r(t.strandPoints+l);let L=0,F=1e9;for(let I=1;I<5&&F>1;I++)for(let V=-I;V<=I;V++)for(let D=-I;D<=I;D++)for(let u=-I;u<=I;u++)for(const q of S.get(b(k+V*i,y+D*i,h+u*i))??[]){const P=(t.points[q*4]-k)**2+(t.points[q*4+1]-y)**2+(t.points[q*4+2]-h)**2;P<F&&(F=P,L=q)}v[l]=L}const w=new ot(n,e,{nestReach:.46,nestCentre:[0,0,.14],aux:x,rules:{deform:z0.replace(/ {4}let id = u32\(aux.*\n/,"").replace("","")+`
fn coreOwner(i: u32) -> vec2u { let p = tags[i].y; let id = tags[p].x & 0xfffffu; return vec2u(id, p - strandInfo[id].x); }`}});{const l=new Uint32Array(t.coreCount*2);for(let k=0;k<t.coreCount;k++)l[k*2]=1073741824,l[k*2+1]=v[k];n.write(w.tags,l,t.strandPoints*8)}const T=at(),U=()=>(m(),w.nestMoved=!0);e.slider(M,"time","时刻",0,et,.01,()=>M.play=!1),e.slider(M,"speed","快慢",0,3,.05),e.toggle(M,"play","播放"),e.slider(M,"pace","飞行速度",.12,.8,.01,U),e.slider(s,"R","环半径",.1,.42,.005,U),e.slider(s,"H","环高",.1,.55,.005,U),e.slider(s,"core","环芯粗细",.01,.18,.002,U),e.slider(s,"wind","缠绕",-4,4,1,U),e.slider(s,"flocks","群数",1,24,1,U),e.slider(s,"band","群的宽窄",0,.08,.001,U),e.slider(s,"flutter","抖动",0,.05,.001,U),e.toggle(M,"follow","镜头后退"),e.slider(M,"exposure","曝光",.3,2,.01);const R=l=>{let k=0;for(let y=0;y<64;y++){const h=y/63,L=en/2+Ke*h;l>L&&l<L+St+2*Ke*(1-h)&&k++}return k/64};let f=-1;return{loop:et,state:M,resize:(l,k)=>{w.resize(l,k)},draw(l,k,y,h){const L=Ne(M.time,et);w.page(0,s.R,s.H,s.core,s.wind),w.page(1,s.flutter,s.band,s.flocks,s.climb),w.page(2,L),L!==f&&(w.nestMoved=!0,f=L);let F=0;for(let V=-4;V<=4;V++)F+=R(Ne(L+V*.35,et))/9;const I=M.follow?K(0,.9,F):0;w.page(15,I*.8),w.orbit.set(de([0,-.42,.36],[0,-.75,.56],I),de([0,.03,-.01],[0,.05,.17],I)),w.focusOn=de([0,0,.01],[0,-s.R*.6,s.H],I),w.post.look={...T,exposure:T.exposure*M.exposure},w.render(l,k,M.time,L/et,y,h)}}}const tn=()=>Array.from({length:25},(n,e)=>e%6===0?1:0),Ie=(n,e)=>{const t=new Array(25).fill(0);for(let s=0;s<5;s++)for(let r=0;r<5;r++)for(let o=0;o<5;o++)t[s*5+r]+=n[s*5+o]*e[o*5+r];return t},De=(n,e,t)=>{const s=tn(),r=Math.cos(t),o=Math.sin(t);return s[n*5+n]=s[e*5+e]=r,s[n*5+e]=-o,s[e*5+n]=o,s},Kt=(n,e)=>{const t=tn();return t[n*5+n]=t[24]=Math.cosh(e),t[n*5+4]=t[20+n]=Math.sinh(e),t},M0=n=>{const e=new Array(25);for(let t=0;t<5;t++)for(let s=0;s<5;s++)e[t*5+s]=n[s*5+t]*(t===4?-1:1)*(s===4?-1:1);return e},gt=n=>Kt(3,Math.log(n)),bt=[{id:"evert",name:"翻转",hint:"杯中的空气翻到无穷远，再翻回来"},{id:"clifford",name:"双转",hint:"一边翻一边沿 Hopf 圆滑动"},{id:"loxodrome",name:"螺旋",hint:"绕轴上两个不动点旋进旋出"},{id:"drift",name:"漂移",hint:"在双曲球里漂向地平线"},{id:"wring",name:"拧转",hint:"像拧毛巾，不保角，作对照"}];function S0(n,e){switch(n){case"evert":return De(2,3,e);case"clifford":return Ie(De(0,1,e),De(2,3,e));case"loxodrome":{const t=1.25*Math.sin(e/2),s=.72;return Ie(gt(s),Ie(Ie(De(0,1,e),Kt(2,t)),gt(1/s)))}case"drift":{const t=1.9*Math.sin(e/2)**2,s=2,r=Ie(Ie(De(0,1,e),Kt(0,t)),De(0,1,-e));return Ie(gt(s),Ie(r,gt(1/s)))}default:return tn()}}const tt=[0,0,.02],He=.085;function bn(n,e){const t=[];for(let s=0;s<5;s++)for(let r=0;r<5;r++)t.push(n[r*5+s]);return t.push(e,0,0),t}const wn=`
fn m5(at: i32, i: i32) -> f32 { return E.page[at + i / 4][i % 4]; }
fn conform(p: vec3f, at: i32) -> vec4f {
  let c = vec3f(${tt.join(", ")});
  let u = (p - c) / ${He};
  let q = dot(u, u);
  var X = array<f32, 5>(u.x, u.y, u.z, (q - 1.0) * 0.5, (q + 1.0) * 0.5);
  var Y = array<f32, 5>(0.0, 0.0, 0.0, 0.0, 0.0);
  for (var k = 0; k < 5; k++) { for (var r = 0; r < 5; r++) { Y[r] += m5(at, k * 5 + r) * X[k]; } }
  let lam = 1.0 / max(Y[4] - Y[3], 1e-6);
  var o = vec3f(Y[0], Y[1], Y[2]) * lam * ${He};
  let a = o.x * m5(at, 25);
  o = vec3f(o.x, cos(a) * o.y - sin(a) * o.z, sin(a) * o.y + cos(a) * o.z);
  return vec4f(o + c, lam);
}`;function L0(n,e,t){const s=n.map((M,m)=>(M-tt[m])/He),r=s[0]**2+s[1]**2+s[2]**2,o=[s[0],s[1],s[2],(r-1)/2,(r+1)/2],a=[0,1,2,3,4].map(M=>o.reduce((m,i,S)=>m+e[M*5+S]*i,0)),c=1/Math.max(a[4]-a[3],1e-6),p=a[0]*c*He,d=a[1]*c*He,z=a[2]*c*He,x=p*t;return[p+tt[0],Math.cos(x)*d-Math.sin(x)*z+tt[1],Math.sin(x)*d+Math.cos(x)*z+tt[2],c]}const wt=28,zt=3;function q0(n,e){const t=new ot(n,e,{nestReach:.33,rules:{deform:`${wn}
fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f {
  let q = conform(p.xyz, 0);
  // 放大得太厉害的地方（趋向无穷远）剪掉，先变细再消失
  let most = select(4.2, 8.0, (tag.y >> 24u) > 80u && (tag.y >> 24u) < 140u);
  return vec4f(q.xyz, select(p.w * q.w * smoothstep(most, most * 0.75, q.w), select(-E.page[14].x, -1.0, q.w > 2.6), p.w == 0.0));
}`,room:`${wn}
fn roomFor(p: vec3f) -> f32 {
  let q = conform(p, 7);
  // 距离要换回眼前的尺度；枝条因放大过头而剪掉的地方，叶子留着
  return max(smoothstep(0.001, 0.012, nestDistance(q.xyz) / max(q.w, 1e-3)), smoothstep(0.42, 0.28, q.w));
}`}}),s=at(),r={time:0,play:!0,speed:1,phase:-1,sun:24,sunSide:12,light:1,ambient:1,fstop:2.8,exposure:1,fog:1};let o=Me.get("turn")??"evert";bt.some(i=>i.id===o)||(o="evert"),e.choices([...bt],i=>{o=bt[i].id,r.time=0,r.phase>=0&&(r.phase=0)})(bt.findIndex(i=>i.id===o));const c={phase:0};e.slider(c,"phase","相位",0,360,1,()=>{r.play=!1,r.time=zt/2+c.phase/360*(wt-zt)}),e.slider(r,"speed","快慢",0,3,.05),e.toggle(r,"play","播放"),e.slider(r,"sun","太阳高度",6,75,.5,()=>t.lightMoved=!0),e.slider(r,"sunSide","太阳方位",-90,90,.5,()=>t.lightMoved=!0),e.slider(r,"light","阳光",0,2,.01),e.slider(r,"ambient","天光",0,2,.01),e.slider(r,"fog","雾",0,3,.01),e.slider(r,"fstop","光圈",1,16,.1),e.slider(r,"exposure","曝光",.3,2,.01);const p=t.geo,d=[];for(let i=0;i<p.strandPoints;i+=97)d.push([p.points[i*4],p.points[i*4+1],p.points[i*4+2]]);const z=[0,-.42,.36],x=[0,.03,-.01];let M="";const m={...t.light};return{loop:wt,state:r,resize:(i,S)=>{t.resize(i,S)},draw(i,S,b,v){const w=Math.min(1,Math.max(0,(r.time-zt/2)/(wt-zt))),T=w-Math.sin(w*Math.PI*2)/(Math.PI*2)*.75,U=r.play?T*2*Math.PI:w*2*Math.PI;r.play&&(c.phase=U*180/Math.PI);const R=S0(o,U),f=o==="wring"?11*Math.sin(U)*.085/.085:0,l=bn(R,f),k=bn(M0(R),0);for(let g=0;g<7;g++)t.page(g,l[g*4],l[g*4+1],l[g*4+2],l[g*4+3]),t.page(7+g,k[g*4],k[g*4+1],k[g*4+2],k[g*4+3]);const y=o+U.toFixed(5);y!==M&&(t.nestMoved=!0,t.lightMoved=!0,M=y);let h=[0,0,0],L=0;const F=[];for(const g of d){const A=L0(g,R,f);A[3]>3||(F.push([A[0],A[1],A[2]]),h=_(h,[A[0],A[1],A[2]]),L++)}h=E(h,1/Math.max(L,1));const I=Math.sqrt(F.reduce((g,A)=>g+Le(Q(A,h))**2,0)/Math.max(L,1)),V=Math.sin(U/2)**2,D=X(1,Math.min(1.5,Math.max(1,I/.105)),V),u=_(x,E(h,.55*V));t.page(14,Math.min(1,V*2.2)),t.page(15,V*.85),t.orbit.set(_(u,E(Q(z,x),D)),u),t.focusOn=_([0,0,.01],E(h,V));const q=r.sun*Math.PI/180,P=r.sunSide*Math.PI/180;t.light.sun=C([Math.sin(P)*Math.cos(q),Math.cos(P)*Math.cos(q),Math.sin(q)]),t.light.sunCol=E(m.sunCol,r.light),t.light.ambUp=E(m.ambUp,r.ambient),t.light.ambLow=E(m.ambLow,r.ambient),t.light.ambSun=E(m.ambSun,r.ambient),t.light.fog=m.fog*r.fog,t.fstop=r.fstop,t.post.look={...s,exposure:s.exposure*r.exposure},t.render(i,S,r.time,r.time/wt,b,v)}}}const Be=12,Xt=[[.13,-.045,.045],[-.135,0,.03],[-.02,.13,.055]],E0={warp:`
/// 折向碗的强度：够得着的范围里全折，往外渐渐放开，空间只被拉长、不会撕开
fn grip(r: f32) -> f32 { return E.page[0].w * (1.0 - smoothstep(0.62, 1.0, r / max(E.page[1].w, 1e-3))); }
fn warp(p: vec3f) -> vec3f {
  let B = E.page[0].xyz; let K = E.page[1];
  let v = p - B; let r = max(length(v), 1e-5);
  let w = grip(r);
  if (w <= 0.0) { return p; }
  // 从正下方量起的角：0 在碗底，张角之内铺满；开方让下面的枝叶沿碗壁爬上去
  let below = acos(clamp(-v.z / r, -1.0, 1.0));
  let ang = mix(below, K.x * pow(below / PI, 0.58), w);
  let rad = mix(r, K.y * (1.0 + r * K.z), w);          // 越远的压在壁的越外层
  let flat0 = v.xy / max(length(v.xy), 1e-5);
  return B + vec3f(flat0 * sin(ang), -cos(ang)) * rad;
}`,sky:`
fn stageSky(d0: vec3f) -> vec3f {
  // 远处也被拉过来：视线朝碗心弯，相当于看到更外面的天
  let c = normalize(E.page[0].xyz - F.eye.xyz);
  let a = acos(clamp(dot(d0, c), -1.0, 1.0));
  let side = normalize(d0 - c * dot(d0, c) + vec3f(1e-5, 0.0, 0.0));
  let b = a * (1.0 + 4.5 * E.page[0].w * min(E.page[1].w, 1.0) * exp(-a * a * 4.0));
  return farWood(c * cos(b) + side * sin(b));
}`},P0=`
struct Finch { x: vec4f, y: vec4f, z: vec4f, at: vec4f };  // 轴与位置；w: 翅根角, 翅尖角, 收拢, 大小
@group(1) @binding(0) var<uniform> B: Finch;
struct O { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) l: vec3f, @location(2) uv: vec2f, @location(3) @interpolate(flat) part: u32 };
const CR = array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));
fn put(l: vec3f, uv: vec2f, part: u32) -> O {
  var o: O;
  o.p = B.at.xyz + (B.x.xyz * l.x + B.y.xyz * l.y + B.z.xyz * l.z) * B.at.w;
  o.pos = F.viewProj * vec4f(o.p, 1.0); o.l = l; o.uv = uv; o.part = part;
  return o;
}
/// 侧影：t 从尾根到喙尖；返回 (x, 半径, 中心高)
fn outline(t: f32) -> vec3f {
  let body = 0.0195 * pow(sin(PI * sat(t / 0.80)), 0.72) * (1.0 - 0.25 * smoothstep(0.35, 0.75, t));
  let head = 0.0128 * sqrt(max(1.0 - pow((t - 0.79) / 0.125, 2.0), 0.0));
  let beak = 0.0042 * sat((1.0 - t) / 0.10) * step(0.86, t);
  let r = max(max(body * step(t, 0.80), head), beak);
  return vec3f(mix(-0.045, 0.062, t), r, mix(0.024, 0.042, smoothstep(0.35, 0.85, t)) - 0.003 * smoothstep(0.88, 1.0, t));
}
@vertex fn bodyVS(@builtin(vertex_index) vi: u32) -> O {
  var c = CR; let k = c[vi % 6u]; let cell = vi / 6u;
  let t = f32(cell / 22u + k.y) / 40.0; let a = f32(cell % 22u + k.x) / 22.0 * TAU;
  let g = outline(t);
  return put(vec3f(g.x, cos(a) * g.y, g.z + sin(a) * g.y * 0.96), vec2f(a, t), 0u);
}
/// 翅与尾：一张张薄片。part 1/2 左右翅，3 尾，4 腿
@vertex fn sheetVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> O {
  var c = CR; let k = c[vi % 6u]; let cell = vi / 6u;
  let s = f32(cell / 8u + k.y) / 12.0; let q = f32(cell % 8u + k.x) / 8.0;
  if (ii < 2u) {
    let side = 1.0 - 2.0 * f32(ii);
    let span = 0.088;
    // 翼展 s，弦 q；外形是一条前缘弧加一条带指的后缘
    let lead = 0.012 - 0.030 * s * s; let chord = 0.042 * pow(1.0 - pow(s, 2.6), 0.6) * (1.0 - 0.07 * abs(sin(s * 25.0)) * q);
    let ang = mix(B.x.w, B.y.w, s);
    let open = vec3f(lead - chord * q, side * (0.011 + span * s * cos(ang * (0.4 + 0.6 * s))), 0.037 + span * s * sin(ang) + 0.004 * sin(PI * q));
    // 收起来：翼展向后折，贴着身侧
    let shut = vec3f(0.014 - 0.062 * s - 0.010 * q, side * (0.0155 + 0.0035 * sin(PI * s) - 0.010 * s - 0.004 * q * q), 0.036 - 0.016 * q * (1.0 - s) - 0.004 * s);
    return put(mix(open, shut, B.z.w), vec2f(s, q), 1u + ii);
  }
  if (ii == 2u) {
    let w = (q * 2.0 - 1.0);
    let l = vec3f(-0.036 - 0.052 * s * (1.0 - 0.10 * (1.0 - w * w) * s), w * mix(0.0045, 0.0125, s), 0.027 + 0.006 * s - 0.002 * w * w);
    return put(l, vec2f(s, q), 3u);
  }
  let side = f32(ii) * 2.0 - 7.0;
  let a = q * TAU;
  return put(vec3f(0.004 - 0.004 * s + cos(a) * 0.0007, side * 0.005 + sin(a) * 0.0007, 0.015 * (1.0 - s)), vec2f(s, q), 4u);
}
@fragment fn birdFS(v: O) -> @location(0) vec4f {
  var n = normalize(cross(dpdx(v.p), dpdy(v.p)));
  let e = normalize(F.eye.xyz - v.p); if (dot(n, e) < 0.0) { n = -n; }
  if (v.part == 0u) {
    let a = v.uv.x; let s = normalize(B.y.xyz * cos(a) + B.z.xyz * sin(a) + B.x.xyz * 0.15 * (v.uv.y - 0.5));
    n = normalize(mix(n, s, 0.8)); if (dot(n, e) < 0.0) { n = normalize(n + e * 0.2); }
  }
  let back = vec3f(0.15, 0.19, 0.36); let breast = vec3f(0.92, 0.46, 0.30); let belly = vec3f(0.86, 0.78, 0.76);
  var c = back; var thin = 0.0;
  if (v.part == 0u) {
    let up = sin(v.uv.x);
    let front = smoothstep(0.40, 0.72, v.uv.y);
    c = mix(mix(belly, breast, front), back, smoothstep(-0.05, 0.30, up + 0.35 * front * (v.uv.y - 0.6)));
    c *= 0.82 + 0.36 * vnoise(v.l * 900.0);
    if (v.uv.y > 0.905) { c = vec3f(0.05, 0.04, 0.05); }
    // 眼睛
    let d = length(vec3f(v.l.x - 0.0435, abs(v.l.y) - 0.0098, v.l.z - 0.0455));
    c = mix(c, vec3f(0.008), smoothstep(0.0032, 0.0025, d));
    if (d < 0.0012) { return vec4f(1.6); }
  } else if (v.part < 4u) {
    let rib = 0.75 + 0.25 * smoothstep(0.1, 0.4, abs(fract(select(v.uv.y * 5.0 + v.uv.x * 6.0 * v.uv.y, v.uv.y * 7.0, v.part == 3u)) - 0.5));
    c = mix(vec3f(0.17, 0.23, 0.44), vec3f(0.05, 0.055, 0.11), smoothstep(0.25, 0.9, v.uv.y + 0.3 * v.uv.x)) * rib;
    thin = 0.35;
  } else { c = vec3f(0.12, 0.07, 0.05); }
  let sun = E.sunCol.rgb * (dapple(v.p) * 0.5 + 0.5);
  let nl = dot(n, E.sun.xyz);
  var o = c * (ambient(n) * 1.1 + sun * (max(nl, 0.0) + thin * max(-nl, 0.0)) / PI);
  o += sun * pow(1.0 - sat(dot(n, e)), 3.0) * 0.035 * (0.3 + sat(nl + 0.5));
  return vec4f(misted(o, v.p, F.eye.xyz), 1.0);
}`;function A0(n){const e=Math.floor(n/Be)%3,t=n-Math.floor(n/Be)*Be,s=Xt[e],r=e===1?-1:1,o=[[r*1.15,.45,.62],[r*.62,-.1,.42],_(s,[r*.16,-.05,.16]),s],a=u=>{const q=de(o[0],o[1],u),P=de(o[1],o[2],u),g=de(o[2],o[3],u);return de(de(q,P,u),de(P,g,u),u)},c=3,p=1-(1-Math.min(t/c,1))**1.75;let d=a(p);const z=C([-r*.62,-.78,0]),x=1-K(c-.5,c+.05,t),M=C(Q(a(Math.min(1,p+.01)),a(Math.max(0,p-.01)))),m=C(_(E([M[0],M[1],M[2]*.4],x),E(z,1-x+.001))),i=K(c,c+.45,t),S=K(-.35,.1,Math.sin(t*5.4+.6)),b=t*Math.PI*2*10,v=K(c-.75,c-.45,t),w=X(.12+.75*Math.sin(b)*S,.85+.22*Math.sin(b),v)*(1-i),T=X(.08+1.05*Math.sin(b-.95)*S,1.15+.3*Math.sin(b-.8),v)*(1-i),U=.55*v*(1-i)-.1*i+.12,R=K(3.6,4.4,t)*(1-K(9.35,11.9,t)),f=.05+1.02*K(3.6,7.3,t),l=K(7.5,8.9,t),k=K(8.75,9.4,t),y=_(s,[0,0,.062]);d=de(d,_(y,[0,0,-.026]),l);const h=i*(1-l)*.35*Math.sin(Math.floor(t*1.7)*2.4)*K(0,.18,Ne(t*1.7,1)),L=je(m,[0,0,1],h),F=C(re([0,0,1],L)),I=je(L,F,-U),V=re(I,F),D=-r*.5*Math.sin(Math.min(t/c,1)*Math.PI)*x;return{at:d,X:I,Z:je(V,I,D),root:w,tip:T,fold:i,size:(1-.35*l)*(1-k)*1.25,B:y,pull:R,open:X(Math.PI*.56,Math.PI,l),shell:.088*(1-.96*k),reach:f,wall:X(1.15,.6,l)}}function F0(n,e){const t=new ot(n,e,{nest:!1,rules:E0,bush:{perches:Xt,shoots:2150,flowers:.34,clear:i=>Xt.every(S=>Math.hypot(i[0]-S[0],i[1]-S[1],i[2]-S[2]-.035)>.062)}}),s=n.uniform(16),r=n.layout("u","render"),o=n.pipeLayout(t.L0,r),a=t.code+P0,c=n.render({code:a,vs:"bodyVS",fs:"birdFS",layout:o}),p=n.render({code:a,vs:"sheetVS",fs:"birdFS",layout:o}),d=n.group(r,[s]);let z=1;t.drawExtra=i=>{z<.01||(i.setBindGroup(1,d),i.setPipeline(c),i.draw(880*6),i.setPipeline(p),i.draw(576,5))};const x=at(),M={...t.light},m={time:0,play:!0,speed:1,pull:1,exposure:1,wind:1};return e.slider(m,"time","时刻",0,Be*3,.01,()=>m.play=!1),e.slider(m,"speed","快慢",0,3,.05),e.toggle(m,"play","播放"),e.slider(m,"pull","拉力",0,1,.01),e.slider(m,"wind","风",0,3,.05),e.slider(m,"exposure","曝光",.3,2,.01),{loop:Be*3,state:m,resize:(i,S)=>{t.resize(i,S)},draw(i,S,b,v){const w=A0(Ne(m.time,Be*3));t.page(0,...w.B,w.pull*m.pull),t.page(1,w.open,w.shell,w.wall/1,w.reach),z=w.size;const T=re(w.Z,w.X);s.v(0,...w.X,w.root).v(1,...T,w.tip).v(2,...w.Z,w.fold).v(3,...w.at,w.size).push(),t.light.wind=m.wind,t.light.ambLow=E(M.ambLow,1+1.6*w.pull),t.light.ambUp=E(M.ambUp,1+.6*w.pull),t.focusOn=ye([0,0,.02],w.B,.6),t.post.look={...x,exposure:x.exposure*m.exposure},t.render(i,S,m.time,Ne(m.time,Be*3)/(Be*3),b,v)}}}const zn={index:()=>Ge("梦林","一只鸟在林间的光束里飞",a0),nest:()=>Ge("鸟巢","把巢由内向外翻过来",q0),flight:()=>Ge("飞迹","枝条是冻住的飞行轨迹",k0),pocket:()=>Ge("口袋","小鸟把森林折成一只巢",F0),moon:()=>Ge("月眠","月亮落进巢里，醒来是太阳",y0),fireflies:()=>Ge("流萤","每一只都是一盏真的灯",w0)};(zn[Qt()]??zn.index)();Yt()&&addEventListener("hashchange",()=>location.reload());
