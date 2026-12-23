(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))s(r);new MutationObserver(r=>{for(const o of r)if(o.type==="childList")for(const a of o.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&s(a)}).observe(document,{childList:!0,subtree:!0});function t(r){const o={};return r.integrity&&(o.integrity=r.integrity),r.referrerPolicy&&(o.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?o.credentials="include":r.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function s(r){if(r.ep)return;r.ep=!0;const o=t(r);fetch(r.href,o)}})();const me=Math.PI*2,O=(n,e)=>[n[0]+e[0],n[1]+e[1],n[2]+e[2]],le=(n,e)=>[n[0]-e[0],n[1]-e[1],n[2]-e[2]],A=(n,e)=>[n[0]*e,n[1]*e,n[2]*e],Se=(n,e,t)=>[n[0]+e[0]*t,n[1]+e[1]*t,n[2]+e[2]*t],Ee=(n,e)=>n[0]*e[0]+n[1]*e[1]+n[2]*e[2],ge=(n,e)=>[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],Re=n=>Math.hypot(n[0],n[1],n[2]),I=n=>{const e=Re(n)||1;return[n[0]/e,n[1]/e,n[2]/e]},re=(n,e,t)=>n+(e-n)*t,qe=(n,e,t)=>[re(n[0],e[0],t),re(n[1],e[1],t),re(n[2],e[2],t)],pe=(n,e=0,t=1)=>Math.min(t,Math.max(e,n)),ue=(n,e,t)=>{const s=pe((t-n)/(e-n));return s*s*(3-2*s)},Ge=(n,e)=>(n%e+e)%e,jt=n=>I(Math.abs(n[2])<.9?ge(n,[0,0,1]):ge(n,[1,0,0])),kt=(n,e,t)=>{const s=Math.cos(t),r=Math.sin(t),o=Ee(e,n)*(1-s),a=ge(e,n);return[n[0]*s+a[0]*r+e[0]*o,n[1]*s+a[1]*r+e[1]*o,n[2]*s+a[2]*r+e[2]*o]};function o0(n,e){const t=new Float32Array(16);for(let s=0;s<4;s++)for(let r=0;r<4;r++)t[s*4+r]=n[r]*e[s*4]+n[4+r]*e[s*4+1]+n[8+r]*e[s*4+2]+n[12+r]*e[s*4+3];return t}function a0(n,e,t=[0,0,1]){const s=I(le(e,n)),r=I(ge(s,Math.abs(Ee(s,t))>.999?[0,1,0]:t)),o=ge(r,s);return{m:new Float32Array([r[0],o[0],-s[0],0,r[1],o[1],-s[1],0,r[2],o[2],-s[2],0,-Ee(r,n),-Ee(o,n),Ee(s,n),1]),r,u:o,f:s}}function i0(n,e,t,s){const r=new Float32Array(16);return r[0]=1/(n*e),r[5]=1/n,r[10]=s/(t-s),r[11]=-1,r[14]=t*s/(t-s),r}class ht{s;constructor(e){this.s=e>>>0}u(){this.s=this.s+2654435769>>>0;let e=this.s;return e=Math.imul(e^e>>>16,569420461),e=Math.imul(e^e>>>15,1935289751),((e^e>>>15)>>>0)/4294967296}range(e,t){return e+(t-e)*this.u()}g(){return Math.sqrt(-2*Math.log(1-this.u()))*Math.cos(me*this.u())}sign(){return this.u()<.5?-1:1}dir(){const e=this.range(-1,1),t=this.u()*me,s=Math.sqrt(1-e*e);return[s*Math.cos(t),s*Math.sin(t),e]}}function nt(n){const e=Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])||1;let t=n[0]/e,s=n[1]/e;if(n[2]<0){const o=t;t=(1-Math.abs(s))*(o>=0?1:-1),s=(1-Math.abs(o))*(s>=0?1:-1)}const r=o=>Math.round((o*.5+.5)*65535);return(r(t)|r(s)<<16)>>>0}const ut=(n,e,t,s)=>{const r=o=>Math.round(pe(o)*255);return(r(n)|r(e)<<8|r(t)<<16|r(s)<<24)>>>0},dt=`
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
`;class Mn{u;viewProj;r=[1,0,0];up=[0,0,1];f=[0,1,0];tanX=1;tanY=1;eye=[0,0,0];constructor(e){this.u=e.uniform(36)}set(e,t,s,r,o,a,c,u,d,z=[0,0,1]){const h=a0(e,t,z),M=r/o;this.viewProj=o0(i0(s,M,a,c),h.m);const v=s*M;Object.assign(this,{r:h.r,up:h.u,f:h.f,tanX:v,tanY:s,eye:e}),this.u.set(0,this.viewProj),this.u.v(4,...e,u).v(5,h.r[0]*v,h.r[1]*v,h.r[2]*v,r),this.u.v(6,h.u[0]*s,h.u[1]*s,h.u[2]*s,o).v(7,...h.f,2*s/o).v(8,a,c,d),this.u.push()}sees(e,t){const s=[e[0]-this.eye[0],e[1]-this.eye[1],e[2]-this.eye[2]],r=s[0]*this.f[0]+s[1]*this.f[1]+s[2]*this.f[2];if(r<-t)return!1;const o=Math.abs(s[0]*this.r[0]+s[1]*this.r[1]+s[2]*this.r[2]),a=Math.abs(s[0]*this.up[0]+s[1]*this.up[1]+s[2]*this.up[2]);return o-r*this.tanX<t*Math.hypot(1,this.tanX)&&a-r*this.tanY<t*Math.hypot(1,this.tanY)}}const c0=`// 所有着色器共用的小函数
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
`,Pe="rgba16float",pt="depth32float",Et=4;class l0{constructor(e){this.canvas=e}canvas;device;ctx;format;linear;linearRepeat;aniso;compare;errors=[];modules=new Map;async init(){if(!navigator.gpu)throw new Error("这个浏览器还不支持 WebGPU，请用新版 Chrome、Edge 或 Safari 26 以上打开。");const e=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!e)throw new Error("没有找到可用的显卡（WebGPU adapter）。");const t=e.limits;this.device=await e.requestDevice({requiredLimits:{maxStorageBufferBindingSize:Math.min(t.maxStorageBufferBindingSize,1<<29),maxBufferSize:Math.min(t.maxBufferSize,1<<29),maxColorAttachmentBytesPerSample:Math.min(t.maxColorAttachmentBytesPerSample,64)}}),this.device.addEventListener("uncapturederror",r=>this.fail(r.error.message)),this.ctx=this.canvas.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.ctx.configure({device:this.device,format:this.format,alphaMode:"opaque"});const s=r=>this.device.createSampler(r);this.linear=s({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.linearRepeat=s({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat",addressModeW:"repeat"}),this.aniso=s({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat",maxAnisotropy:4}),this.compare=s({magFilter:"linear",minFilter:"linear",compare:"less-equal"})}fail(e){this.errors.push(e),this.errors.length<8&&console.error(e)}buffer(e,t){const s=typeof e=="number"?e:e.byteLength,r=this.device.createBuffer({size:Math.max(16,s+3&-4),usage:t|GPUBufferUsage.COPY_DST});return typeof e!="number"&&this.write(r,e),r}storage(e,t=0){return this.buffer(e,GPUBufferUsage.STORAGE|t)}index(e){return this.buffer(e,GPUBufferUsage.INDEX)}uniform(e){return new Qt(this,e)}write(e,t,s=0){this.device.queue.writeBuffer(e,s,t.buffer,t.byteOffset,t.byteLength)}target(e,t,s=Pe,r={}){let o=GPUTextureUsage.RENDER_ATTACHMENT|(r.usage??0);return(!r.samples||r.samples===1)&&(o|=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC),r.storage&&(o|=GPUTextureUsage.STORAGE_BINDING),this.device.createTexture({size:[Math.max(1,e|0),Math.max(1,t|0)],format:s,usage:o,sampleCount:r.samples??1,mipLevelCount:r.mips??1})}volume(e,t,s,r){return this.device.createTexture({size:[e,t,s],dimension:"3d",format:r,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.COPY_DST})}module(e){let t=this.modules.get(e);if(!t){const s=c0+`
`+e;t=this.device.createShaderModule({code:s}),t.getCompilationInfo().then(r=>{for(const o of r.messages)o.type==="error"&&this.fail(`WGSL ${o.lineNum}: ${o.message}
${s.split(`
`).slice(Math.max(0,o.lineNum-3),o.lineNum+1).join(`
`)}`)}),this.modules.set(e,t)}return t}compute(e,t="main",s){return this.device.createComputePipeline({layout:s??"auto",compute:{module:this.module(e),entryPoint:t}})}screen(e,t,s="fs",r){const o=this.module(e);return this.device.createRenderPipeline({layout:"auto",vertex:{module:o,entryPoint:"fullscreen"},fragment:{module:o,entryPoint:s,targets:t.map(a=>({format:a,blend:r}))},primitive:{topology:"triangle-list"}})}render(e){const t=this.module(e.code),s=e.targets??[Pe];return this.device.createRenderPipeline({layout:e.layout??"auto",vertex:{module:t,entryPoint:e.vs??"vs",constants:e.constants},fragment:e.fs===null?void 0:{module:t,entryPoint:e.fs??"fs",targets:s.map(r=>({format:r,blend:e.blend}))},primitive:{topology:e.topology??"triangle-list",cullMode:e.cull??"none"},multisample:{count:e.samples??Et,alphaToCoverageEnabled:e.a2c??!1},depthStencil:e.depth===null?void 0:{format:pt,depthWriteEnabled:e.depth?.write??!0,depthCompare:e.depth?.compare??"less",depthBias:e.depth?.bias??0,depthBiasSlopeScale:e.depth?.slope??0}})}layout(e,t){const s=t==="render"?GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT:GPUShaderStage.COMPUTE,r=o=>{switch(o){case"u":return{buffer:{type:"uniform"}};case"s":return{buffer:{type:"read-only-storage"}};case"w":return{buffer:{type:"storage"}};case"t":return{texture:{sampleType:"float"}};case"n":return{texture:{sampleType:"unfilterable-float"}};case"d":return{texture:{sampleType:"depth"}};case"m":return{texture:{sampleType:"depth",multisampled:!0}};case"c":return{sampler:{type:"comparison"}};case"o":return{storageTexture:{access:"write-only",format:Pe}};case"l":return{sampler:{type:"filtering"}};default:return{texture:{sampleType:"float",viewDimension:"3d"}}}};return this.device.createBindGroupLayout({entries:[...e].map((o,a)=>({binding:a,visibility:s,...r(o)}))})}pipeLayout(...e){return this.device.createPipelineLayout({bindGroupLayouts:e})}group(e,t){return this.device.createBindGroup({layout:e,entries:t.map((s,r)=>({binding:r,resource:s instanceof Qt?{buffer:s.gpu}:s instanceof GPUBuffer?{buffer:s}:s}))})}bind(e,t,s){const r=Array.isArray(s)?s.map((o,a)=>[a,o]):Object.entries(s).map(([o,a])=>[+o,a]);return this.device.createBindGroup({layout:e.getBindGroupLayout(t),entries:r.map(([o,a])=>{const c=a instanceof Qt?{buffer:a.gpu}:a instanceof GPUBuffer?{buffer:a}:a;return{binding:o,resource:c}})})}}const Ye={color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"add"}};class Qt{constructor(e,t){this.g=e,this.f=new Float32Array(Math.ceil(t/4)*4),this.gpu=e.buffer(this.f.byteLength,GPUBufferUsage.UNIFORM)}g;f;gpu;set(e,t){return this.f.set(t,e),this}v(e,t,s=0,r=0,o=0){return this.f[e*4]=t,this.f[e*4+1]=s,this.f[e*4+2]=r,this.f[e*4+3]=o,this}push(){this.g.write(this.gpu,this.f)}}const Jt=`
${dt}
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
}`,En=`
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
}`,f0=`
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
}`,Kt=()=>({exposure:1,contrast:1,saturation:1,bloom:.2,threshold:.9,white:[1,1,1],vignette:.3,cool:[1,1,1],warm:[1,1,1],grain:.012,toe:[0,0,0],crush:0});class Sn{constructor(e,t,s){this.g=e,this.frame=t,this.lens=s,this.lensU=e.uniform(4),this.gradeU=e.uniform(20),this.bloomU=[e.uniform(4),e.uniform(4)];const r={color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"add"}};this.pipes={shrink:e.screen(Jt,[Pe],"shrink"),gather:e.screen(Jt,[Pe],"gather"),compose:e.screen(Jt,[Pe],"compose"),down:e.screen(En,[Pe],"down"),up:e.screen(En,[Pe],"up",r),finish:e.screen(f0,[e.format])}}g;frame;lens;w=0;h=0;colorMS;depthMS;hdr;look=Kt();over=null;lensed;lensU;gradeU;bloomU;lensPasses=[];bloomPasses=[];finish;pipes;owned=[];resize(e,t){if(e===this.w&&t===this.h)return!1;this.w=e,this.h=t,this.owned.forEach(h=>h.destroy()),this.owned=[];const s=this.g,r=(h,M)=>{const v=s.target(h,M);return this.owned.push(v),v};this.colorMS=s.target(e,t,Pe,{samples:Et}),this.depthMS=s.target(e,t,pt,{samples:Et,usage:GPUTextureUsage.TEXTURE_BINDING}),this.owned.push(this.colorMS,this.depthMS),this.hdr=r(e,t);let o=this.hdr;this.lensPasses=[];const a=this.pipes;if(this.lens){const h=r(e/2,t/2),M=r(e/2,t/2),v=r(e,t),l=this.depthMS.createView();this.lensPasses=[{p:a.shrink,b:s.bind(a.shrink,0,{0:this.frame.u,1:this.lensU,2:this.hdr.createView(),3:l}),to:h.createView()},{p:a.gather,b:s.bind(a.gather,0,{1:this.lensU,2:h.createView(),4:s.linear}),to:M.createView()},{p:a.compose,b:s.bind(a.compose,0,{0:this.frame.u,1:this.lensU,2:this.hdr.createView(),3:l,4:s.linear,5:M.createView()}),to:v.createView()}],o=v}this.lensed=o,this.bloomPasses=[];const c=[];let u=e,d=t,z=o;for(let h=0;h<6&&Math.min(u,d)>12;h++){u=Math.max(1,u>>1),d=Math.max(1,d>>1);const M=r(u,d);this.bloomPasses.push({p:a.down,b:s.bind(a.down,0,[z.createView(),s.linear,this.bloomU[h===0?0:1]]),to:M.createView()}),c.push(M),z=M}for(let h=c.length-1;h>0;h--)this.bloomPasses.push({p:a.up,b:s.bind(a.up,0,[c[h].createView(),s.linear]),to:c[h-1].createView(),add:!0});return this.finish=s.bind(a.finish,0,[o.createView(),c[0].createView(),s.linear,this.gradeU]),!0}begin(e,t=[0,0,0,1]){return e.beginRenderPass({colorAttachments:[{view:this.colorMS.createView(),resolveTarget:this.hdr.createView(),loadOp:"clear",storeOp:"discard",clearValue:t}],depthStencilAttachment:{view:this.depthMS.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}})}focus(e,t,s){this.lensU.v(0,e,t,s).push()}run(e,t,s){const r=this.look;this.bloomU[0].v(0,r.threshold,1).push(),this.bloomU[1].v(0,0,0).push(),this.gradeU.v(0,r.exposure,r.contrast,r.saturation,r.bloom).v(1,...r.white,r.vignette).v(2,...r.cool,r.grain).v(3,...r.warm,t%512).v(4,...r.toe,r.crush).push();for(const o of this.lensPasses)this.pass(e,o);this.over?.(e,this.lensed.createView());for(const o of this.bloomPasses)this.pass(e,o);this.pass(e,{p:this.pipes.finish,b:this.finish,to:s})}pass(e,t){const s=e.beginRenderPass({colorAttachments:[{view:t.to,loadOp:t.add?"load":"clear",storeOp:"store"}]});s.setPipeline(t.p),s.setBindGroup(0,t.b),s.draw(3),s.end()}}const u0=[["index","梦林","穿过光束的飞鸟"],["beech","水青冈","四季流转的林子"],["nest","鸟巢","由内向外翻转"],["flight","飞迹","枝条化作鸟群"],["pocket","口袋","把森林折起来"],["moon","月眠","月亮落进巢里"],["fireflies","流萤","千盏真实的灯"]],be=(n,e="",t="")=>{const s=document.createElement(n);return e&&(s.className=e),t&&(s.textContent=t),s},Fe=new URLSearchParams(location.search),Ln=()=>document.documentElement.dataset.single==="1";function qn(){return Ln()?location.hash.slice(1)||"index":document.documentElement.dataset.page||"index"}class p0{canvas;hud=be("div","hud");top=be("div","top");veil=be("div","veil");panel=be("details","panel");meter=be("p","meter");into=this.panel;syncs=[];constructor(e,t){document.title=`${e} · 梦巢`,this.canvas=be("canvas"),this.canvas.setAttribute("role","img"),this.canvas.setAttribute("aria-label",`${e}：${t}`);const s=be("nav","pages"),r=qn();for(const[c,u,d]of u0){const z=be("a",c===r?"on":"",u);z.href=Ln()?`#${c}`:`./${c}.html`,z.title=d,c===r&&z.setAttribute("aria-current","page"),s.append(z)}const o=be("button","full","全屏");o.onclick=()=>this.fullscreen(),this.panel.append(be("summary","","调节")),this.hud.append(this.top,this.panel,s,o);const a=be("div","ring");a.append(be("i"),be("i"),be("i")),this.veil.append(a,be("p","","正在编织梦境")),document.body.append(this.canvas,this.hud,this.veil),Fe.has("clean")&&(this.hud.hidden=!0),addEventListener("keydown",c=>{c.target instanceof HTMLInputElement||c.metaKey||c.ctrlKey||((c.key==="f"||c.key==="F")&&this.fullscreen(),(c.key==="h"||c.key==="H")&&(this.hud.hidden=!this.hud.hidden))})}status(e){this.meter.isConnected||this.panel.append(this.meter),this.meter.textContent=e}fullscreen(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})}ready(){this.veil.classList.add("gone"),setTimeout(()=>this.veil.remove(),1200)}fail(e){this.veil.classList.remove("gone"),this.veil.replaceChildren(be("p","bad",e)),this.veil.isConnected||document.body.append(this.veil)}group(e,t=!1){const s=be("details","group");s.open=t,s.append(be("summary","",e)),this.panel.append(s),this.into=s}color(e,t,s){const r=be("label","row tick"),o=be("input");o.type="color";const a=e,c=()=>o.value=`#${a[t].map(u=>Math.round(u*255).toString(16).padStart(2,"0")).join("")}`;o.oninput=()=>a[t]=[1,3,5].map(u=>parseInt(o.value.slice(u,u+2),16)/255),r.append(be("span","",s),o),this.into.append(r),this.syncs.push(c),c()}button(e,t){const s=be("button","act",e);s.onclick=t,this.into.append(s)}slider(e,t,s,r,o,a,c){const u=be("label","row"),d=be("input");Object.assign(d,{type:"range",min:`${r}`,max:`${o}`,step:`${a}`});const z=be("output"),h=()=>{const M=e[t];(document.activeElement!==d||+d.value!==M)&&(d.value=`${M}`),z.textContent=M.toFixed(a>=1?0:a>=.1?1:2)};return d.oninput=()=>{e[t]=+d.value,h(),c?.()},u.append(be("span","",s),d,z),this.into.append(u),this.syncs.push(h),h(),u}toggle(e,t,s,r){const o=be("label","row tick"),a=be("input");a.type="checkbox";const c=()=>a.checked=e[t];a.onchange=()=>{e[t]=a.checked,r?.()},o.append(be("span","",s),a),this.into.append(o),this.syncs.push(c),c()}choices(e,t){const s=be("div","choices"),r=e.map((a,c)=>{const u=be("button","",a.name);return u.title=a.hint,u.onclick=()=>(o(c),t(c)),s.append(u),u}),o=a=>r.forEach((c,u)=>c.setAttribute("aria-pressed",`${u===a}`));return this.top.append(s),o}sync(){this.panel.open&&this.syncs.forEach(e=>e())}}const Kn=`// 梦境森林的公共部分：世界参数、太阳空间、光照查询。接在 FRAME_WGSL 之后使用。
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
`,d0=n=>`
${dt}
${n}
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
}`,v0=105,vn=12,hn=5,Tn=v0*2+vn+hn;function h0(n){return{phase:me*14*(n-.96*Math.sin(2*me*n+.9)/(2*me)),effort:.5-.5*.96*Math.cos(2*me*n+.9)}}function en(n,e){const t=me*n,s=[1,0,0],r=I(ge(s,e)),o=A(e,7.4+.5*Math.sin(t+1));return O(o,O(A(s,1.55*Math.sin(t)+.25*Math.sin(2*t+.6)),A(r,.35+.95*Math.cos(t+.35))))}class Qn{constructor(e,t,s,r,o=Kn){this.g=e;const a=d0(o);this.buf=e.storage(this.data.byteLength),this.bodyU=e.uniform(16),this.pq=e.render({code:a,vs:"quillVS",fs:"quillFS",samples:Et}),this.pb=e.render({code:a,vs:"bodyVS",fs:"bodyFS",samples:Et}),this.fq=e.bind(this.pq,0,[t,s]),this.fb=e.bind(this.pb,0,[t,s]),this.bq=e.bind(this.pq,1,{0:this.buf,2:r,3:e.linear}),this.bb=e.bind(this.pb,1,{1:this.bodyU,2:r,3:e.linear})}g;data=new Float32Array(Tn*16);buf;bodyU;pq;pb;bq;bb;fq;fb;at=[0,0,0];pose(e,t,s,r,o){const c=en(e-.001,s),u=en(e,s),d=en(e+.001,s),z=O(r,A(le(d,c),1/(2*.001*o))),h=A(O(le(d,u),le(c,u)),1/(.001*o)**2);this.at=O(t,u);const{phase:M,effort:v}=h0(e);this.at[2]-=Math.sin(M-.5)*.05*v;const l=I(O(z,[0,0,.12])),x=I(ge([0,0,1],l)),g=.85*Math.tanh(Ee(h,x)*1.6),m=kt(x,l,-g),q=I(ge(l,m)),V=l;this.bodyU.v(0,...V).v(1,...m).v(2,...q).v(3,...this.at).push();let R=0;const D=this.data,p=(k,y,E,B,C,X,J,i,P)=>{D.set([...k,B,...y,C,...E,X,J,i,P,0],R++*16)},f=(k,y,E)=>O(A(V,k),O(A(m,y),A(q,E)));for(const k of[1,-1]){const B=[O(this.at,f(.1,.055*k,.035))],C=[],X=[],J=.5-.5*Math.cos(M);for(let S=0;S<=24;S++){const W=S/24,w=Math.sin(M-1.25*W)*(.42+.5*W)*v,te=.2-.3*W+w+(1-v)*(.12-.05*Math.sin(me*3*e+W)),N=v*ue(.2,1,Math.cos(M))*.4,G=re(-.1,.42,ue(0,.45,W))-(.62+N)*ue(.45,.95,W),H=f(Math.sin(G),Math.cos(G)*Math.cos(te)*k,Math.cos(G)*Math.sin(te)),Z=I(H);C.push(Z);const ne=I(le(A(V,-1),A(Z,Ee(A(V,-1),Z))));X.push(A(I(ge(Z,ne)),-k)),S<24&&B.push(Se(B[S],Z,.86/24*(1-.1*J*v*W)))}const i=S=>{const W=pe(S)*24,w=Math.min(Math.floor(W),23),te=W-w,N=Se(B[w],le(B[w+1],B[w]),te),G=I(O(A(C[w],1-te),A(C[w+1],te))),H=I(O(A(X[w],1-te),A(X[w+1],te))),Z=I(le(A(V,-1),A(G,Ee(A(V,-1),G))));return{p:N,dir:G,nor:H,back:Z}},P=1+.18*v*J;for(let S=0;S<23;S++){const W=(S+.4)/23,w=i(.06+.94*W),te=1.5*Math.pow(ue(.34,1.02,W),1.1)*P,N=I(O(A(w.back,Math.cos(te)),A(w.dir,Math.sin(te)))),G=re(.36,.4,W)+.17*ue(.45,.8,W)-.1*ue(.9,1,W);p(Se(w.p,w.nor,.003*(S%2)),N,w.nor,G,re(.086,.072,W),0,-k*.14*te*.8,.03+.06*(1-v)*W,S*.37)}const F=[[20,.21,.066,-.006,.004],[22,.13,.054,-.011,0],[24,.075,.048,-.015,.012],[16,.05,.06,.004,.022]];for(const[S,W,w,te,N]of F)for(let G=0;G<S;G++){const H=(G+.5)/S,Z=i(.02+.93*H),ne=1.15*Math.pow(ue(.45,1.05,H),1.3),ce=I(O(A(Z.back,Math.cos(ne)),A(Z.dir,Math.sin(ne))));p(O(Z.p,O(A(Z.nor,te),A(Z.back,-N))),ce,Z.nor,W*(1+.25*ue(.4,.8,H)),w,1,-k*.06*ne,.02,G*.61)}}const L=.3+.12*Math.abs(g);for(let k=0;k<vn;k++){const y=(k/(vn-1)*2-1)*L;p(O(this.at,f(-.26,.018*Math.sin(y)*3,.004+.002*(k%2))),I(f(-Math.cos(y),Math.sin(y),-.03)),q,.3-.03*Math.abs(y),.066,0,.05*y,0,k*.7)}for(let k=0;k<hn;k++){const y=(k/(hn-1)*2-1)*.24;p(O(this.at,f(-.27,.02*y,0)),I(f(-Math.cos(y),Math.sin(y),-.05)),q,1.25-.55*Math.abs(y)*4*.5,.05,3,.12*y,0,k*.23)}this.g.write(this.buf,D)}draw(e){e.setPipeline(this.pb),e.setBindGroup(0,this.fb),e.setBindGroup(1,this.bb),e.draw(432*6),e.setPipeline(this.pq),e.setBindGroup(0,this.fq),e.setBindGroup(1,this.bq),e.draw(72,Tn)}}const Zt=`// 太阳图的读取。第一张只存“沿这条光线最先遇到的叶子有多深”，第二张存从它往后四段距离以内累计遮了多少层。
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
`,m0=`// 空气里的光。先把太阳图烘成一块太阳空间的小体积（每格取一片范围内的平均），再在半分辨率画面上沿视线步进。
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
    lit += exp(-W.fog.w * n); open += exp(-0.085 * n);
  }
  textureStore(volOut, id, vec4f(lit / 16.0, open / 16.0, 0.0, 1.0));
}
`,mn=1024,Un=9,x0=`
@group(0) @binding(0) var<uniform> A: vec4f;
fn aa(d: f32) -> f32 { return sat(0.5 - d * ${mn}.0 * 0.7); }
fn stick(p: vec2f, a: vec2f, b: vec2f, ra: f32, rb: f32) -> f32 {
  let h = sat(dot(p - a, b - a) / dot(b - a, b - a)); return length(p - a - (b - a) * h) - mix(ra, rb, h);
}
/// 中轴：一根左右微折的细枝，t 为 0..1
fn spine(t: f32) -> vec2f {
  let k = t * 8.0; let i = floor(k); let zig = select(-1.0, 1.0, (i32(i) & 1) == 0);
  return vec2f(0.5 + 0.010 * zig * (1.0 - 2.0 * abs(k - i - 0.5)) + 0.02 * sin(t * 3.0), t * 0.74);
}
@fragment fn fs(s: Screen) -> @location(0) vec4f {
  let p = s.uv; var c = vec3f(0.7, 1.0, 0.4); var cov = 0.0;
  if (A.x < 0.5) {
    for (var i = 0; i < 16; i++) {
      let a = spine(f32(i) / 16.0); let b = spine(f32(i + 1) / 16.0); let k = 1.0 - f32(i) / 20.0;
      let m = aa(stick(p, a, b, 0.0052 * k, 0.0048 * k)); c = mix(c, vec3f(0.8, 0.0, 0.3), m); cov = max(cov, m);
    }
    for (var i = 0u; i < 8u; i++) {
      let r = rand4(i + 5100u); let last = i == 7u; let t = 0.14 + 0.86 * f32(i) / 7.0;
      let side = select(-1.0, 1.0, (i & 1u) == 0u);
      // 与枝的夹角：下面张得开，越往上越并拢
      let lean = select(side * (mix(1.12, 0.62, t) + 0.55 * (r.x - 0.5)), 0.06, last);
      let dir = vec2f(sin(lean), cos(lean)); let o = spine(t) + dir * 0.012;
      let L = (0.33 - 0.10 * pow(abs(t - 0.5) * 1.7, 2.0)) * (0.80 + 0.34 * r.y);
      let q = p - o; let y = dot(q, dir) / L; let x = dot(q, vec2f(dir.y, -dir.x)) / L;
      if (y < -0.05 || y > 1.05) { continue; }
      let bow = x + 0.05 * side * sin(PI * sat(y));
      // 叶宽：卵形，最宽处略低于中部，叶尖短而尖
      let u = sat(y); let w = 0.335 * pow(u, 0.42) * pow(1.0 - u, 0.62) * 1.30 * (1.0 + 0.022 * sin(u * 46.0));
      let m = aa((abs(bow) - w) * L * 0.8); if (m <= 0.0) { continue; }
      // 七八对平直的侧脉斜向叶缘，脉间鼓起：两侧一亮一暗
      let rib = fract(u * 8.5 - abs(bow) * 2.7); let pleat = abs(rib - 0.5) * 2.0;
      let vein = smoothstep(0.86, 1.0, pleat) * 0.7; let mid = smoothstep(0.014, 0.004, abs(bow));
      let across = bow / max(w, 0.02);
      var v = 0.66 + 0.14 * (r.z - 0.5) + 0.13 * (rib - 0.5) * sign(bow) + 0.06 * sign(bow) - 0.10 * across * across;
      v = mix(v, 0.98, max(vein * 0.45, mid * 0.7)) * (0.93 + 0.14 * vnoise(vec3f(q * 60.0, f32(i))));
      c = mix(c, vec3f(sat(v), 1.0, sat(0.10 + 0.42 * r.w + 0.40 * u + 0.25 * across * across)), m); cov = max(cov, m);
    }
  } else {
    for (var i = 0; i < 9; i++) {
      let r = rand4(u32(i) + 6200u); let t0 = f32(i) / 9.0; let t1 = f32(i + 1) / 9.0;
      let side = select(-1.0, 1.0, (i & 1) == 0);
      let a = vec2f(0.5 + 0.018 * -side + 0.05 * sin(t0 * 3.0), t0 * 0.90); let b = vec2f(0.5 + 0.018 * side + 0.05 * sin(t1 * 3.0), t1 * 0.90);
      var d = stick(p, a, b, 0.0115 * (1.15 - t0), 0.0115 * (1.15 - t1));
      let L = (0.30 - 0.18 * t0) * (0.7 + 0.6 * r.x); let e = b + vec2f(side * 0.78, 0.62) * L;
      d = min(d, stick(p, b, e, 0.0080, 0.0056));
      for (var k = 1; k < 4; k++) {
        let m = mix(b, e, f32(k) / 3.3); let up = select(vec2f(side * 0.15, 0.98), vec2f(side * 0.98, 0.12), (k & 1) == 0);
        let f = m + up * L * 0.30; d = min(d, stick(p, m, f, 0.0058, 0.0046));
        d = min(d, stick(p, f, f + up * 0.030, 0.0085, 0.0015));      // 细长的芽
      }
      let m2 = aa(d); c = mix(c, vec3f(0.55 + 0.4 * r.y, 0.0, 0.3), m2); cov = max(cov, m2);
    }
  }
  return vec4f(c, cov);
}`,y0=`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var<uniform> A: vec4f;   // 覆盖的补偿
@fragment fn fs(s: Screen) -> @location(0) vec4f {
  let b = vec2i(s.pos.xy) * 2; var c = vec4f(0.0);
  for (var i = 0; i < 4; i++) { let t = textureLoad(src, b + vec2i(i & 1, i >> 1), 0); c += vec4f(t.rgb * (t.a + 0.002), t.a + 0.002); }
  return vec4f(c.rgb / c.a, sat((c.a * 0.25 - 0.002) * A.x));
}`;function b0(n){const e=n.device.createTexture({size:[mn,mn,2],format:"rgba8unorm",mipLevelCount:Un,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),t=n.screen(x0,["rgba8unorm"]),s=n.screen(y0,["rgba8unorm"]),r=n.device.createCommandEncoder(),o=(a,c)=>e.createView({dimension:"2d",baseArrayLayer:a,arrayLayerCount:1,baseMipLevel:c,mipLevelCount:1});for(let a=0;a<2;a++)for(let c=0;c<Un;c++){const u=n.uniform(4).v(0,c?[.97,1.22][a]:a);u.push();const d=r.beginRenderPass({colorAttachments:[{view:o(a,c),loadOp:"clear",storeOp:"store"}]}),z=c?s:t;d.setPipeline(z),d.setBindGroup(0,n.bind(z,0,c?[o(a,c-1),u]:[u])),d.draw(3),d.end()}return n.device.queue.submit([r.finish()]),e}const g0=`// 空气里飘的东西，三群各自计数：光里的微尘、离枝的秋叶、雪。都是相位的函数，一圈后回到原处。
@group(1) @binding(0) var vol: texture_3d<f32>;
@group(1) @binding(1) var smp: sampler;
struct MO { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) kind: f32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> MO {
  let n0 = u32(W.counts.x); let n1 = n0 + u32(W.counts.y);
  let kind = select(select(2.0, 1.0, ii < n1), 0.0, ii < n0);      // 0 尘 1 叶 2 雪
  let r = rand4(ii * 5u + 71u); let r2 = rand4(ii * 5u + 72u);
  let w = W.sunV.w * TAU; let L = W.sun.w; let H = 16.0;
  let wide = select(18.0, 14.0, kind == 1.0);
  var p = vec3f((r.x - 0.5) * wide, r.y * L, r.z * H);
  let f = floor(vec3f(1.0) + r2.yzw * vec3f(3.0, 3.0, 2.0));
  let roam = select(select(0.38, 0.75, kind == 1.0), 0.24, kind == 0.0);
  p += vec3f(sin(w * f.x + r2.z * TAU), sin(w * f.y + r2.w * TAU), 0.5 * cos(w * f.z + r2.y * TAU)) * roam;
  let falls = select(select(floor(1.0 + r2.x * 1.99), floor(1.0 + r2.x * 1.6), kind == 1.0), 0.0, kind == 0.0);
  p.z -= falls * W.sunV.w * H; p.z = p.z - floor(p.z / H) * H - 1.0;
  let dy = p.y - F.eye.y + 1.0; p.y = F.eye.y - 1.0 + dy - floor(dy / L) * L;
  let v = p - F.eye.xyz; let dist = length(v); let away = dot(v, F.fwd.xyz);
  let base = select(select(0.0125, 0.030, kind == 1.0), 0.0034 * W.mote.w, kind == 0.0) * (0.6 + 0.9 * r.w);
  let size = max(base, F.fwd.w * away * 0.9); let dim = base * base / (size * size);
  var quad = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
  let q = quad[vi % 6u];
  let ex = normalize(F.right.xyz); let ey = normalize(F.up.xyz);
  let a = r2.x * TAU + w * floor(2.0 + r2.y * 5.0) * sign(r2.z - 0.5);
  let flip = select(1.0, 0.2 + 0.8 * abs(sin(w * floor(4.0 + r2.w * 7.0) + r2.x * TAU)), kind == 1.0);
  let ox = ex * cos(a) + ey * sin(a); let oy = (ey * cos(a) - ex * sin(a)) * flip;
  let sun = textureSampleLevel(vol, smp, toSun(p), 0.0);
  let c = dot(v / dist, W.sun.xyz); let phase = phaseHG(c, 0.6) * 4.0 * PI;
  var col = W.mote.rgb * (sun.r * (0.25 + phase) + 0.04) * W.more.z * (0.4 + 1.6 * pow(0.5 + 0.5 * sin(w * floor(4.0 + r2.y * 14.0) + r2.z * TAU), 3.0));
  if (kind == 1.0) { col = mix(W.gold.rgb, W.copper.rgb, r.w) * (W.ambUp.rgb * sun.g + W.sunCol.rgb * sun.r * (0.35 + 0.45 * phase)); }
  if (kind == 2.0) { col = vec3f(0.85, 0.92, 1.0) * (W.ambUp.rgb * (0.7 + sun.g) + W.sunCol.rgb * sun.r * (0.25 + 0.35 * phase)); }
  let near = smoothstep(0.8, 2.2, away) * smoothstep(18.0, 12.0, away);
  var o: MO;
  o.pos = F.viewProj * vec4f(p + (ox * q.x + oy * q.y) * size, 1.0); if (near <= 0.0) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.uv = q; o.kind = kind; o.c = vec4f(col, dim * near);
  return o;
}
@fragment fn fs(v: MO) -> @location(0) vec4f {
  let l = length(v.uv);
  if (v.kind == 1.0) {
    // 一片卵形叶，叶尖收尖，中脉亮一线
    let y = v.uv.y * 0.5 + 0.5; let w = 0.60 * pow(sin(PI * pow(y, 0.78)), 0.8) + 0.02;
    let a = smoothstep(0.06, -0.04, abs(v.uv.x) - w) * v.c.a; if (a < 0.01) { discard; }
    return vec4f(v.c.rgb * a * (0.85 + 0.4 * smoothstep(0.08, 0.0, abs(v.uv.x))), a);
  }
  let a = exp(-l * l * 3.5) * smoothstep(1.0, 0.7, l) * v.c.a; if (a < 0.003) { discard; }
  return vec4f(v.c.rgb * a, a * select(0.0, 0.7, v.kind == 2.0));
}
`,w0=[{name:"春",hint:"新叶初展，嫩得透光"},{name:"夏",hint:"浓荫，青绿的雾里一道道光"},{name:"秋",hint:"逐棵变黄，叶尖先成铜色"},{name:"冬",hint:"叶落尽，小树留着枯叶，下雪"}],Fn=[{sunCol:[5.6,4.9,3.6],through:.72,shaft:[.5,.74,.6],haze:.045,air:[.03,.064,.058],g:.62,ambUp:[.36,.48,.46],ambLow:[.08,.12,.085],skyTop:[.62,.66,.58],skyLow:[.05,.12,.095],skyGlow:[1,.86,.6],disc:1,bark:[.2,.2,.18],mote:[1.4,1.3,.9],feather:.34,look:{exposure:.88,saturation:1.08,contrast:1.08,cool:[.92,1.03,1.02],warm:[1.03,1,.93],toe:[.004,.012,.012],crush:.045,bloom:.16}},{sunCol:[6,5,3.5],through:.78,shaft:[.42,.72,.68],haze:.05,air:[.016,.05,.056],g:.6,ambUp:[.32,.54,.58],ambLow:[.07,.15,.15],skyTop:[.6,.54,.4],skyLow:[.016,.066,.076],skyGlow:[1,.8,.54],disc:1,bark:[.17,.18,.18],mote:[1.3,1.25,1],feather:.26,look:{exposure:.86,saturation:1.06,contrast:1.1,cool:[.86,1.04,1.08],warm:[1.05,1,.9],toe:[.004,.018,.023],crush:.035,bloom:.17}},{sunCol:[6.2,4.9,3.3],through:.66,shaft:[.46,.7,.64],haze:.048,air:[.02,.05,.054],g:.62,ambUp:[.3,.5,.5],ambLow:[.08,.125,.12],skyTop:[.68,.57,.4],skyLow:[.045,.07,.066],skyGlow:[1.1,.76,.42],disc:1,bark:[.18,.17,.155],mote:[1.5,1.2,.75],feather:.32,look:{exposure:.88,saturation:1.1,contrast:1.1,cool:[.9,1,1.04],warm:[1.06,.99,.88],toe:[.006,.01,.012],crush:.05,bloom:.17}},{sunCol:[2.7,2.8,2.85],through:.7,shaft:[.24,.29,.35],haze:.042,air:[.024,.031,.041],g:.5,ambUp:[.24,.27,.33],ambLow:[.055,.065,.085],skyTop:[.24,.27,.31],skyLow:[.05,.062,.08],skyGlow:[.7,.72,.74],disc:.6,bark:[.15,.155,.165],mote:[.8,.9,1],feather:.24,look:{exposure:.86,saturation:.8,contrast:1.12,cool:[.93,1,1.03],warm:[1,1,1],toe:[.006,.009,.014],crush:.05,bloom:.15}}],xn=(n,e,t)=>typeof n=="number"?re(n,e,t):Array.isArray(n)?n.map((s,r)=>xn(s,e[r],t)):Object.fromEntries(Object.entries(n).map(([s,r])=>[s,xn(r,e[s],t)]));function k0(n){const e=Ge(n,4),t=Math.floor(e);return xn(Fn[t],Fn[(t+1)%4],e-t)}function z0(n){const e=Ge(n,4);return[e<1?0:pe((e-1.05)/.95),e<2?0:pe((e-2.1)/.85),e<3?0:pe((e-3.08)/.92),e<1?1-e:e>3?1:0]}function M0(n){const e=Ge(n,4),t=(s,r)=>pe(1.35-Math.abs(e-s)/r);return{leaves:Math.max(t(2.4,.42),.3*t(1.95,.3)),snow:pe(Math.min((e-2.6)/.35,(3.75-e)/.4))}}const Wn=`@group(0) @binding(2) var vol: texture_3d<f32>;
@group(0) @binding(3) var smp: sampler;
@group(0) @binding(4) var depthMS: texture_depth_multisampled_2d;
@group(0) @binding(5) var shafts: texture_2d<f32>;

/// 沿林子周期重复的三维雾团，绕一个小圆漂一圈，循环因此闭合
fn mist(p: vec3f) -> f32 {
  let t = W.sunV.w * TAU;
  let a = p.y / W.sun.w * TAU;
  let q = (vec3f(cos(a) * 2.86, sin(a) * 2.86, p.x) + vec3f(0.0, 0.0, p.z * 0.75)) / W.fog.z + vec3f(0.35 * cos(t), 0.35 * sin(t), -0.3 * cos(t));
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
  let t0 = W.fog.y;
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
    let sigma = W.shaft.w * m * exp(-max(p.z - 2.0, 0.0) / W.fog.x) * smoothstep(t0, t0 + 4.0, t);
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
`,S0=`/// 林隙里的天：近日处奶油色，往外沉下去；贴近地平的方向是一层层远林
@fragment fn skyFS(v: Screen) -> @location(0) vec4f {
  let d = normalize(viewRay(v.uv));
  let a = acos(clamp(dot(d, W.sun.xyz), -1.0, 1.0));
  let t = W.sunV.w * TAU;
  let q = d.xy / max(d.z + 0.2, 0.05);
  let thin = fbm(vec3f(q * 1.3 + vec2f(cos(t), sin(t)) * 0.05, 7.0), 4);
  var c = W.skyTop.rgb * (0.82 + 0.4 * smoothstep(0.3, 0.8, thin));
  c += W.skyGlow.rgb * W.skyLow.w * (0.9 * exp(-a * 3.6) + 2.2 * exp(-a * a * 80.0));
  c += W.skyGlow.rgb * smoothstep(0.030, 0.024, a) * 24.0 * W.skyTop.w;
  let az = atan2(d.x, d.y);
  var wood = 0.0;
  for (var i = 0; i < 3; i++) {
    let k = f32(i);
    let edge = 0.62 - 0.13 * k + 0.16 * fbm(vec3f(az * (5.0 + 4.0 * k) + k * 9.0, d.z * 5.0, k), 4);
    wood = max(wood, smoothstep(edge + 0.10, edge - 0.10, d.z) * (0.55 + 0.22 * k));
  }
  return vec4f(mix(c, W.skyLow.rgb, sat(wood * W.skyGlow.w)), 1.0);
}
`,L0={tall:{height:25,fork:.42,radius:7.6,trunk:.38,limbs:7,rise:[.2,.72],bare:.42,cloud:[1,1.75],flat:.62,lights:60,step:.44,shoots:2.8,shoot:.95,size:.44,tip:.0095},middle:{height:11.5,fork:.26,radius:4.6,trunk:.17,limbs:7,rise:[.3,.9],bare:.32,cloud:[.7,1.2],flat:.5,lights:40,step:.32,shoots:2.6,shoot:.7,size:.38,tip:.007},sapling:{height:5.6,fork:.16,radius:1.8,trunk:.055,limbs:8,rise:[.35,1.05],bare:.22,cloud:[.42,.75],flat:.3,lights:22,step:.2,shoots:2,shoot:.46,size:.3,tip:.0045}};function q0(n,e){const t=new ht(e*104729+31),s=n.height,r=s*n.fork,o=[],a=(b,U,_=!0,$=0)=>(o.push({p:b,up:U,kids:[],r:0,reach:0,buds:_,least:$}),U>=0&&o[U].kids.push(o.length-1),o.length-1),c=t.u()*me,u=t.u()*me;let d=-1;const z=Math.ceil((r+s*.1)/n.step);for(let b=0;b<=z;b++){const U=b*n.step,_=U/s,$=Math.cos(c)*.05*U+Math.cos(u)*Math.sin(_*5.2)*s*.012,T=Math.sin(c)*.05*U+Math.sin(u)*Math.sin(_*5.2+.6)*s*.012;d=a([$,T,U],d,!1,n.trunk*(1-.3*(b/z)))}const h=[],M=(b,U)=>{const _=Math.round(n.lights*(U/n.cloud[1])**2+6);for(let $=0;$<_;$++){const T=t.dir(),oe=U*Math.cbrt(t.u()),ae=Math.round(T[2]*oe/U*2.2)/2.2*U;h.push(O(b,[T[0]*oe,T[1]*oe,re(T[2]*oe,ae,.6)*n.flat]))}},v=(b,U,_,$,T)=>{const oe=Math.max(5,Math.round(_/n.step)),ae=t.u()*me,ye=t.range(1,1.7);let se=b,ee=U;const j=[];for(let K=1;K<=oe;K++){const de=K/oe,ve=I(ge(ee,[0,0,1])),ie=I([ee[0],ee[1],.001]),we=Math.sin(ae+de*me*ye)*.075,Ce=re(-.022,.05,ue(.3,.9,de));ee=I(O(O(ee,A(ve,we)),O(A(ie,.035*(1-de)),A(t.dir(),.05))));const Ae=o[se].p,Be=Math.max(0,Math.hypot(Ae[0],Ae[1])/n.radius-.55);ee=I(O(ee,[-Ae[0]/n.radius*Be*.16,-Ae[1]/n.radius*Be*.16,Ce+Be*.1]));const Ve=Se(o[se].p,ee,n.step);Ve[2]>s*.97&&(ee=I([ee[0],ee[1],.05])),se=a(Ve,se,de>n.bare,$*Math.pow(1-.93*de,.85)),j.push(se)}const fe=T===0?t.u()<.45?2:1:T===1&&t.u()<.5?1:0;for(let K=0;K<fe;K++){const de=Math.floor(oe*t.range(.28,.6)),ve=j[de],ie=I(le(o[ve].p,o[o[ve].up].p)),we=jt(ie),Ce=ge(ie,we),Ae=t.u()*me,Be=t.range(.45,.8),Ve=I(O(A(ie,Math.cos(Be)),A(O(A(we,Math.cos(Ae)),A(Ce,Math.sin(Ae))),Math.sin(Be))));v(ve,I([Ve[0],Ve[1],Math.max(Ve[2],.3)]),_*t.range(.42,.62),o[ve].least*.72,T+1)}for(let K=Math.max(.58,n.bare+.12);K<=1.02;K+=t.range(.17,.27)){const de=o[j[Math.min(oe-1,Math.floor(K*oe))]],ve=t.range(...n.cloud)*re(.75,1.08,K),ie=t.dir();M(O(de.p,[ie[0]*ve*.75,ie[1]*ve*.75,(Math.abs(ie[2])*.6+.1)*ve]),ve)}},l=t.u()*me;for(let b=0;b<n.limbs;b++){const U=b/(n.limbs-1),_=Math.round(z*re(r/(r+s*.1)-.1,1,Math.min(1,U*1.25))),$=l+b*2.39996+t.range(-.35,.35),T=re(n.rise[1],n.rise[0],U)*t.range(.85,1.15),oe=o[_].p[2],ae=Math.min((s-oe)/Math.max(.3,Math.cos(T*.8)),n.radius/Math.max(.2,Math.sin(T)))*t.range(.86,1.06);v(_,[Math.cos($)*Math.sin(T),Math.sin($)*Math.sin(T),Math.cos(T)],ae,n.trunk*re(.5,.62,U)*t.range(.8,1.05),0)}const x=new Float32Array(h.length).fill(1e9),g=new Int32Array(h.length).fill(-1),m=new Uint8Array(h.length),q=(n.step*1.55)**2,V=b=>{for(let U=0;U<h.length;U++){if(m[U])continue;const _=h[U];for(let $=b;$<o.length;$++){const T=o[$].p;if(!o[$].buds)continue;const oe=(_[0]-T[0])**2+(_[1]-T[1])**2+(_[2]-T[2])**2;oe<x[U]&&(x[U]=oe,g[U]=$)}x[U]<q&&(m[U]=1)}};V(0);const R=new Map;for(let b=0;b<160;b++){R.clear();for(let _=0;_<h.length;_++){if(m[_]||g[_]<0)continue;const $=g[_],T=I(le(h[_],o[$].p));R.set($,O(R.get($)??[0,0,0],T))}if(!R.size)break;const U=o.length;for(const[_,$]of R){const T=o[_],oe=T.up>=0?I(le(T.p,o[T.up].p)):[0,0,1],ae=pe((T.p[2]-r)/(s-r)),ye=I(O(O(A(I($),1),A(oe,.75)),O([0,0,re(.16,.02,ae)],A(t.dir(),.16)))),se=Se(T.p,ye,n.step);if(T.kids.some(ee=>Re(le(o[ee].p,se))<n.step*.35)){for(let ee=0;ee<h.length;ee++)g[ee]===_&&(m[ee]=1);continue}a(se,_)}V(U)}const D=1.86;for(let b=o.length-1;b>=0;b--){const U=o[b];let _=U.kids.length?0:n.tip**D;for(const $ of U.kids)_+=o[$].r**D,U.reach=Math.max(U.reach,o[$].reach+1);U.r=Math.max(U.least,Math.pow(_+(n.tip*.45)**D,1/D))}const p=s*.02;for(let b=0;b<=z;b++)o[b].r=Math.min(o[b].r,n.trunk*1.15),o[b].r*=1+.8*Math.exp(-o[b].p[2]/(p*1.6))+.12*Math.exp(-(((o[b].p[2]-r)/(s*.05))**2));for(let b=0;b<3;b++)o.map((_,$)=>{if($<=z||_.up<0||!_.kids.length)return _.p;const T=_.kids.reduce((oe,ae)=>o[oe].r>o[ae].r?oe:ae);return O(A(_.p,.4),A(O(o[_.up].p,o[T].p),.3))}).forEach((_,$)=>o[$].p=_);const f=[],L=[[-1,0]];for(;L.length;){const[b,U]=L.pop(),_=[],$=[];b>=0&&(_.push(o[b].p),$.push(Math.min(o[b].r*.8,o[U].r*1.25)));let T=U;for(;;){_.push(o[T].p),$.push(o[T].r);const oe=[...o[T].kids].sort((ae,ye)=>o[ye].r-o[ae].r);if(!oe.length)break;for(const ae of oe.slice(1))L.push([T,ae]);T=oe[0]}f.push({pts:_,r:$,bole:b<0})}const k=[];let y=1;for(const b of o){if(b.up<0||b.reach>3||!b.buds)continue;const U=I(le(b.p,o[b.up].p));let _=n.shoots*(b.reach===0?1.5:1);for(;_>t.u();){_-=1,y=-y;const $=I(O(ge(U,[0,0,1]),A(t.dir(),.12)));let T=I(O(O(A(U,b.reach===0&&_<1?1.2:.55),A($,y)),[0,0,t.range(-.12,.22)-U[2]*.5]));const oe=n.shoot*t.range(.6,1.25),ae=[b.p],ye=[n.tip*.6];for(let ee=1;ee<=3;ee++)T=I(O(T,O(A(t.dir(),.14),[0,0,-.07]))),ae.push(Se(ae[ee-1],T,oe/3)),ye.push(n.tip*(.6-.14*ee));f.push({pts:ae,r:ye,bole:!1});const se=5;for(let ee=0;ee<se;ee++){const j=re(.35,3,(ee+t.u()*.5)/(se-.5)),fe=Math.min(2,Math.floor(j)),K=Se(ae[fe],le(ae[fe+1],ae[fe]),j-fe),de=I(le(ae[fe+1],ae[fe])),ve=I(ge(de,[0,0,1])),ie=ee===se-1,we=I(O(O(A(de,ie?1:.62),A(ve,(ee&1?1:-1)*(ie?.1:.85))),[0,0,t.range(-.22,.1)])),Ce=I(O([0,0,1],A(t.dir(),.42)));k.push({p:K,axis:we,nor:I(le(Ce,A(we,Ee(Ce,we)))),size:n.size*t.range(.78,1.2),deep:0,fall:0})}}}const E=b=>b>.1?0:b>.032?1:b>.012?2:3,B=b=>b.bole?0:Math.max(1,E(b.r[Math.min(1,b.r.length-1)]));f.sort((b,U)=>B(b)-B(U));const C=b=>b.bole?20:[14,10,6,3][E(b.r[Math.min(1,b.r.length-1)])];let X=0,J=0;for(const b of f)X+=(C(b)+1)*b.pts.length,J+=C(b)*(b.pts.length-1)*6;const i=new ArrayBuffer(X*32),P=new Float32Array(i),F=new Uint32Array(i),S=new Uint32Array(J),W=[0,0,0,0];let w=0,te=0;for(const b of f){const U=C(b),_=b.pts.length,$=w,T=B(b),oe=se=>I(le(b.pts[Math.min(_-1,se+1)],b.pts[se>0?se-1:0]));let ae=jt(oe(0)),ye=0;for(let se=0;se<_;se++){const ee=oe(se);ae=I(le(ae,A(ee,Ee(ae,ee))));const j=ge(ee,ae);se&&(ye+=Re(le(b.pts[se],b.pts[se-1])));for(let fe=0;fe<=U;fe++){const K=fe/U*me,de=O(A(ae,Math.cos(K)),A(j,Math.sin(K))),ve=b.pts[se][2],ie=b.bole?1+.2*Math.exp(-ve/p)*Math.sin(K*6+e)+.025*Math.sin(K*2+ve*.7+e):1,we=Se(b.pts[se],de,se===_-1?b.r[se]*.3:b.r[se]*ie);P.set([we[0],we[1],we[2],b.r[se]],w*8),F[w*8+4]=nt(de),P[w*8+5]=fe/U,P[w*8+6]=ye,P[w*8+7]=T,w++}}for(let se=0;se<_-1;se++)for(let ee=0;ee<U;ee++){const j=$+se*(U+1)+ee,fe=j+U+1;S.set([j,j+1,fe,fe,j+1,fe+1],te),te+=6}W[T]=te}for(let b=1;b<4;b++)W[b]=Math.max(W[b],W[b-1]);let N=0;for(const b of k)N=Math.max(N,Math.hypot(b.p[0],b.p[1]));const G=(r+s)/2,H=(s-r)/2;for(const b of k)b.deep=pe(1-Math.hypot(b.p[0]/N,b.p[1]/N,(b.p[2]-G)/H));for(let b=k.length-1;b>0;b--){const U=Math.floor(t.u()*(b+1));[k[b],k[U]]=[k[U],k[b]]}const Z=new ArrayBuffer(k.length*32),ne=new Float32Array(Z),ce=new Uint32Array(Z);let Q=0;return k.forEach((b,U)=>{ne.set([...b.p,b.size],U*8),ce[U*8+4]=nt(b.axis),ce[U*8+5]=nt(b.nor),ce[U*8+6]=ut(t.u(),t.u(),t.u(),b.deep),ne[U*8+7]=pe((b.p[2]-r)/(s-r)),Q=Math.max(Q,b.p[2])}),{barkVerts:i,barkIndex:S,barkCuts:W,cards:Z,cardCount:k.length,radius:N+.8,height:Q+.6}}const A0=`// 水青冈的树皮与叶。画面、太阳图（最先一层、累计层数）共用顶点代码。
struct Inst { pos: vec3f, yaw: f32, scale: f32, phase: f32, kind: f32, dist: f32 };
struct BarkV { pos: vec3f, r: f32, nor: u32, around: f32, along: f32, level: f32 };
struct Card { pos: vec3f, size: f32, axis: u32, nor: u32, rnd: u32, high: f32 };
@group(1) @binding(0) var<storage, read> insts: array<Inst>;
@group(1) @binding(1) var<storage, read> barkV: array<BarkV>;
@group(1) @binding(2) var<storage, read> cardV: array<Card>;
@group(1) @binding(3) var atlas: texture_2d_array<f32>;
@group(1) @binding(4) var smp: sampler;
@group(1) @binding(5) var shy: texture_2d<f32>;
@group(1) @binding(6) var smpRepeat: sampler;
@group(1) @binding(7) var vol: texture_3d<f32>;
override SUNVIEW: bool = false;

fn yawed(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
fn project(p: vec3f) -> vec4f {
  if (SUNVIEW) {
    let q = p.xy - W.sun.xy / W.sun.z * p.z;       // 不折 y：各个副本各画各的
    return vec4f(q.x / W.mapA.x, 1.0 - 2.0 * q.y / W.sun.w, 1.0 - p.z / W.mapA.w, 1.0);
  }
  return F.viewProj * vec4f(p, 1.0);
}

// ---------------- 树皮：灰、光滑；横生的皮孔，零星的地衣，枝痕像一只只眼睛，背阴的脚下有苔
struct BarkO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec3f, @location(3) @interpolate(flat) id: f32 };
@vertex fn barkVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> BarkO {
  let I = insts[ii]; let v = barkV[vi];
  let n = yawed(unpackDir(v.nor), I.yaw);
  var full = 1.0;
  if (v.level > 2.5) { full = smoothstep(20.0, 14.0, I.dist); } else if (v.level > 1.5) { full = smoothstep(40.0, 30.0, I.dist); }
  if (SUNVIEW) { full = 1.0; }
  let c = (yawed(v.pos, I.yaw) - n * v.r * (1.0 - full)) * I.scale;
  let p = c + I.pos + swayAt(I.pos.y, c.z, I.phase);
  var o: BarkO;
  o.pos = project(p); o.p = p; o.n = n; o.uv = vec3f(v.around, v.along, v.r); o.id = I.phase * 7.0 + I.yaw;
  return o;
}
@fragment fn barkFS(v: BarkO) -> @location(0) vec4f {
  var n = normalize(v.n); let e = normalize(F.eye.xyz - v.p);
  // 绕着枝干取噪声，接缝处自然相接
  let round0 = max(v.uv.z, 0.03);
  let q = vec3f(cos(v.uv.x * TAU) * round0, sin(v.uv.x * TAU) * round0, v.uv.y) + v.id;
  let broad = fbm(q * vec3f(5.0, 5.0, 1.1), 3);
  let fine = fbm(q * vec3f(26.0, 26.0, 9.0), 3);
  let pore = smoothstep(0.66, 0.80, vnoise(q * vec3f(17.0, 17.0, 95.0)));
  let lichen = smoothstep(0.60, 0.68, fbm(q * vec3f(8.0, 8.0, 4.0) + 31.0, 4));
  // 枝痕：每隔一段在某个方位上，两道下垂的弯眉夹一个疤
  let row = floor(v.uv.y / 1.7); let r = rand4(u32(i32(row) + 400) * 131u + u32(v.id * 97.0));
  let d = vec2f((fract(v.uv.x - r.x + 0.5) - 0.5) * TAU * round0, v.uv.y - (row + 0.3 + 0.4 * r.y) * 1.7) / (round0 * 0.55);
  let knot = smoothstep(0.34, 0.24, length(d * vec2f(1.0, 1.35)));
  let brow = smoothstep(0.13, 0.03, abs(d.y - 0.62 + 0.62 * d.x * d.x)) * smoothstep(1.35, 0.7, abs(d.x));
  let eye = max(knot, brow * 0.7) * step(0.10, v.uv.z) * step(0.35, r.z);
  var a = W.bark.rgb * (0.62 + 0.52 * broad + 0.34 * (fine - 0.5)) * (1.0 - 0.42 * pore) * (1.0 - 0.6 * eye);
  a = mix(a, vec3f(0.34, 0.38, 0.30) * (0.55 + 0.7 * fine), lichen * 0.5);
  let moss = smoothstep(0.50, 0.72, fbm(q * 6.0 + 9.0, 3) + 0.35 * exp(-v.p.z * 0.7) + 0.10 * n.x - 0.05);
  a = mix(a, vec3f(0.045, 0.085, 0.018) * (0.6 + fine), moss * smoothstep(7.0, 0.5, v.p.z) * (1.0 - W.season.y * 0.5));
  // 积雪：朝上的一面
  let snow = smoothstep(0.35, 0.62, n.z + 0.35 * (fine - 0.5) + 0.12 * n.x) * W.more.y;
  a = mix(a, vec3f(0.80, 0.86, 0.95), snow);
  n = normalize(n + (vec3f(vnoise(q * 40.0), vnoise(q * 40.0 + 7.0), vnoise(q * 40.0 + 13.0)) - 0.5) * 0.22);
  let S = W.sun.xyz;
  let open = textureSampleLevel(vol, smpRepeat, toSun(v.p + n * 0.25), 0.0).g;
  let nl = dot(n, S);
  var s = 0.0; if (nl > 0.0) { s = sunlight(v.p + n * 0.05, dither(v.pos.xy, 0.0)); }
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, n.z * 0.5 + 0.5) * (0.22 + 0.95 * open);
  let rim = pow(1.0 - sat(dot(n, e)), 4.0);
  let h = normalize(e + S);
  let c = a * (amb + W.sunCol.rgb * s * max(nl, 0.0)) + W.sunCol.rgb * s * pow(sat(dot(n, h)), 24.0) * 0.03 + amb * rim * 0.16;
  return vec4f(c, 1.0);
}
@fragment fn barkLayers(v: BarkO) -> @location(0) vec4f { return countLayers(v.pos, 7.0); }

// ---------------- 叶
struct CardO {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) mat: vec4f,  // 图集层, 深, 随机, 树
  @location(4) @interpolate(flat) turn: vec4f, // 黄, 铜, 枯, 嫩
};
@vertex fn cardVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> CardO {
  let I = insts[ii]; let id = vi / 6u; let c = cardV[id];
  var quad = array<vec2f, 6>(vec2f(-0.5, 0.0), vec2f(0.5, 0.0), vec2f(-0.5, 1.0), vec2f(-0.5, 1.0), vec2f(0.5, 0.0), vec2f(0.5, 1.0));
  let q = quad[vi % 6u];
  let r = unpack4x8unorm(c.rnd);
  let hub = yawed(c.pos, I.yaw) * I.scale; let w0 = hub + I.pos;
  let tree = fract(I.phase * 0.61803);          // 这棵树早还是晚
  let bough = vnoise(c.pos * 0.55 + I.phase);   // 同一枝上的叶子一起变
  var size = c.size * I.scale;
  var layer = 0.0;

  // 秋：早的树先黄，树顶和外围先黄；到了深秋仍有几棵半绿
  let when = 0.52 * tree + 0.34 * bough + 0.14 * (1.0 - c.high) + 0.10 * r.w * 0.8 + 0.06 * r.z;
  let yellow = smoothstep(when, when + 0.34, W.season.x * 0.74);
  let copper = smoothstep(0.86, 1.45, yellow * (1.12 - 0.85 * tree) + 0.24 * (r.z - 0.5) + 0.35 * (bough - 0.5));
  // 冬：一片片落。小树和中层低处的枯叶留在枝上，直到新叶顶掉它们（水青冈的习性）
  let clings = r.y < W.leaf.y * select(select(0.012, 0.30 * smoothstep(0.6, 0.15, c.high), I.kind > 0.5), 0.45 * smoothstep(0.35, 0.6, tree), I.kind > 1.5);
  let drop = 0.05 + 0.34 * r.x + 0.28 * tree + 0.22 * bough + 0.10 * (1.0 - c.high);
  var here = 1.0 - smoothstep(drop, drop + 0.05, W.season.y * 1.06);
  var dry = smoothstep(drop - 0.1, drop + 0.05, W.season.y * 1.06);
  if (clings) { here = 1.0; } else { dry *= 0.5; }
  // 春：从低处往上返青
  let bud = 0.05 + 0.30 * tree + 0.30 * c.high + 0.22 * r.x;
  let green = smoothstep(bud, bud + 0.13, W.season.z);
  let fresh = max(W.season.w, 0.0);
  var turn = vec4f(yellow, copper, dry, fresh);
  if (W.season.z > 0.0 && green > 0.0) { turn = vec4f(0.0, 0.0, 0.0, fresh); here = green; }
  size *= mix(1.0, 0.80, fresh);
  if (here < 0.5 && r.y > 0.79 && W.season.y > 0.0) { layer = 1.0; size *= 1.15 * smoothstep(0.5, 0.25, here); } else { size *= here; }
  size *= step(r.x * 0.5 + r.z * 0.5, W.leaf.x);

  // 树冠避让
  let gap = textureSampleLevel(shy, smpRepeat, vec2f(w0.x / 64.0 + 0.5, w0.y / W.sun.w), 0.0);
  let ragged = 0.6 + 0.8 * r.z;
  if (I.kind < 0.5) { size *= smoothstep(-0.12, 0.12, gap.r * 4.0 - W.more.x * ragged); }
  size *= smoothstep(0.4, 0.9, gap.g * 8.0 / (ragged * (0.35 + 1.7 * bough)) * select(1.0, 0.3, I.kind > 0.5));
  if (I.kind < 1.5) { size *= mix(1.0, smoothstep(-0.25, 0.25, (gap.b - 0.5) * 8.0 + 0.9 * (bough - 0.5) + 0.5 * (r.z - 0.5)), sat(W.more.x / 0.45) * smoothstep(6.0, 9.0, w0.z)); }
  // 飞鸟的航道
  size *= smoothstep(2.6, 3.4, length((vec2f(w0.x, w0.z) - vec2f(0.0, W.bird.z)) * vec2f(0.8, 1.0)) + r.z * 0.5);

  if (SUNVIEW) { size *= 1.25; } else {
    let keep = mix(1.0, 0.30, smoothstep(14.0, 38.0, I.dist));
    let place = f32(id) / f32(arrayLength(&cardV));
    size *= smoothstep(keep + 0.005, keep - 0.07, place) / sqrt(mix(keep, 1.0, 0.25));
    size *= smoothstep(1.0, 0.82, I.dist / 64.0 + 0.16 * r.x);
  }
  // 风：绕挂点翻动
  let t = W.sunV.w * TAU;
  let n0 = yawed(unpackDir(c.nor), I.yaw); var axis = yawed(unpackDir(c.axis), I.yaw);
  let gust = 0.55 + 0.45 * sin(t * 2.0 - w0.y / W.sun.w * TAU - w0.x * 0.15);
  let rock = sin(t * floor(9.0 + r.z * 14.0) + r.x * TAU) * W.leaf.z * gust;
  let side0 = normalize(cross(axis, n0));
  let nor1 = normalize(n0 + side0 * rock); axis = normalize(axis + n0 * rock * 0.45 * sin(t * 5.0 + r.y * TAU));
  let side = normalize(cross(axis, nor1)); let nor = cross(side, axis);
  // 叶枝两侧微垂，枝头下弯
  let bend = nor * (-0.10 * q.y * q.y - 0.16 * q.x * q.x) * f32(layer < 0.5);
  let p = w0 + swayAt(I.pos.y, w0.z, I.phase) + (side * q.x + axis * q.y + bend) * size;
  var o: CardO;
  o.pos = project(p); if (size < 0.004) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.p = p; o.n = nor; o.uv = vec2f(select(q.x, -q.x, r.w > 0.4) + 0.5, q.y);
  o.mat = vec4f(layer, r.w, r.z, tree); o.turn = turn;
  return o;
}
@fragment fn cardFS(v: CardO, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  let t = textureSample(atlas, smp, v.uv, i32(v.mat.x));
  let a = sat((t.a - 0.45) / max(fwidth(t.a), 0.02) + 0.5);
  if (a < 0.02) { discard; }
  // 颜色：绿叶 → 黄 → 铜 → 枯；同一枝上叶尖先变
  let hue = sat(t.b * 0.55 + v.mat.z * 0.35 + v.mat.w * 0.25 - 0.08);
  var c = mix(W.greenA.rgb, W.greenB.rgb, hue);
  c = mix(c, W.lime.rgb, v.turn.w * 0.85);
  c = mix(c, W.gold.rgb * (0.75 + 0.5 * t.b), smoothstep(0.15, 0.75, v.turn.x * 0.8 + 0.35 * (t.b - 0.4)) * step(0.001, v.turn.x));
  c = mix(c, W.copper.rgb, sat(v.turn.y * 0.9 + 0.3 * (t.b - 0.5)) * step(0.001, v.turn.y));
  c = mix(c, W.dry.rgb, v.turn.z * 0.9);
  let isLeaf = t.g * f32(v.mat.x < 0.5);
  let albedo = mix(vec3f(0.055, 0.036, 0.026) * 1.5, c, isLeaf) * t.r * 1.3;
  let e = normalize(F.eye.xyz - v.p); let S = W.sun.xyz;
  var n = normalize(v.n); if (dot(n, e) < 0.0) { n = -n; }
  let s = sunlight(v.p, dither(v.pos.xy, 0.0));
  let nl = dot(n, S);
  let open = mix(1.0, 0.36, sat(v.mat.y * 1.2)) * mix(0.55, 1.0, sat(v.p.z / 16.0));
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, n.z * 0.35 + 0.5) * open;
  // 透过来的光比反射的更黄更艳；迎着太阳最亮，侧着对光的叶缘会闪
  let glow = mix(c * vec3f(2.6, 2.3, 0.7), c * vec3f(1.5, 1.25, 0.8), max(v.turn.x, v.turn.z)) * t.r * isLeaf;
  let ahead = pow(sat(dot(-e, S)), 5.0);
  let edge = pow(1.0 - abs(nl), 6.0) * ahead * W.leaf.w;
  let h = normalize(e + S);
  var light = albedo * max(nl, 0.0) + glow * W.sunCol.w * (max(-nl, 0.0) * 0.85 + 0.15 + 0.75 * ahead + 1.6 * edge);
  light += vec3f(0.05) * pow(sat(dot(n, h)), 20.0) * isLeaf * (1.0 - v.turn.z);
  return vec4f(albedo * amb + W.sunCol.rgb * s * light, a);
}

// ---------------- 太阳图
@fragment fn cardFront(v: CardO) { if (textureSample(atlas, smp, v.uv, i32(v.mat.x)).a < 0.5) { discard; } }
fn countLayers(pos: vec4f, weight: f32) -> vec4f {
  let d = (pos.z - textureLoad(sunFront, vec2i(pos.xy), 0)) * W.mapB.x;
  return weight * vec4f(step(d, REACH.x), step(d, REACH.y), step(d, REACH.z), 1.0);
}
@fragment fn cardLayers(v: CardO) -> @location(0) vec4f {
  if (textureSample(atlas, smp, v.uv, i32(v.mat.x)).a < 0.5) { discard; }
  return countLayers(v.pos, select(1.0, 0.45, v.mat.x > 0.5));
}

// ---------------- 林地：平视或俯看时脚下的地。落叶、青苔、积雪随季节换；花纹沿林子每一周期首尾相接
struct SoilO { @builtin(position) pos: vec4f, @location(0) p: vec3f };
@vertex fn soilVS(@builtin(vertex_index) vi: u32) -> SoilO {
  let q = vec2f(f32((vi % 3u) & 1u), f32((vi % 3u) >> 1u));
  let c = select(q, 1.0 - q, vi > 2u) * 2.0 - 1.0;
  var o: SoilO;
  o.p = vec3f(F.eye.xy + c * 100.0, 0.0); o.pos = F.viewProj * vec4f(o.p, 1.0);
  return o;
}
@fragment fn soilFS(v: SoilO) -> @location(0) vec4f {
  let away = length(v.p - F.eye.xyz);
  let a = v.p.y / W.sun.w * TAU; let R = W.sun.w / TAU;
  let q = vec3f(cos(a) * R, sin(a) * R, v.p.x);
  let near = exp(-away * 0.09);
  let broad = fbm(q * 0.8, 4);
  let leafy = mix(0.5, vnoise(q * 14.0) * 0.6 + vnoise(q * 31.0 + 5.0) * 0.4, near);
  let fresh = smoothstep(0.46, 0.62, broad) * (1.0 - W.season.y) * (1.0 - 0.7 * W.season.x);
  var c = mix(W.dry.rgb * 0.42, W.copper.rgb * 0.75, W.season.x * (1.0 - 0.6 * W.season.y) * smoothstep(0.3, 0.6, leafy));
  c = mix(c, W.gold.rgb * 0.8, W.season.x * (1.0 - W.season.y) * smoothstep(0.55, 0.75, leafy));
  c = mix(c, mix(W.greenA.rgb, W.greenB.rgb, W.season.w), fresh * 0.85) * (0.35 + 1.3 * leafy);
  c = mix(c, vec3f(0.78, 0.84, 0.94) * (0.86 + 0.2 * broad), sat(W.more.y * 1.6 - 0.6 * leafy));
  let s = sunlight(v.p + vec3f(0.0, 0.0, 0.05), dither(v.pos.xy, 0.0));
  let open = textureSampleLevel(vol, smpRepeat, toSun(vec3f(v.p.xy, 0.3)), 0.0).g;
  // 林子之外没有树可投影，地面渐渐没进远林的颜色里
  let out = max(smoothstep(0.75, 1.0, abs(v.p.x) / W.mapA.x), smoothstep(22.0, 60.0, away));
  let lit = c * (W.ambUp.rgb * (0.3 + 0.8 * open) + W.sunCol.rgb * s * W.sun.z * (1.0 - out));
  return vec4f(mix(lit, W.skyLow.rgb, out), 1.0);
}
`,In=`// 水青冈林的世界参数。太阳图不立在光线的横截面上，而是沿光线把一切投到地面：
// 横轴是落点的 x，纵轴是落点的 y（林子每 18 米一周期，正好首尾相接），深度就是离树顶多低。太阳转到哪儿都成立。
struct World {
  sun: vec4f,      // 指向太阳；w = 一段林子的长度
  sunV: vec4f,     // w = 循环相位 0..1
  mapA: vec4f,     // 横向半宽, 0, 纵向半长, 树顶高
  mapB: vec4f,     // 从树顶到地面沿光线有多远
  sunCol: vec4f,   // w = 叶片透光
  shaft: vec4f,    // 光束颜色；w = 雾浓度
  air: vec4f,      // 雾里的天光；w = 前向散射 g
  ambUp: vec4f, ambLow: vec4f,       // w: 光束随树冠摇 / 雾团起伏
  skyTop: vec4f, skyLow: vec4f, skyGlow: vec4f,   // w: 日轮, 日晕, 远林浓淡
  bark: vec4f,     // w = 树冠摇摆
  mote: vec4f,     // w = 微尘大小
  bird: vec4f,     // 飞鸟所在；w = 羽毛透光
  season: vec4f,   // 变黄, 落叶, 返青, 新叶的嫩
  leaf: vec4f,     // 叶量, 冬天留住的枯叶, 翻动, 侧缘闪光
  fog: vec4f,      // 雾层高度, 眼前清空, 雾团大小, 叶子对光束的遮挡
  more: vec4f,     // 避让(米), 积雪, 尘亮度, 一年里转到哪(0..4)
  counts: vec4f,   // 尘, 落叶, 雪 的只数
  greenA: vec4f, greenB: vec4f, lime: vec4f, gold: vec4f, copper: vec4f, dry: vec4f,
};
@group(0) @binding(1) var<uniform> W: World;

/// 任意一处 → 太阳图：xy 为 0..1（纵向循环），z 为 0..1 的深度
fn toSun(p: vec3f) -> vec3f {
  let q = p.xy - W.sun.xy / W.sun.z * p.z;
  return vec3f(q.x / W.mapA.x * 0.5 + 0.5, fract(q.y / W.sun.w), 1.0 - p.z / W.mapA.w);
}
/// 树冠随风：越高晃得越多；沿林子、沿时间都是整数个波
fn swayAt(y: f32, z: f32, phase: f32) -> vec3f {
  let t = W.sunV.w * TAU; let q = y / W.sun.w * TAU;
  let k = pow(max(z, 0.0) / 22.0, 1.6) * W.bark.w;
  let gust = 0.6 + 0.4 * sin(t * 2.0 - q);
  return vec3f((sin(t * 3.0 - q + phase) * 0.17 + sin(t * 7.0 + phase * 2.0) * 0.035) * gust, sin(t * 2.0 - q + phase * 1.3) * 0.11, 0.0) * k;
}
`,Le=18,tn=28,P0=32,Bn=4096,On=2048,Ot=[256,96,64],E0=3.2;function T0(n){const e=new ht(n),t=[],s=(o,a,c,u=1)=>t.push({sp:o,x:a,y:c,yaw:e.u()*6.283,scale:u*e.range(.92,1.08),phase:e.u()*6.283});s(0,-4.1,5.6,1.08),s(1,4.7,8.6,1.04),s(2,-5.6,13.6,1),s(0,7.6,1.6,1.06),s(1,6.4,15,.94);const r=(o,a,c,u,d,z)=>{for(let h=0,M=0;h<o&&M<6e3;M++){const v=e.sign()*re(c,u,e.u()**.9),l=e.u()*Le;t.some(g=>{if(z&&g.sp>2)return!1;const m=Math.abs(l-g.y);return Math.hypot(v-g.x,Math.min(m,Le-m))<d})||s(a[h++%a.length],v,l)}};return r(12,[1,2,0],9,30,5,!0),r(13,[3,4],6.4,25,3.6,!1),r(26,[5,6],4.6,17,2.4,!1),t}const U0=[[1.2,9.5,3.4],[-7.5,3.5,2.6],[8.5,13.5,2.8],[-9,11.5,2.2],[6.5,5,1.7],[-3.6,16.5,1.9],[15,6,2.6],[-16,7,2.8]];function F0(n,e){const r=new Uint8Array(73728),o=e.filter(c=>c.sp<3);for(let c=0;c<72;c++)for(let u=0;u<256;u++){const d=((u+.5)/256-.5)*64,z=(c+.5)/72*Le,h=o.flatMap(M=>[-Le,0,Le].map(v=>Math.hypot(d-M.x,z-M.y-v))).sort((M,v)=>M-v);r[(c*256+u)*4]=pe((h[1]-h[0])/8)*255,r[(c*256+u)*4+2]=pe(.5+Math.min(...U0.flatMap(([M,v,l])=>[-Le,0,Le].map(x=>Math.hypot(d-M,z-v-x)-l)))/8)*255,r[(c*256+u)*4+1]=pe(Math.abs(d-.8*Math.sin(z/Le*me)-.45*Math.sin(z/Le*me*2+1.7))/8)*255}const a=n.device.createTexture({size:[256,72],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return n.device.queue.writeTexture({texture:a},r,{bytesPerRow:256*4},[256,72]),a}const nn=n=>n.map(e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4),De=(n,e,t=1)=>n.map((s,r)=>s*e[r]*t);async function W0(n,e){const t=new Mn(n),s=new Sn(n,t,!1),r=n.uniform(104),o=[];for(const[T,oe,ae]of[["tall",0,1],["tall",0,2],["tall",0,6],["middle",1,3],["middle",1,4],["sapling",2,5],["sapling",2,7]]){const ye=q0(L0[T],ae);o.push({tree:ye,tier:oe,cards:n.storage(new Uint8Array(ye.cards)),bark:n.storage(new Uint8Array(ye.barkVerts)),index:n.index(ye.barkIndex)}),await new Promise(se=>setTimeout(se))}const a=T0(+(Fe.get("seed")??5)),c=b0(n).createView({dimension:"2d-array"}),u=F0(n,a).createView(),d=n.target(Bn,On,pt).createView(),z=n.target(Bn,On,Pe).createView(),h=n.volume(...Ot,"rgba8unorm").createView(),M=dt+In,v=M+Zt+A0,l={samples:1,constants:{SUNVIEW:1}},x={bark:n.render({code:v,vs:"barkVS",fs:"barkFS"}),soil:n.render({code:v,vs:"soilVS",fs:"soilFS"}),card:n.render({code:v,vs:"cardVS",fs:"cardFS",a2c:!0}),barkZ:n.render({code:v,vs:"barkVS",fs:null,...l}),cardZ:n.render({code:v,vs:"cardVS",fs:"cardFront",targets:[],...l}),barkN:n.render({code:v,vs:"barkVS",fs:"barkLayers",depth:null,blend:Ye,...l}),cardN:n.render({code:v,vs:"cardVS",fs:"cardLayers",depth:null,blend:Ye,...l}),sky:n.render({code:M+S0,vs:"fullscreen",fs:"skyFS",depth:{write:!1,compare:"less-equal"}}),motes:n.render({code:M+g0,depth:{write:!1,compare:"less"},blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}),bake:n.compute(M+Zt+m0,"bake"),march:n.screen(M+Wn,[Pe],"march"),lay:n.screen(M+Wn,[Pe],"lay",{color:{srcFactor:"one",dstFactor:"src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}})},g=t.u,m=1400,q=9,V=new Float32Array(m*8),R=n.storage(V.byteLength),D=new Float32Array(a.length*q*8),p=n.storage(D.byteLength),f={0:g,1:r,2:d,3:z},L={bark:n.bind(x.bark,0,f),soil:n.bind(x.soil,0,f),card:n.bind(x.card,0,f),barkZ:n.bind(x.barkZ,0,{0:g,1:r}),cardZ:n.bind(x.cardZ,0,{0:g,1:r}),barkN:n.bind(x.barkN,0,{0:g,1:r,2:d}),cardN:n.bind(x.cardN,0,{0:g,1:r,2:d}),sky:n.bind(x.sky,0,{0:g,1:r}),motes:n.bind(x.motes,0,{0:g,1:r}),bake:n.bind(x.bake,0,{1:r,2:d,3:z})},k=n.bind(x.motes,1,[h,n.linear]),y=n.bind(x.bake,1,[h]),E=n.bind(x.soil,1,{6:n.linearRepeat,7:h}),B=o.map(T=>({bark:n.bind(x.bark,1,{0:R,1:T.bark,6:n.linearRepeat,7:h}),barkZ:n.bind(x.barkZ,1,{0:p,1:T.bark}),barkN:n.bind(x.barkN,1,{0:p,1:T.bark}),card:n.bind(x.card,1,{0:R,2:T.cards,3:c,4:n.aniso,5:u,6:n.linearRepeat}),cardZ:n.bind(x.cardZ,1,{0:p,2:T.cards,3:c,4:n.aniso,5:u,6:n.linearRepeat}),cardN:n.bind(x.cardN,1,{0:p,2:T.cards,3:c,4:n.aniso,5:u,6:n.linearRepeat})})),C=new Qn(n,g,r,h,In),X=[0,Math.cos(.925),Math.sin(.925)],J={speed:1,turning:!1,stay:6,cling:1,fallen:1,snow:1,frost:1,sunUp:53,sunSide:0,sun:1,ambient:1,sky:1,aureole:1,through:1,sheen:1,haze:1,hazeTop:26,forward:0,beams:1,airGlow:1,clear:5,block:2.1,shadowSway:.7,mist:.7,mistSize:5,beamTint:[1,1,1],airTint:[1,1,1],farTint:[1,1,1],wind:1,flutter:.2,leaves:1,shy:.45,dust:14e3,dustSize:1,dustGlow:1,lens:1,aim:0,side:0,stroll:1,follow:.12,near:!1,nearSide:0,feather:1,exposure:1,contrast:1,saturation:1,bloom:1,vignette:.36,crush:1,grain:.016,dark:[1,1,1],light:[1,1,1]},i={time:0,play:!0,season:1,...structuredClone(J),near:Fe.has("bird")};Fe.has("season")&&(i.season=Ge(+Fe.get("season"),4));let P=i.season,F=0,S=-1;const W=e.choices(w0,T=>{i.turning=!1,P=i.season+Ge(T-i.season,4)}),w=e;w.slider(i,"time","时刻",0,Le,.01,()=>i.play=!1),w.slider(i,"speed","快慢",0,3,.01),w.toggle(i,"play","播放"),w.group("季节",!0),w.slider(i,"season","一年",0,4,.01,()=>(P=i.season,i.turning=!1)),w.toggle(i,"turning","四季流转"),w.slider(i,"stay","每季停留 秒",0,30,.5),w.slider(i,"cling","冬留枯叶",0,1.17,.01),w.slider(i,"fallen","飘落的叶",0,3,.01),w.slider(i,"snow","雪",0,3,.01),w.slider(i,"frost","枝上积雪",0,1,.01),w.group("阳光与天空"),w.slider(i,"sunUp","太阳高度",30,85,.5),w.slider(i,"sunSide","太阳方位",-60,60,.5),w.slider(i,"sun","阳光",0,3,.01),w.slider(i,"ambient","环境光",0,3,.01),w.slider(i,"sky","天空亮度",0,3,.01),w.slider(i,"aureole","日晕",0,3,.01),w.slider(i,"through","叶片透光",0,3,.01),w.slider(i,"sheen","叶缘闪光",0,3,.01),w.group("雾与光束"),w.slider(i,"haze","雾浓度",0,3,.01),w.slider(i,"hazeTop","雾层高度 米",3,60,.5),w.slider(i,"beams","光束",0,3,.01),w.slider(i,"airGlow","雾里天光",0,4,.01),w.slider(i,"forward","向阳增亮",-.4,.3,.01),w.slider(i,"clear","眼前清空 米",0,12,.1),w.slider(i,"block","叶影浓淡",.3,5,.01),w.slider(i,"shadowSway","光束随风",0,3,.01),w.slider(i,"mist","雾团起伏",0,1,.01),w.slider(i,"mistSize","雾团大小 米",1.5,15,.1),w.color(i,"beamTint","光束颜色"),w.color(i,"airTint","雾的颜色"),w.color(i,"farTint","远林颜色"),w.group("树与风"),w.slider(i,"leaves","叶量",0,1,.01),w.slider(i,"shy","树冠避让 米",0,3,.01),w.slider(i,"wind","树冠摇摆",0,3,.01),w.slider(i,"flutter","叶片翻动",0,1,.01),w.group("光里的微尘"),w.slider(i,"dust","数量",0,3e4,100),w.slider(i,"dustSize","大小",.4,4,.01),w.slider(i,"dustGlow","亮度",0,4,.01),w.group("镜头"),w.slider(i,"lens","视角",.5,1.4,.01),w.slider(i,"aim","抬头 度",-35,35,.5),w.slider(i,"side","转头 度",-180,180,1),w.slider(i,"stroll","行走摇晃",0,3,.01),w.slider(i,"follow","目光随鸟",0,1,.01),w.toggle(i,"near","近看飞鸟"),w.slider(i,"nearSide","绕着鸟看 度",-180,180,1),w.slider(i,"feather","羽毛透光",0,3,.01),w.group("画面"),w.slider(i,"exposure","曝光",.3,2.5,.01),w.slider(i,"contrast","对比",.7,1.5,.01),w.slider(i,"saturation","饱和度",0,2,.01),w.slider(i,"bloom","泛光",0,4,.01),w.slider(i,"vignette","暗角",0,1,.01),w.slider(i,"crush","压暗部",0,2.5,.01),w.slider(i,"grain","颗粒",0,.08,.001),w.color(i,"dark","暗部颜色"),w.color(i,"light","亮部颜色"),w.group("还原"),w.button("全部恢复默认",()=>Object.assign(i,structuredClone(J)));const te=e.canvas;let N=0,G=0,H=null;te.style.cursor="grab",te.addEventListener("pointerdown",T=>(H={id:T.pointerId,x:T.clientX,y:T.clientY},te.setPointerCapture(T.pointerId))),te.addEventListener("pointermove",T=>{H?.id===T.pointerId&&(N-=(T.clientX-H.x)*.12,G=pe(G+(T.clientY-H.y)*.12,-60,60),H.x=T.clientX,H.y=T.clientY)});for(const T of["pointerup","pointercancel"])te.addEventListener(T,()=>H=null);te.addEventListener("dblclick",()=>N=G=0);let Z=[];const ne=T=>{const oe=T[1]/T[2]*tn,ae=Math.floor(Math.min(0,oe)/Le)-1,ye=Math.min(ae+q-1,Math.ceil(Math.max(0,oe)/Le)+1);let se=0;Z=o.map((ee,j)=>{const fe=se;for(const K of a)if(K.sp===j)for(let de=ae;de<=ye;de++)D.set([K.x,K.y+de*Le,0,K.yaw,K.scale,K.phase,ee.tier,0],se++*8);return{sp:j,first:fe,count:se-fe}}),n.write(p,D)},ce=T=>{const oe=(ee,j,fe)=>{ee.setPipeline(x[j]),ee.setBindGroup(0,L[j]);for(const K of Z){const de=o[K.sp];ee.setBindGroup(1,B[K.sp][j]),ee.setIndexBuffer(de.index,"uint32"),ee.drawIndexed(de.tree.barkCuts[2],K.count,0,0,K.first)}ee.setPipeline(x[fe]),ee.setBindGroup(0,L[fe]);for(const K of Z)ee.setBindGroup(1,B[K.sp][fe]),ee.draw(6*Math.floor(o[K.sp].tree.cardCount*.7),K.count,0,K.first)},ae=T.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:d,depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});oe(ae,"barkZ","cardZ"),ae.end();const ye=T.beginRenderPass({colorAttachments:[{view:z,loadOp:"clear",storeOp:"store"}]});oe(ye,"barkN","cardN"),ye.end();const se=T.beginComputePass();se.setPipeline(x.bake),se.setBindGroup(0,L.bake),se.setBindGroup(1,y),se.dispatchWorkgroups(Ot[0]/4,Ot[1]/4,Ot[2]/4),se.end()};let Q,b,U,_="",$=99;return{loop:Le,state:i,resize(T,oe){if(!s.resize(T,oe))return;Q?.destroy(),Q=n.target(T/2,oe/2);const ae=s.depthMS.createView();b=n.bind(x.march,0,{0:g,1:r,2:h,3:n.linear,4:ae}),U=n.bind(x.lay,0,{0:g,4:ae,5:Q.createView()})},draw(T,oe,ae,ye){i.turning&&P<=i.season&&(F+=ae,F>i.stay&&(P=Math.floor(i.season+1.001),F=0)),P>i.season&&(i.season=Math.min(P,i.season+ae/E0),i.season>=4&&P>=4&&(i.season-=4,P-=4));const se=Math.round(P)%4;se!==S&&W(S=se);const ee=i.season,j=k0(ee),fe=z0(ee),K=M0(ee),de=Ge(i.time,Le)/Le,ve=de*Math.PI*2,ie=i.stroll,we=[.3*ie*Math.sin(ve),de*Le,1.7+.045*ie*Math.sin(ve*2)],Ce=i.sunUp*Math.PI/180,Ae=i.sunSide*Math.PI/180,Be=[Math.sin(Ae)*Math.cos(Ce),Math.cos(Ae)*Math.cos(Ce),Math.sin(Ce)],Ve=s.w/s.h,st=ue(.55,1.7,Ve),Oe=re(45,42,st)*i.lens;C.pose(de,we,X,[0,1,0],Le);const _e=[C.at[0]-we[0],C.at[1]-we[1],C.at[2]-we[2]];let rt=41+1.1*ie*Math.cos(ve),Mt=2.4*ie*Math.sin(ve-.4);rt=re(rt,Math.atan2(_e[2],Math.hypot(_e[0],_e[1]))*180/Math.PI-8,i.follow*.6)+i.aim+G,Mt=re(Mt,Math.atan2(_e[0],_e[1])*180/Math.PI,i.follow)+i.side+N;const St=pe(rt,-80,88)*Math.PI/180,Lt=Mt*Math.PI/180;let ot=we,at=[we[0]+Math.sin(Lt)*Math.cos(St),we[1]+Math.cos(Lt)*Math.cos(St),we[2]+Math.sin(St)],it=Oe;if(i.near){const xe=(i.nearSide+N*2)*Math.PI/180,Ue=(-50-G)*Math.PI/180,Je=3.4*i.lens;ot=[C.at[0]-Math.sin(xe)*Math.cos(Ue)*Je,C.at[1]-Math.cos(xe)*Math.cos(Ue)*Je,C.at[2]+Math.sin(Ue)*Je],at=C.at,it=re(30,22,st)}t.set(ot,at,Math.tan(it*Math.PI/180),s.w,s.h,.2,130,i.time,ye);const Y=i;r.v(0,...Be,Le).v(1,0,0,0,de).v(2,P0,0,Le/2,tn).v(3,tn/Be[2]),r.v(4,...De(j.sunCol,[1,1,1],Y.sun),j.through*Y.through),r.v(5,...De(j.shaft,nn(Y.beamTint),Y.beams*Y.sun),j.haze*Y.haze).v(6,...De(j.air,nn(Y.airTint),Y.airGlow),pe(j.g+Y.forward,0,.93)),r.v(7,...De(j.ambUp,[1,1,1],Y.ambient),Y.shadowSway).v(8,...De(j.ambLow,[1,1,1],Y.ambient),Y.mist),r.v(9,...De(j.skyTop,[1,1,1],Y.sky),j.disc).v(10,...De(j.skyLow,nn(Y.farTint)),Y.aureole).v(11,...De(j.skyGlow,[1,1,1],Y.sky),1),r.v(12,...j.bark,Y.wind).v(13,...j.mote,Y.dustSize).v(14,...C.at,j.feather*Y.feather);const mt=K.snow*Y.snow,xt=pe(Math.min((ee-2.55)/.4,(3.7-ee)/.4))*Y.frost,he=Math.floor(Y.dust*(1-.75*K.snow)),ke=Math.floor(260*K.leaves*Y.fallen),ct=Math.floor(15e3*mt);r.v(15,...fe).v(16,Y.leaves,Y.cling,Y.flutter,Y.sheen).v(17,Y.hazeTop,Y.clear,Y.mistSize,Y.block),r.v(18,Y.shy,xt,Y.dustGlow,ee).v(19,he,ke,ct),r.v(20,.035,.085,.026).v(21,.105,.17,.03).v(22,.2,.32,.055).v(23,.6,.46,.05).v(24,.5,.25,.045).v(25,.2,.135,.09),r.push();const Te=[Be,fe.slice(1,3),Y.leaves,Y.shy,Y.cling,Y.block].join();Te!==_&&(++$>=2||P<=ee)&&(ne(Be),ce(T),_=Te,$=0);const Ke=o.flatMap(()=>[[],[],[]]);for(const xe of a){const Ue=o[xe.sp].tree,Je=o[xe.sp].tier,Bt=Je===2?34:64;for(let yt=-4;yt<=4;yt++){const Ne=xe.y+yt*Le,bt=Math.hypot(xe.x-ot[0],Ne-ot[1]);bt>Bt||!t.sees([xe.x,Ne,Ue.height*.5*xe.scale],Math.hypot(Ue.radius,Ue.height*.5)*xe.scale)||Ke[xe.sp*3+(bt<20?0:bt<40?1:2)].push({s:xe,y:Ne,d:bt})}}let je=0;const Ft=[];Ke.forEach((xe,Ue)=>{if(!xe.length)return;xe.sort((Ne,bt)=>Ne.d-bt.d);const Je=Math.floor(Ue/3),Bt=o[Je].tier,yt=je;for(const Ne of xe)je<m&&V.set([Ne.s.x,Ne.y,0,Ne.s.yaw,Ne.s.scale,Ne.s.phase,Bt,Bt===2?Ne.d*1.75:Ne.d],je++*8);Ft.push({sp:Je,lod:Ue%3,first:yt,count:je-yt,d:xe[0].d})}),Ft.sort((xe,Ue)=>xe.lod-Ue.lod||xe.d-Ue.d),n.write(R,V);const Me=s.begin(T);C.draw(Me),Me.setPipeline(x.bark),Me.setBindGroup(0,L.bark);for(const xe of Ft){const Ue=o[xe.sp];Me.setBindGroup(1,B[xe.sp].bark),Me.setIndexBuffer(Ue.index,"uint32"),Me.drawIndexed(Ue.tree.barkCuts[3-xe.lod],xe.count,0,0,xe.first)}Me.setPipeline(x.card),Me.setBindGroup(0,L.card);for(const xe of Ft){const Ue=o[xe.sp].tier===2?1:[1,.82,.36][xe.lod];Me.setBindGroup(1,B[xe.sp].card),Me.draw(6*Math.floor(o[xe.sp].tree.cardCount*Ue),xe.count,0,xe.first)}Me.setPipeline(x.soil),Me.setBindGroup(0,L.soil),Me.setBindGroup(1,E),Me.draw(6),Me.setPipeline(x.sky),Me.setBindGroup(0,L.sky),Me.draw(3),Me.setPipeline(x.motes),Me.setBindGroup(0,L.motes),Me.setBindGroup(1,k),Me.draw(6,he+ke+ct),Me.end();const Wt=T.beginRenderPass({colorAttachments:[{view:Q.createView(),loadOp:"clear",storeOp:"store"}]});Wt.setPipeline(x.march),Wt.setBindGroup(0,b),Wt.draw(3),Wt.end();const It=T.beginRenderPass({colorAttachments:[{view:s.hdr.createView(),loadOp:"load",storeOp:"store"}]});It.setPipeline(x.lay),It.setBindGroup(0,U),It.draw(3),It.end();const Qe=j.look;s.look={...Kt(),threshold:1.1,white:[1,1,1],exposure:Qe.exposure*Y.exposure,contrast:Qe.contrast*Y.contrast,saturation:Qe.saturation*Y.saturation,bloom:Qe.bloom*Y.bloom,vignette:Y.vignette,grain:Y.grain,crush:Qe.crush*Y.crush,toe:Qe.toe,cool:De(Qe.cool,Y.dark),warm:De(Qe.warm,Y.light)},s.run(T,ye,oe)}}}async function lt(n,e,t){const s=new p0(n,e),r=new l0(s.canvas);try{await r.init(),r.device.lost.then(g=>g.reason!=="destroyed"&&s.fail("显卡连接中断了，刷新页面就能继续。"));const o=await t(r,s);let a=+(Fe.get("cap")??3.6)*1e6;const c=()=>{const g=Math.min(devicePixelRatio||1,2);let m=Math.max(16,Math.round(innerWidth*g)),q=Math.max(16,Math.round(innerHeight*g));const V=Math.min(1,Math.sqrt(a/(m*q)));m=Math.round(m*V),q=Math.round(q*V),(r.canvas.width!==m||r.canvas.height!==q)&&(r.canvas.width=m,r.canvas.height=q),o.resize(m,q)};let u=0;const d=(g,m)=>{m||c();const q=r.device.createCommandEncoder();o.draw(q,(m??r.ctx.getCurrentTexture()).createView(),g,u++),r.device.queue.submit([q.finish()])};Fe.has("t")&&(o.state.time=+Fe.get("t"));for(const[g,m]of Fe)g in o.state&&typeof o.state[g]=="number"&&m!==""&&isFinite(+m)&&(o.state[g]=+m);Fe.has("pause")&&(o.state.play=!1);const z=Fe.has("hold");Object.assign(window,{__dream:{page:qn(),state:o.state,errors:r.errors,async shot(g,m=1,q=0){o.state.play=!1,o.state.time=g,c();const{width:V,height:R}=r.canvas,D=r.target(V,R,r.format);for(let C=0;C<m;C++)o.warm?.(C<m-1),d(q,D),await r.device.queue.onSubmittedWorkDone();const p=Math.ceil(V*4/256)*256,f=r.device.createBuffer({size:p*R,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),L=r.device.createCommandEncoder();L.copyTextureToBuffer({texture:D},{buffer:f,bytesPerRow:p},[V,R]),r.device.queue.submit([L.finish()]),await f.mapAsync(GPUMapMode.READ);const k=new Uint8Array(f.getMappedRange()),y=new ImageData(V,R),E=r.format==="bgra8unorm";for(let C=0;C<R;C++)for(let X=0;X<V;X++){const J=C*p+X*4,i=(C*V+X)*4;y.data[i]=k[J+(E?2:0)],y.data[i+1]=k[J+1],y.data[i+2]=k[J+(E?0:2)],y.data[i+3]=255}f.destroy(),D.destroy();const B=document.createElement("canvas");return B.width=V,B.height=R,B.getContext("2d").putImageData(y,0,0),B.toDataURL("image/jpeg",.93)}}});let h=performance.now(),M=h,v=0;const l=g=>{if(v++,g-M<1500)return;const m=(g-M)/v;s.status(`${Math.round(1e3/m)} 帧/秒 · ${r.canvas.width}×${r.canvas.height}`),m>24&&m<500&&!Fe.has("cap")&&a>7e5&&(a=Math.max(7e5,Math.min(a,r.canvas.width*r.canvas.height)*.72)),M=g,v=0},x=g=>{const m=Math.min((g-h)/1e3,.1);h=g,l(g),o.state.play&&(o.state.time=(o.state.time+m*o.state.speed)%o.loop),d(m),s.sync(),requestAnimationFrame(x)};z||(d(0),await r.device.queue.onSubmittedWorkDone(),requestAnimationFrame(x)),s.ready()}catch(o){console.error(o),s.fail(o instanceof Error?o.message:String(o))}}const I0=`// 空气里的光。先把太阳图烘成一块太阳空间的小体积（每格取一片范围内的平均），再在半分辨率画面上沿视线步进。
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
`,yn=512,Cn=8,B0=`
@group(0) @binding(0) var<uniform> A: vec4f;  // 层号

struct Ink { rgb: vec3f, a: f32 };
fn over(dst: ptr<function, Ink>, rgb: vec3f, a: f32) {
  let k = sat(a);
  (*dst).rgb = mix((*dst).rgb, rgb, k);
  (*dst).a = max((*dst).a, k);
}
fn cover(d: f32) -> f32 { return sat(0.5 - d * f32(${yn}) * 0.8); }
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
}`,O0=`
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
}`;function C0(n){const e=n.device.createTexture({size:[yn,yn,4],format:"rgba8unorm",mipLevelCount:Cn,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),t=n.screen(B0,["rgba8unorm"]),s=n.screen(O0,["rgba8unorm"]),r=n.device.createCommandEncoder(),o=(a,c)=>e.createView({dimension:"2d",baseArrayLayer:a,arrayLayerCount:1,baseMipLevel:c,mipLevelCount:1});for(let a=0;a<4;a++){const c=n.uniform(4).v(0,a);c.push();for(let u=0;u<Cn;u++){const d=r.beginRenderPass({colorAttachments:[{view:o(a,u),loadOp:"clear",storeOp:"store"}]}),z=u===0?t:s;d.setPipeline(z),d.setBindGroup(0,u===0?n.bind(z,0,[c]):n.bind(z,0,[o(a,u-1)])),d.draw(3),d.end()}}return n.device.queue.submit([r.finish()]),e}const Ct=[{name:"紫藤",hint:"清晨，花穗垂进光里",sunCol:[5.2,4.3,3.4],through:1,shaft:[.2,.36,.62],haze:.026,air:[.014,.034,.066],g:.6,ambUp:[.16,.2,.32],ambLow:[.03,.04,.075],skyTop:[.26,.27,.42],skyLow:[.07,.13,.24],skyGlow:[.95,.66,.5],stars:0,aurora:0,disc:1,bark:[.16,.14,.18],mote:[1.5,1.25,.95],leaves:{a:[.07,.2,.15],b:[.2,.3,.2],layer:0,keep:.8},trails:{a:[.36,.16,.72],b:[.8,.5,.95],layer:1,keep:1},feather:.5,look:{exposure:.84,saturation:1.12,cool:[.92,.98,1.14],warm:[1.05,.99,.94],toe:[.006,.008,.02],crush:.09}},{name:"樱暮",hint:"黄昏，落瓣如雨",sunCol:[5.4,3.5,2.5],through:.95,shaft:[.62,.34,.2],haze:.024,air:[.022,.018,.05],g:.6,ambUp:[.14,.13,.27],ambLow:[.035,.025,.065],skyTop:[.3,.24,.42],skyLow:[.13,.09,.24],skyGlow:[1.15,.6,.27],stars:0,aurora:0,disc:1,bark:[.17,.11,.12],mote:[1.25,.72,.78],leaves:{a:[.78,.26,.42],b:[.95,.74,.78],layer:2,keep:.86},trails:{a:[.85,.3,.42],b:[1,.7,.62],layer:1,keep:.75},feather:.55,look:{exposure:.86,saturation:1.08,cool:[1,.94,1.08],warm:[1.06,.99,.93],toe:[.018,.006,.016],crush:.07}},{name:"星霜",hint:"寒夜，枝上只剩光",sunCol:[1.7,2.2,3.2],through:.95,shaft:[.1,.24,.5],haze:.019,air:[.004,.013,.03],g:.6,ambUp:[.12,.19,.33],ambLow:[.03,.045,.09],skyTop:[.008,.016,.055],skyLow:[.01,.03,.075],skyGlow:[.12,.2,.34],stars:1,aurora:1,disc:.7,bark:[.17,.2,.27],mote:[1,1.2,1.5],leaves:{a:[.55,.72,.95],b:[.85,.9,1],layer:3,keep:.85},trails:{a:[.3,.42,1],b:[.75,.7,1],layer:1,keep:.34},feather:.42,look:{exposure:.92,saturation:1.12,cool:[.9,.98,1.14],warm:[.97,1,1.05],toe:[.004,.01,.024],crush:.03}}];function R0(n,e,t){const s=(r,o)=>typeof r=="number"?re(r,o,t):Array.isArray(r)?r.map((a,c)=>s(a,o[c])):r&&typeof r=="object"?Object.fromEntries(Object.keys(r).map(a=>[a,s(r[a],o[a])])):r;return s(n,e)}const V0=`// 光里的微粒：春天是金尘，暮色里是落瓣，寒夜是雪。位置是相位的函数，一圈循环后回到原处。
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
`,Rn=`@group(0) @binding(2) var vol: texture_3d<f32>;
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
`,N0=`/// 梦境的天：近太阳处是奶油与蜜桃色，往外沉到季节自己的颜色；夜里有星和一道极光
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
`,G0={giant:{height:24,bare:.44,limbs:9,limbLen:7.6,boughs:8,twigs:7,cards:15,trails:1.7,size:.5,sway:.9},middle:{height:12.5,bare:.36,limbs:8,limbLen:4.2,boughs:6,twigs:6,cards:13,trails:1,size:.4,sway:.6},young:{height:5.4,bare:.22,limbs:9,limbLen:2.1,boughs:5,twigs:5,cards:10,trails:.25,size:.3,sway:.25}},_0=.011**2;function D0(n,e){const t=new ht(e*7919+17),s=[],r=n.height,o=(i,P,F,S,W,w,te)=>{const N=[i];let G=i,H=I(P);const Z=t.dir();for(let ne=1;ne<=S;ne++){const ce=ne/S,Q=W*(.9-1.7*ce*ce);H=I(O(O(H,[0,0,Q/S]),O(A(t.dir(),w),A(ge(Z,H),w*1.6/S)))),G=Se(G,H,F/S),N.push(G)}return{pts:N,kids:[],r:[],level:te}},a=({pts:i},P)=>{const F=i[P-1]??i[P],S=i[P+1]??i[P];return I(le(S,F))},c=i=>{const P=n.cards;for(let S=0;S<P;S++){const W=re(.12,1,(S+t.u()*.6)/P)*(i.pts.length-1),w=Math.min(Math.floor(W),i.pts.length-2),te=Se(i.pts[w],le(i.pts[w+1],i.pts[w]),W-w),N=a(i,w),G=A(I(ge(N,[0,0,1])),S&1?1:-1),H=I(O(O(A(N,.7),A(G,S===P-1?.1:.95)),O([0,0,t.range(-.35,.3)],A(t.dir(),.35)))),Z=I(O([0,0,1],A(t.dir(),.75))),ne=I(le(Z,A(H,Ee(Z,H))));s.push({p:te,axis:H,nor:ne,size:n.size*t.range(.75,1.25),kind:0,deep:0})}let F=n.trails*t.range(.4,1.6);for(;F>t.u();){F-=1;const S=1+Math.floor(t.u()*(i.pts.length-1)),W=i.pts[Math.min(S,i.pts.length-1)],w=1+Math.floor(t.u()*2.4),te=n.size*t.range(1.2,2);for(let N=0;N<w;N++){const G=I([t.range(-.1,.1),t.range(-.1,.1),-1]),H=t.u()*me,Z=I(le([Math.cos(H),Math.sin(H),0],A(G,Ee([Math.cos(H),Math.sin(H),0],G))));s.push({p:[W[0]+t.range(-.04,.04),W[1]+t.range(-.04,.04),W[2]-N*te*.62],axis:G,nor:Z,size:te*(1-.18*N),kind:1,deep:0})}}},u=16,d=o([0,0,0],[t.range(-.06,.06),t.range(-.06,.06),1],r*.86,u,.25,.035*n.sway*10/u+.02,0),z=2.39996,h=t.u()*me;for(let i=0;i<n.limbs;i++){const P=i/(n.limbs-1),F=re(n.bare/.86,.97,Math.pow(P,.8))*u,S=pe(Math.floor(F),1,u-1),W=Se(d.pts[S],le(d.pts[S+1]??d.pts[S],d.pts[S]),F-S),w=h+i*z+t.range(-.3,.3),te=re(.42,1.15,P),N=n.limbLen*re(1,.5,P*P)*t.range(.85,1.12),G=o(W,[Math.cos(w),Math.sin(w),te],N,9,.85,.075,1);d.kids.push({at:S,b:G});for(let H=0;H<n.boughs;H++){const Z=re(.3,1,(H+.5*t.u())/n.boughs),ne=pe(Math.round(Z*9),1,9),ce=a(G,ne),Q=kt(jt(ce),ce,0),b=I(ge(ce,[0,0,1])),U=I(O(A(ce,.62),O(A(Math.abs(ce[2])>.95?Q:b,H&1?.85:-.85),[0,0,t.range(-.1,.45)]))),_=N*.42*re(1.1,.6,Z)*t.range(.8,1.2),$=o(G.pts[ne],U,_,6,.55,.11,2);G.kids.push({at:ne,b:$});for(let T=0;T<n.twigs;T++){const oe=re(.22,1,(T+.5*t.u())/n.twigs),ae=pe(Math.round(oe*6),1,6),ye=a($,ae),se=I(ge(ye,[0,0,1])),ee=I(O(A(ye,.6),O(A(se,T&1?.8:-.8),A(t.dir(),.35)))),j=o($.pts[ae],ee,_*.55*t.range(.7,1.2),4,.1,.13,3);$.kids.push({at:ae,b:j}),c(j)}}}const M=i=>{const P=i.pts.length,F=new Array(P).fill(0);for(const W of i.kids)F[W.at]+=M(W.b);let S=_0;for(let W=P-1;W>=0;W--){S+=F[W]*.52;const w=i.level===0?1+.75*Math.exp(-i.pts[W][2]/(r*.035)):1;i.r[W]=Math.sqrt(S)*w}return S};M(d);const v=[],l=i=>{v.push({b:i,thick:i.r[0]}),i.kids.forEach(P=>l(P.b))};l(d),v.sort((i,P)=>P.thick-i.thick);let x=0,g=0;const m=i=>i.b.level===0?14:i.b.level===1?8:i.b.level===2?5:3;for(const i of v){const P=m(i),F=i.b.pts.length;x+=(P+1)*F,g+=P*(F-1)*6}const q=new ArrayBuffer(x*32),V=new Float32Array(q),R=new Uint32Array(q),D=new Uint32Array(g);let p=0,f=0;const L=[0,0,0,0];for(const i of v){const P=m(i),{pts:F,r:S}=i.b,W=p;let w=jt(a(i.b,0)),te=0;for(let N=0;N<F.length;N++){const G=a(i.b,N);w=I(le(w,A(G,Ee(w,G))));const H=ge(G,w);N&&(te+=Math.hypot(...le(F[N],F[N-1])));for(let Z=0;Z<=P;Z++){const ne=Z/P*me,ce=O(A(w,Math.cos(ne)),A(H,Math.sin(ne))),Q=i.b.level===0?1+(.05+.22*Math.exp(-F[N][2]/1.1))*Math.sin(ne*5+F[N][2]*.35):1,b=N===F.length-1?S[N]*.4:S[N]*Q,U=Se(F[N],ce,b);V.set([U[0],U[1],U[2],S[N]],p*8),R[p*8+4]=nt(ce),V[p*8+5]=Z/P,V[p*8+6]=te,V[p*8+7]=i.b.level,p++}}for(let N=0;N<F.length-1;N++)for(let G=0;G<P;G++){const H=W+N*(P+1)+G,Z=H+P+1;D.set([H,H+1,Z,Z,H+1,Z+1],f),f+=6}L[i.b.level]=f}for(let i=1;i<4;i++)L[i]=Math.max(L[i],L[i-1]);let k=0;for(const i of s)k=Math.max(k,Math.hypot(i.p[0],i.p[1]));const y=r*(n.bare+1)*.5,E=r*(1-n.bare)*.55;for(const i of s)i.deep=pe(1-Math.hypot(i.p[0]/k,i.p[1]/k,(i.p[2]-y)/E));for(let i=s.length-1;i>0;i--){const P=Math.floor(t.u()*(i+1));[s[i],s[P]]=[s[P],s[i]]}const B=new ArrayBuffer(s.length*32),C=new Float32Array(B),X=new Uint32Array(B);let J=0;return s.forEach((i,P)=>{C.set([...i.p,i.size],P*8),X[P*8+4]=nt(i.axis),X[P*8+5]=nt(i.nor),X[P*8+6]=ut(t.u(),t.u(),t.u(),i.deep),C[P*8+7]=i.kind,J=Math.max(J,i.p[2])}),{barkVerts:q,barkIndex:D,barkCuts:L,cards:B,cardCount:s.length,radius:k+1,height:J+.6}}const H0=`// 树皮与花叶卡片。同一份顶点代码画三遍：画面、太阳图的“最先一层”、太阳图的“累计层数”。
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
`,We=18,Vn=4096,Nn=2048,$0=32,Gn=26,Rt=[256,128,64],j0=16e3;function Z0(n){const e=new ht(n),t=[],s=(a,c,u)=>{const d=Math.abs(c-u.y);return Math.hypot(a-u.x,Math.min(d,We-d))},r=(a,c,u,d=1)=>t.push({sp:a,x:c,y:u,yaw:e.u()*6.283,scale:d*e.range(.92,1.1),phase:e.u()*6.283});r(0,-5.4,4.2,1.04),r(1,5.9,10.5,1),r(2,-7.2,13.6,.96);const o=(a,c,u,d,z,h)=>{let M=0;for(let v=0;v<a&&M<4e3;M++){const l=e.sign()*re(u,d,e.u()),x=e.u()*We;t.some(g=>h(g)&&s(l,x,g)<z)||(r(c[v%c.length],l,x),v++)}};return o(8,[0,1,2],6,27,6.2,a=>a.sp<3),o(8,[3,4],6.2,22,4.2,()=>!0),o(16,[5,6],3.6,15,2.3,()=>!0),t}function X0(n,e){const r=new Uint8Array(49152),o=e.filter(c=>c.sp<3);for(let c=0;c<64;c++)for(let u=0;u<192;u++){const d=((u+.5)/192-.5)*64,z=(c+.5)/64*We;let h=1e9,M=1e9;for(const l of o)for(const x of[-We,0,We]){const g=Math.hypot(d-l.x,z-l.y-x);g<h?(M=h,h=g):g<M&&(M=g)}const v=Math.abs(d-.7*Math.sin(z/We*Math.PI*2));r[(c*192+u)*4]=pe((M-h)/2/4)*255,r[(c*192+u)*4+1]=pe(v/8)*255}const a=n.device.createTexture({size:[192,64],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return n.device.queue.writeTexture({texture:a},r,{bytesPerRow:768},[192,64]),a}async function Y0(n,e){const t=+(Fe.get("sun")??53)*Math.PI/180,s=[0,Math.cos(t),Math.sin(t)],r=new Mn(n),o=new Sn(n,r,!1),a=n.uniform(108),c=()=>new Promise(j=>setTimeout(j)),u=[["giant",3],["giant",8],["giant",21],["middle",5],["middle",13],["young",2],["young",9]],d=[];for(const[j,fe]of u){const K=D0(G0[j],fe);d.push({tree:K,kind:j==="giant"?0:j==="middle"?1:2,cards:n.storage(new Uint8Array(K.cards)),bark:n.storage(new Uint8Array(K.barkVerts)),index:n.index(K.barkIndex)}),await c()}const z=Z0(+(Fe.get("seed")??7)),h=C0(n),M=X0(n,z),v=I(ge(s,[1,0,0]));let l=1e9,x=-1e9,g=1e9,m=-1e9;for(const j of[0,We])for(const fe of[-1,Gn]){const K=Ee([0,j,fe],v),de=-Ee([0,j,fe],s);l=Math.min(l,K),x=Math.max(x,K),g=Math.min(g,de),m=Math.max(m,de)}g-=1;const q=(x-l)/2+.2;a.v(0,...s,We).v(2,$0,(l+x)/2,q,g);const V=n.target(Vn,Nn,pt),R=n.target(Vn,Nn,Pe),p=n.volume(...Rt,"rgba8unorm").createView(),f=dt+Kn,L=f+Zt+H0,k={SUNVIEW:1},y={bark:n.render({code:L,vs:"barkVS",fs:"barkFS",cull:"none"}),card:n.render({code:L,vs:"cardVS",fs:"cardFS",a2c:!0}),barkZ:n.render({code:L,vs:"barkVS",fs:null,samples:1,constants:k}),cardZ:n.render({code:L,vs:"cardVS",fs:"cardFront",targets:[],samples:1,constants:k}),barkN:n.render({code:L,vs:"barkVS",fs:"barkLayers",samples:1,depth:null,blend:Ye,constants:k}),cardN:n.render({code:L,vs:"cardVS",fs:"cardLayers",samples:1,depth:null,blend:Ye,constants:k}),sky:n.render({code:f+N0,vs:"fullscreen",fs:"skyFS",depth:{write:!1,compare:"less-equal"}}),motes:n.render({code:f+V0,depth:{write:!1,compare:"less"},blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}),bake:n.compute(f+Zt+I0,"bake"),march:n.screen(f+Rn,[Pe],"march"),lay:n.screen(f+Rn,[Pe],"lay",{color:{srcFactor:"one",dstFactor:"src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}})},E=1200,B=new Float32Array(E*8),C=n.storage(B.byteLength),X=new Float32Array(z.length*6*8),J=n.storage(X.byteLength),i=r.u,P=V.createView(),F=R.createView(),S={0:i,1:a,2:P,3:F},W={bark:n.bind(y.bark,0,S),card:n.bind(y.card,0,S),barkZ:n.bind(y.barkZ,0,{0:i,1:a}),cardZ:n.bind(y.cardZ,0,{0:i,1:a}),barkN:n.bind(y.barkN,0,{0:i,1:a,2:P}),cardN:n.bind(y.cardN,0,{0:i,1:a,2:P}),sky:n.bind(y.sky,0,{0:i,1:a}),motes:n.bind(y.motes,0,{0:i,1:a}),bake:n.bind(y.bake,0,{1:a,2:P,3:F})},w=n.bind(y.motes,1,[p,n.linear]),te=n.bind(y.bake,1,[p]),N=h.createView({dimension:"2d-array"}),G=M.createView(),H=d.map(j=>{const fe=(de,ve)=>n.bind(de,1,{0:ve,1:j.bark}),K=(de,ve)=>n.bind(de,1,{0:ve,2:j.cards,5:G,6:n.linearRepeat,3:N,4:n.aniso});return{bark:fe(y.bark,C),card:K(y.card,C),barkZ:fe(y.barkZ,J),cardZ:K(y.cardZ,J),barkN:fe(y.barkN,J),cardN:K(y.cardN,J)}}),Z=new Qn(n,i,a,p),ne=Math.ceil(Gn/Math.tan(t)/We)+1,ce=[];{let j=0;d.forEach((fe,K)=>{const de=j;for(const ve of z)if(ve.sp===K)for(let ie=-1;ie<=ne&&j<z.length*6;ie++)X.set([ve.x,ve.y+ie*We,0,ve.yaw,ve.scale,ve.phase,d[K].kind,0],j++*8);ce.push({sp:K,first:de,count:j-de})}),n.write(J,X)}const Q={time:0,play:!0,speed:1,mood:pe(+(Fe.get("mood")??0),0,2.999),haze:1,shafts:1,sway:.7,mist:.75,wind:1,dust:1,feather:1,exposure:1,near:Fe.has("bird")};let b=Math.floor(Q.mood),U=Math.min(2,Math.ceil(Q.mood)),_=Q.mood-b,$=!1;_===0&&(U=b),e.choices(Ct,j=>{j!==U&&(b=_>.5?U:b,U=j,_=0,$=!0)})(_>.5?U:b),e.slider(Q,"haze","雾浓度",0,2.5,.01),e.slider(Q,"shafts","光束",0,2.5,.01),e.slider(Q,"mist","雾团",0,1,.01),e.slider(Q,"wind","风",0,2.5,.01),e.slider(Q,"dust","微粒",0,1,.01),e.slider(Q,"feather","羽毛透光",0,2.5,.01),e.slider(Q,"exposure","曝光",.3,2,.01),e.toggle(Q,"near","近看飞鸟"),e.toggle(Q,"play","播放");let oe=-1,ae,ye,se;const ee=j=>{const fe=(ie,we,Ce,Ae,Be,Ve,st)=>{ie.setPipeline(we),ie.setBindGroup(0,Ae);for(const Oe of ce){const _e=d[Oe.sp];ie.setBindGroup(1,H[Oe.sp][Ve]),ie.setIndexBuffer(_e.index,"uint32"),ie.drawIndexed(_e.tree.barkCuts[2],Oe.count,0,0,Oe.first)}ie.setPipeline(Ce),ie.setBindGroup(0,Be);for(const Oe of ce)ie.setBindGroup(1,H[Oe.sp][st]),ie.draw(6*Math.floor(d[Oe.sp].tree.cardCount*.62),Oe.count,0,Oe.first)},K=j.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:P,depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});fe(K,y.barkZ,y.cardZ,W.barkZ,W.cardZ,"barkZ","cardZ"),K.end();const de=j.beginRenderPass({colorAttachments:[{view:F,loadOp:"clear",storeOp:"store"}]});fe(de,y.barkN,y.cardN,W.barkN,W.cardN,"barkN","cardN"),de.end();const ve=j.beginComputePass();ve.setPipeline(y.bake),ve.setBindGroup(0,W.bake),ve.setBindGroup(1,te),ve.dispatchWorkgroups(Rt[0]/4,Rt[1]/4,Rt[2]/4),ve.end()};return{loop:We,state:Q,resize(j,fe){if(!o.resize(j,fe))return;ae?.destroy(),ae=n.target(j/2,fe/2);const K=o.depthMS.createView();ye=n.bind(y.march,0,{0:i,1:a,2:p,3:n.linear,4:K}),se=n.bind(y.lay,0,{0:i,4:K,5:ae.createView()})},draw(j,fe,K,de){const ve=Ge(Q.time,We)/We;$&&(_+=K/3.2,_>=1&&(_=0,b=U,$=!1));const ie=R0(Ct[b],Ct[U],ue(.1,.9,_)),we=ve*Math.PI*2,Ce=ve*We,Ae=[.32*Math.sin(we),Ce,1.7+.05*Math.sin(we*2)],Be=o.w/o.h,Ve=ue(.55,1.7,Be),st=re(43,26.5,Ve),Oe=(re(41,45,Ve)+1.2*Math.cos(we))*Math.PI/180,_e=.045*Math.sin(we-.4),rt=[Math.sin(_e)*Math.cos(Oe),Math.cos(_e)*Math.cos(Oe),Math.sin(Oe)];Z.pose(ve,Ae,s,[0,1,0],We);const Mt=Q.near?Z.at:[Ae[0]+rt[0],Ae[1]+rt[1],Ae[2]+rt[2]];r.set(Ae,Mt,Math.tan((Q.near?st*.36:st)*Math.PI/180),o.w,o.h,.25,120,Q.time,de);const St=(he,ke)=>{a.v(15+he*4,...ke.leaves.a,ke.leaves.layer).v(16+he*4,...ke.leaves.b,ke.leaves.keep),a.v(17+he*4,...ke.trails.a,ke.trails.layer).v(18+he*4,...ke.trails.b,ke.trails.keep)};Ct.forEach((he,ke)=>St(ke,he)),a.v(1,...v,ve).v(3,m-g,b,U,_),a.v(4,...ie.sunCol,ie.through),a.v(5,ie.shaft[0]*Q.shafts,ie.shaft[1]*Q.shafts,ie.shaft[2]*Q.shafts,ie.haze*Q.haze),a.v(6,...ie.air,ie.g).v(7,...ie.ambUp,Q.sway).v(8,...ie.ambLow,Q.mist),a.v(9,...ie.skyTop,ie.stars).v(10,...ie.skyLow,ie.aurora).v(11,...ie.skyGlow,ie.disc),a.v(12,...ie.bark,Q.wind),a.v(13,...ie.mote,re(b,U,ue(.3,.7,_))).v(14,Z.at[0],Z.at[1],Z.at[2],ie.feather*Q.feather),a.push();const Lt=$?b+U*10+_*.99+1:b+U*10+_;Lt!==oe&&(ee(j),oe=Lt);const ot=d.flatMap(()=>[[],[],[]]);for(const he of z){const ke=d[he.sp].tree,ct=d[he.sp].kind===2?36:64;for(let Te=-1;Te<=4;Te++){const Ke=he.y+Te*We,je=Math.hypot(he.x-Ae[0],Ke-Ae[1]);je>ct||!r.sees([he.x,Ke,ke.height*.5*he.scale],Math.hypot(ke.radius,ke.height*.5)*he.scale)||ot[he.sp*3+(je<17?0:je<36?1:2)].push({s:he,y:Ke,d:je})}}let at=0;const it=[];ot.forEach((he,ke)=>{if(!he.length)return;he.sort((Te,Ke)=>Te.d-Ke.d);const ct=at;for(const Te of he)at<E&&B.set([Te.s.x,Te.y,0,Te.s.yaw,Te.s.scale,Te.s.phase,d[Te.s.sp].kind,d[Te.s.sp].kind===2?Te.d*1.7:Te.d],at++*8);it.push({sp:Math.floor(ke/3),lod:ke%3,first:ct,count:at-ct,d:he[0].d})}),it.sort((he,ke)=>he.lod-ke.lod||he.d-ke.d),n.write(C,B);const Y=o.begin(j);Z.draw(Y),Y.setPipeline(y.bark),Y.setBindGroup(0,W.bark);for(const he of it){const ke=d[he.sp];Y.setBindGroup(1,H[he.sp].bark),Y.setIndexBuffer(ke.index,"uint32"),Y.drawIndexed(ke.tree.barkCuts[3-he.lod],he.count,0,0,he.first)}Y.setPipeline(y.card),Y.setBindGroup(0,W.card);for(const he of it){const ke=d[he.sp].kind===2?1:[1,.86,.36][he.lod];Y.setBindGroup(1,H[he.sp].card),Y.draw(6*Math.floor(d[he.sp].tree.cardCount*ke),he.count,0,he.first)}Y.setPipeline(y.sky),Y.setBindGroup(0,W.sky),Y.draw(3),Q.dust>0&&(Y.setPipeline(y.motes),Y.setBindGroup(0,W.motes),Y.setBindGroup(1,w),Y.draw(6,Math.floor(j0*Q.dust))),Y.end();const mt=j.beginRenderPass({colorAttachments:[{view:ae.createView(),loadOp:"clear",storeOp:"store"}]});mt.setPipeline(y.march),mt.setBindGroup(0,ye),mt.draw(3),mt.end();const xt=j.beginRenderPass({colorAttachments:[{view:o.hdr.createView(),loadOp:"load",storeOp:"store"}]});xt.setPipeline(y.lay),xt.setBindGroup(0,se),xt.draw(3),xt.end(),o.look={...Kt(),bloom:.16,threshold:1.1,vignette:.34,grain:.016,contrast:1.12,...ie.look},o.look.exposure*=Q.exposure,o.run(j,de,fe)}}}const K0=`// 萤火虫：飞、分格、投影、去噪。每个入口只用到其中一部分绑定。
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
`;class Q0{constructor(e,t,s,r=!0){if(this.at=s,this.eye=t,this.base={eye:t,at:s},!r)return;e.style.cursor="grab",e.addEventListener("pointerdown",a=>{e.setPointerCapture(a.pointerId),this.touches.set(a.pointerId,[a.clientX,a.clientY]),this.pinch=0,e.style.cursor="grabbing"}),e.addEventListener("pointermove",a=>{const c=this.touches.get(a.pointerId);if(!c)return;const u=[a.clientX,a.clientY];if(this.touches.set(a.pointerId,u),this.touches.size===1)this.vy=(c[0]-u[0])*.005,this.vp=(u[1]-c[1])*.005,this.yaw+=this.vy,this.pitch+=this.vp;else{const[d,z]=[...this.touches.values()],h=Math.hypot(d[0]-z[0],d[1]-z[1]);this.pinch&&(this.zoom=pe(this.zoom*(this.pinch/h),.35,3)),this.pinch=h}});const o=a=>{this.touches.delete(a.pointerId),this.pinch=0,e.style.cursor="grab"};e.addEventListener("pointerup",o),e.addEventListener("pointercancel",o),e.addEventListener("wheel",a=>{a.preventDefault(),this.zoom=pe(this.zoom*Math.exp(a.deltaY*.0012),.35,3)},{passive:!1}),e.addEventListener("dblclick",()=>{this.yaw=this.pitch=this.vy=this.vp=0,this.zoom=1})}at;eye;base;yaw=0;pitch=0;zoom=1;vy=0;vp=0;touches=new Map;pinch=0;set(e,t){this.base={eye:e,at:t}}step(e){if(!this.touches.size){const u=Math.exp(-e*5);this.vy*=u,this.vp*=u,this.yaw+=this.vy,this.pitch+=this.vp}const t=le(this.base.eye,this.base.at),s=Re(t),r=Math.atan2(t[1],t[0]),o=Math.asin(t[2]/s),a=pe(o+this.pitch,-.15,1.5);this.pitch=a-o;const c=r+this.yaw;this.at=this.base.at,this.eye=O(this.at,A([Math.cos(a)*Math.cos(c),Math.cos(a)*Math.sin(c),Math.sin(a)],s*this.zoom))}}const sn=[[0,-.074],[.045,-.071],[.088,-.054],[.119,-.022],[.129,.012],[.122,.04],[.106,.054],[.09,.047],[.079,.022],[.062,-.004],[.034,-.0185],[0,-.022]],vt=400,Ie=[],Xe=[0];{const n=t=>sn[Math.max(0,Math.min(sn.length-1,t))],e=sn.length-1;for(let t=0;t<=vt;t++){const s=t/vt*e,r=Math.min(Math.floor(s),e-1),o=s-r,[a,c,u,d]=[n(r-1),n(r),n(r+1),n(r+2)],z=h=>.5*(2*c[h]+(u[h]-a[h])*o+(2*a[h]-5*c[h]+4*u[h]-d[h])*o*o+(3*c[h]-a[h]-3*u[h]+d[h])*o*o*o);Ie.push([Math.max(0,z(0)),z(1)]),t&&Xe.push(Xe[t-1]+Math.hypot(Ie[t][0]-Ie[t-1][0],Ie[t][1]-Ie[t-1][1]))}}const Xt=Xe[vt],ft=(()=>{let n=0,e=0;return Ie.forEach(([t,s],r)=>{s>Ie[n][1]&&(n=r),t>Ie[e][0]&&(e=r)}),{rim:Xe[n]/Xt,wide:Xe[e]/Xt}})();function bn(n){const e=pe(n)*Xt;let t=0,s=vt;for(;s-t>1;){const M=t+s>>1;Xe[M]<=e?t=M:s=M}const r=pe((e-Xe[t])/Math.max(Xe[s]-Xe[t],1e-9)),o=Ie[t],a=Ie[s],c=Ie[Math.max(0,t-3)],u=Ie[Math.min(vt,s+3)];let d=u[0]-c[0],z=u[1]-c[1];const h=Math.hypot(d,z);return d/=h,z/=h,[o[0]+(a[0]-o[0])*r,o[1]+(a[1]-o[1])*r,z,-d]}function gn(n,e){let t=1e9,s=!1;for(let a=0;a<vt;a++){const[c,u]=Ie[a],[d,z]=Ie[a+1],h=d-c,M=z-u,v=n-c,l=e-u,x=pe((v*h+l*M)/Math.max(h*h+M*M,1e-12));t=Math.min(t,Math.hypot(v-h*x,l-M*x)),u>e!=z>e&&n<c+(e-u)/(z-u)*h&&(s=!s)}const[,r]=Ie[0],[,o]=Ie[vt];return r>e!=o>e&&n<0&&(s=!s),s?-t:t}const ze={w:96,h:96,rho:.24,z0:-.16,z1:.16};function Jn(){const{w:n,h:e,rho:t,z0:s,z1:r}=ze,o=new Float32Array(n*e);for(let a=0;a<e;a++)for(let c=0;c<n;c++)o[a*n+c]=gn(c/(n-1)*t,s+(r-s)*a/(e-1));return o}const _n=`
fn nestCell(i: vec2i) -> f32 { let c = clamp(i, vec2i(0), vec2i(${ze.w-1}, ${ze.h-1})); return nestTable[c.y * ${ze.w} + c.x]; }
/// 到巢壁的有符号距离（米），里面为负
fn nestDistance(p: vec3f) -> f32 {
  let q0 = vec2f(length(p.xy) / ${ze.rho} * ${ze.w-1}.0, (p.z - (${ze.z0})) / ${(ze.z1-ze.z0).toFixed(4)} * ${ze.h-1}.0);
  let q = clamp(q0, vec2f(0.0), vec2f(${ze.w-1}.0, ${ze.h-1}.0));
  let i = vec2i(floor(q)); let f = q - floor(q);
  let a = mix(nestCell(i), nestCell(i + vec2i(1, 0)), f.x);
  let b = mix(nestCell(i + vec2i(0, 1)), nestCell(i + vec2i(1, 1)), f.x);
  return mix(a, b, f.y) + length(q0 - q) * ${(ze.rho/(ze.w-1)).toFixed(6)};
}`,J0=(n,e)=>.045*Math.sin(n*5.1+1.3)*Math.cos(e*4.3)+.035*Math.sin(n*11+e*7)+.02*Math.sin(n*23-e*19),rn=(n,e)=>-.07+.2*ue(.2,1,e)+.3*ue(.22,.85,Math.abs(n))*ue(-.3,.3,e)-.1*ue(-.05,-.42,e)+J0(n,e)*ue(.12,.45,Math.hypot(n,e));function es(n){const e=new ht(n.seed),t=[],s=[],r=[],o=I(le([0,0,.01],n.eye)),a=Re(le([0,0,.01],n.eye)),c=(l,x)=>{if(n.nest&&gn(Math.hypot(l[0],l[1]),l[2])<x||n.nest&&Math.hypot(l[0],l[1])<.12&&l[2]>0)return!1;const g=le(l,n.eye),m=Ee(g,o);return m>0&&m<a&&Re(le(g,A(o,m)))<.05+(n.nest?.115:.05)*m/a||m<.2&&Re(g)<.2?!1:n.clear(l)},u=(l,x,g,m,q,V)=>{!c(l,.006)||!c(Se(l,x,m*.75),q?.004:.001)||(t.push({p:l,axis:x,nor:g,size:m,flower:q}),s.push({open:V,curl:e.u(),rnd:ut(e.u(),e.u(),e.u(),e.u())}))};for(let l=0;l<n.shoots;l++){const x=re(-.5,1.5,Math.pow(e.u(),1.25)),g=e.range(-1,1)*re(.62,1.75,ue(-.5,1.6,x)),m=rn(g,x)+e.range(-.16,.05)+(e.u()<.07?e.range(.03,.15):0),q=e.range(.24,.42),V=[e.g()*.33+g*.12,e.g()*.3-.08,1];let R=I(V),D=le([g,x,m],A(R,q*.93));const p=9,f=e.range(.0011,.0022),L=Math.round(e.range(8,13));let k=0;const y=e.u()*me;for(let E=0;E<p;E++){R=I(O(R,O(A(e.dir(),.12),[0,0,-.015*E])));const B=Se(D,R,q/p);for(c(D,.003)&&c(B,.003)&&r.push(...D,f*(1-E/p*.75),...B,f*(1-(E+1)/p*.75));k<(E+1)/p*L;){const C=k/L,X=re(.18,1,C),J=Se(D,le(B,D),e.u()),i=y+k*Math.PI+e.range(-.6,.6),P=I([Math.cos(i),Math.sin(i),0]),F=I(O(O(A(P,1),A(R,e.range(.1,.7))),[0,0,e.range(-.55,.15)])),S=I(O([0,.25,.85],A(e.dir(),.62))),W=I(le(S,A(F,Ee(S,F)))),w=rn(J[0],J[1])-J[2];u(J,F,W,e.range(.036,.07)*re(1.12,.72,X),!1,pe(1-w/.26,.05,1)),k++}D=B}if(u(D,R,I(ge(R,I([e.g(),e.g(),.1]))),e.range(.035,.055),!1,1),e.u()<n.flowers&&m>rn(g,x)-.1){const E=3+Math.floor(e.u()*5);for(let B=0;B<E;B++){const C=I(O(R,A(e.dir(),1.1))),X=Se(D,C,e.range(.012,.032));r.push(...D,7e-4,...X,6e-4);const J=I(ge(C,e.dir()));u(X,C,J,e.range(.011,.02),!0,1)}}}for(const l of n.perches){const x=e.u()*me;for(let g=0;g<14;g++){const m=q=>{const V=q/14-.72;return[l[0]+Math.cos(x)*V*.34,l[1]+Math.sin(x)*V*.34,l[2]-.0022-V*V*.4]};r.push(...m(g),.0024*(1.25-g/14),...m(g+1),.0024*(1.25-(g+1)/14))}}for(let l=0;n.nest&&l<11;l++){const x=l/11*me+e.range(-.2,.2);let g=[Math.cos(x)*.3,Math.sin(x)*.3,-.42],m=I([-Math.cos(x)*.5,-Math.sin(x)*.5,.9]);for(let q=0;q<14;q++){const V=I([g[0],g[1],.001]),R=gn(Math.hypot(g[0],g[1]),g[2]);m=I(O(m,O(A(e.dir(),.13),A(V,R<.03?.7:-.06))));const D=Se(g,m,.042),p=.0042*(1-q/18);if(c(g,.003)&&c(D,.003)&&r.push(...g,p,...D,p*.95),q>5&&e.u()<.8){const f=kt(I(ge(m,[0,0,1])),m,e.u()*me),L=I(O(f,A(m,.4))),k=I(O([0,.2,.9],A(e.dir(),.5)));u(g,L,I(le(k,A(L,Ee(k,L)))),e.range(.035,.06),!1,.8)}g=D}}const d=t.map((l,x)=>x).sort((l,x)=>+t[l].flower-+t[x].flower||Re(le(t[l].p,n.eye))-Re(le(t[x].p,n.eye))),z=new ArrayBuffer(t.length*32),h=new Float32Array(z),M=new Uint32Array(z);d.forEach((l,x)=>{const g=t[l],m=s[l];h.set([...g.p,g.size],x*8),M[x*8+4]=nt(g.axis),M[x*8+5]=nt(g.nor),M[x*8+6]=m.rnd,M[x*8+7]=ut(m.open,m.curl,g.flower?1:0,0)});const v=t.filter(l=>l.flower).length;return{leaves:z,leafCount:t.length-v,flowerCount:v,stems:new Float32Array(r),stemCount:r.length/8,boxes:d.map(l=>t[l])}}const Vt=`// 花叶丛：叶、花、小枝。叶子是真的网格（中脉对折、叶尖下垂），不用透明贴图。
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
`,on=`// 鸟巢各页共用的环境：太阳、天光、雾、两张太阳图。页面自己的参数放在 E.page 里。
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
`,Dn=`@group(0) @binding(2) var leafFront: texture_depth_2d;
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
`,an=`// 枝条。变形在计算着色器里一次做完，画面与阴影都只读变形后的点。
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
`,cn=[[[.115,.062,.034],3],[[.165,.1,.052],3],[[.072,.043,.027],2],[[.21,.135,.078],1.5],[[.15,.066,.032],2],[[.27,.185,.105],.9]],ts=[[[.41,.275,.125],2],[[.29,.185,.082],2],[[.53,.385,.185],1],[[.165,.095,.042],1.5]],Hn=[[[.052,.031,.02],3],[[.09,.052,.03],3],[[.135,.082,.047],2],[[.27,.175,.083],.7]],e0={twig:{n:1420,len:[.13,.36],step:.0068,s:[.08,ft.rim+.03],depth:[0,.011],weave:.004,tilt:.26,kink:.035,wander:.022,r:[4e-4,95e-5],taper:.45,stray:[.2,.01,.075],tones:cn,gloss:.5},loose:{n:270,len:[.14,.42],step:.0072,s:[.14,ft.rim+.05],depth:[-.015,-.003],weave:.006,tilt:.34,kink:.04,wander:.035,r:[45e-5,.001],taper:.45,stray:[.34,.03,.12],tones:cn,gloss:.6},straw:{n:1210,len:[.14,.33],step:.0062,s:[.16,ft.rim+.05],depth:[-.002,.007],weave:.0026,tilt:.24,kink:0,wander:.02,r:[22e-5,44e-5],taper:.6,stray:[.14,.01,.05],tones:ts,gloss:.9},lining:{n:3170,len:[.1,.28],step:.0058,s:[ft.rim-.01,.93],depth:[-.0015,.004],weave:.0013,tilt:.14,kink:0,wander:.018,r:[16e-5,32e-5],taper:.3,stray:[0,0,0],tones:Hn,gloss:.7},pad:{n:1580,len:[.05,.11],step:.0055,s:[.86,1],depth:[-.002,.0018],weave:.001,tilt:1.2,kink:0,wander:.05,r:[16e-5,32e-5],taper:.3,stray:[0,0,0],tones:Hn,gloss:.7},across:{n:24,len:[.12,.24],step:.008,s:[ft.rim,ft.rim],depth:[0,0],weave:0,tilt:0,kink:0,wander:0,r:[7e-4,.0014],taper:.4,stray:[0,0,0],tones:cn,gloss:.5}};Object.values(e0).reduce((n,e)=>n+e.n,0);const ns=(n,e,t)=>{const s=pe(e/ze.rho*(ze.w-1),0,ze.w-1.001),r=pe((t-ze.z0)/(ze.z1-ze.z0)*(ze.h-1),0,ze.h-1.001),o=Math.floor(s),a=Math.floor(r),c=a*ze.w+o;return re(re(n[c],n[c+1],s-o),re(n[c+ze.w],n[c+ze.w+1],s-o),r-a)},ss=(n,e)=>.0042*Math.sin(n*2+.7)*Math.sin(e*5)+.0034*Math.sin(n*3-1.1+e*6)+.0018*Math.sin(n*7+e*19)+.0011*Math.sin(n*13-e*31),ln=(n,e,t)=>{const[s,r,o,a]=bn(e),c=ss(n,e)-t,u=s+o*c;return[u*Math.cos(n),u*Math.sin(n)*.97,r+a*c+.0035*Math.sin(n*3+1)*pe(r/.05)]};function t0(n=24){const e=new ht(n),t=Jn(),s=[],r=[],o=[],a=[];let c=0;const u=(v,l,x)=>{const g=l.r[0]*.7;let m=[0,0,0];const q=s.length/4,V=l.tones.reduce((y,E)=>y+E[1],0);let R=e.u()*V,D=l.tones[0][0];for(const[y,E]of l.tones){if(R<E){D=y;break}R-=E}const p=e.range(.75,1.28),f=e.range(...l.r)*(x===0&&e.u()<.08?1.7:1);let L=0;v.forEach((y,E)=>{m=O(A(m,.8),A(e.dir(),g));const B=O(y,m),C=E/(v.length-1),X=f*(1-l.taper*C)*(E===v.length-1?.6:1);E&&(L+=Math.hypot(...le(B,s.slice(-4,-1)))),s.push(B[0],B[1],B[2],X);const J=Math.hypot(B[0],B[1]),i=ns(t,J,B[2]),P=J<.095&&B[2]<.045?pe((.045-B[2])/.07):0,F=pe((-.02-B[2])/.06)*.35,S=re(.2,1,pe(1+i/.0075))*(1-.62*P)*(1-F);r.push((c|(E===v.length-1?2147483648:0))>>>0,ut(S,e.u(),l.gloss,x/8))});const k=D.map(y=>Math.sqrt(pe(y*p)));o.push(q,v.length,ut(k[0],k[1],k[2],e.u()),x),a.push(L),c++};Object.entries(e0).forEach(([v,l],x)=>{for(let g=0;g<l.n;g++){if(v==="across"){const F=e.u()*me,S=F+e.sign()*e.range(.6,1.7),W=[Math.cos(F)*e.range(.085,.125),Math.sin(F)*e.range(.085,.125),.053+e.u()*.006],w=[Math.cos(S)*e.range(.085,.125),Math.sin(S)*e.range(.085,.125),.053+e.u()*.006],te=[];for(let N=0;N<=16;N++){const G=re(-.2,1.2,N/16);te.push(O(O(W,A(le(w,W),G)),[0,0,.006*Math.sin(Math.PI*pe(G))]))}u(te,l,x);continue}const m=e.range(...l.len),q=Math.max(6,Math.round(m/l.step));let V=e.u()*me,R=e.range(...l.s),D=e.g()*l.tilt;const p=e.sign(),f=e.range(...l.depth),L=e.range(.035,.1),k=e.u()*me;let y=0;const E=[],B=v==="pad"?e.u()*me:0;let C=[Math.cos(V)*.045*Math.sqrt(e.u()),Math.sin(V)*.045*Math.sqrt(e.u()),0],X=B;for(let F=0;F<q;F++){const S=f+l.weave*Math.sin(F*l.step*me/L+k);if(v==="pad"){X+=e.g()*.09,C=O(C,[Math.cos(X)*l.step,Math.sin(X)*l.step,0]);const w=Math.min(Math.hypot(C[0],C[1]),.075),te=Math.atan2(C[1],C[0]);let N=1;for(;N>ft.rim+.05&&bn(N)[0]<w;)N-=.012;E.push(ln(te,N,S));continue}E.push(ln(V,R,S)),e.u()<l.kink&&(D+=e.g()*.3),y=y*.9+e.g()*l.wander,D=pe(D*.985+y,-1.1,1.1);const W=Math.max(bn(R)[0],.028);V+=p*Math.cos(D)*l.step/W,R+=Math.sin(D)*l.step/Xt,(R<l.s[0]||R>l.s[1])&&(D=-D*.6,R=pe(R,l.s[0],l.s[1]))}const[J,i,P]=l.stray;for(const F of[0,1]){if(e.u()>=J)continue;const S=E.length,W=F?E[S-1]:E[0],w=F?E[S-3]:E[2],te=I([W[0],W[1],W[2]>.03?.09:.01]);let N=I(O(I(le(W,w)),A(te,e.range(-.05,.3)))),G=W;const H=Math.round((i+(P-i)*e.u()**1.6)/l.step);for(let Z=0;Z<H;Z++)N=I(O(N,[0,0,-.012])),G=Se(G,N,l.step),F?E.push(G):E.unshift(G)}u(E,l,x)}});const d=s.length/4,z=56,h=96,M=[];for(let v=0;v<=z;v++)for(let l=0;l<h;l++){const x=ln(l/h*me,v/z,.0095);if(s.push(...x,0),r.push(1073741824,ut(.25,0,0,1)),v<z){const g=v*h+l,m=v*h+(l+1)%h;M.push(g,m,g+h,g+h,m,m+h)}}return{points:new Float32Array(s),info:new Uint32Array(r),strands:new Uint32Array(o),lengths:new Float32Array(a),strandCount:c,strandPoints:d,coreIndex:new Uint32Array(M),coreCount:s.length/4-d}}const fn={warp:"fn warp(p: vec3f) -> vec3f { return p; }",room:"fn roomFor(p: vec3f) -> f32 { return 1.0; }",sway:"const FLUTTER = 1.0;",light:`fn extraLight(rest: vec3f, p: vec3f, n: vec3f, albedo: vec3f, through: vec3f, px: vec2f) -> vec3f { return vec3f(0.0); }
fn strandLight(p: vec3f, n: vec3f, albedo: vec3f, id: u32, tag: vec4f, px: vec2f) -> vec3f { return vec3f(0.0); }`,sky:"fn stageSky(d: vec3f) -> vec3f { return farWood(d); }",deform:"fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f { return p; }"};class Tt{constructor(e,t,s={}){this.g=e;const r={...fn,...s.rules},o=s.eye??[0,-.42,.36],a=s.at??[0,.03,-.01];this.frame=new Mn(e),this.post=new Sn(e,this.frame,!0),this.E=e.uniform(120),this.orbit=new Q0(t.canvas,o,a,!s.still),this.table=e.storage(Jn()),this.geo=s.nest===!1?null:t0(),this.bush=es({seed:5,shoots:1750,eye:o,clear:()=>!0,flowers:.3,nest:s.nest!==!1,perches:[],...s.bush}),this.leaves=e.storage(new Uint8Array(this.bush.leaves)),this.stems=e.storage(this.bush.stems),this.fine={c:s.nestCentre??[0,0,.01],r:s.nestReach??.29,half:Math.max(1,(s.nestReach??.29)*2)},this.leafFront=e.target(2048,2048,pt),this.leafLayers=e.target(2048,2048,Pe),this.nestDepth=e.target(2048,2048,pt);const c=e.target(4,4,pt),u=e.target(4,4,Pe),d=this.L0=e.layout("uudtdcs","render"),z=e.layout("ss","render"),h=e.layout("sss","render");this.extraLayout=s.extra?e.layout(s.extra,"render"):null;const M=this.extraLayout?[this.extraLayout]:[],v=e.pipeLayout(d,z,...M),l=e.pipeLayout(d,h,...M),x=`@group(0) @binding(6) var<storage, read> nestTable: array<f32>;
${_n}`;this.code=[dt,on,x,Dn,r.sway,r.warp,r.room,r.light,r.sky].join(`
`);const g=this.code+Vt,m=this.code+an,q=this.code+`
@fragment fn skyFS(v: Screen) -> @location(0) vec4f { return vec4f(stageSky(normalize(viewRay(v.uv))), 1.0); }`,R={samples:1,constants:{SUNVIEW:1}};if(this.P={leaf:e.render({code:g,vs:"leafVS",fs:"leafFS",layout:v}),flower:e.render({code:g,vs:"flowerVS",fs:"leafFS",layout:v}),stem:e.render({code:g,vs:"stemVS",fs:"stemFS",layout:v}),leafZ:e.render({code:g,vs:"leafVS",fs:null,layout:v,...R}),flowerZ:e.render({code:g,vs:"flowerVS",fs:null,layout:v,...R}),stemZ:e.render({code:g,vs:"stemVS",fs:null,layout:v,...R}),leafN:e.render({code:g,vs:"leafVS",fs:"leafTally",layout:v,depth:null,blend:Ye,...R}),flowerN:e.render({code:g,vs:"flowerVS",fs:"leafTally",layout:v,depth:null,blend:Ye,...R}),stemN:e.render({code:g,vs:"stemVS",fs:"stemTally",layout:v,depth:null,blend:Ye,...R}),sky:e.render({code:q,vs:"fullscreen",fs:"skyFS",layout:e.pipeLayout(d),depth:{write:!1,compare:"less-equal"}}),strand:e.render({code:m,vs:"strandVS",fs:"strandFS",layout:l}),strandZ:e.render({code:m,vs:"strandVS",fs:null,layout:l,...R}),core:e.render({code:m,vs:"coreVS",fs:"coreFS",layout:l}),coreZ:e.render({code:m,vs:"coreVS",fs:"coreZ",targets:[],layout:l,...R})},s.surfaces){const p={samples:1,targets:["rgba32float"]},f=e.pipeLayout(d,z),L=e.pipeLayout(d,h),k=[dt,on,x,Dn,r.sway,r.warp,r.room,fn.light,fn.sky].join(`
`);this.PS={leaf:e.render({code:k+Vt,vs:"leafVS",fs:"leafSurface",layout:f,...p}),flower:e.render({code:k+Vt,vs:"flowerVS",fs:"leafSurface",layout:f,...p}),stem:e.render({code:k+Vt,vs:"stemVS",fs:"stemSurface",layout:f,...p}),strand:e.render({code:k+an,vs:"strandVS",fs:"strandSurface",layout:L,...p}),core:e.render({code:k+an,vs:"coreVS",fs:"coreSurface",layout:L,...p})}}const D=(p,f,L)=>e.group(d,[this.frame.u,this.E,p.createView(),f.createView(),L.createView(),e.compare,this.table]);if(this.group0=D(this.leafFront,this.leafLayers,this.nestDepth),this.groupZ=D(c,u,c),this.groupN=D(this.leafFront,u,c),this.gBush=e.group(z,[this.leaves,this.stems]),this.geo){const p=this.geo;this.src=e.storage(p.points),this.tags=e.storage(p.info),this.strands=e.storage(p.strands),this.out=e.storage(p.points.byteLength+64),this.coreIndex=e.index(p.coreIndex.map(y=>y+p.strandPoints)),this.gStr=e.group(h,[this.out,this.tags,this.strands]);const f=e.layout("ssswuss","compute"),L=`${on.replace("@group(0) @binding(1)","@group(0) @binding(4)")}
@group(0) @binding(0) var<storage, read> src: array<vec4f>;
@group(0) @binding(1) var<storage, read> tags: array<vec2u>;
@group(0) @binding(2) var<storage, read> strandInfo: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> dst: array<vec4f>;
@group(0) @binding(5) var<storage, read> nestTable: array<f32>;
@group(0) @binding(6) var<storage, read> aux: array<vec4f>;
${_n}
${r.deform}
@compute @workgroup_size(256) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x + id.y * 65536u;
  if (i >= arrayLength(&src)) { return; }
  dst[i] = deform(i, src[i], tags[i]);
}`,k=e.compute(L,"main",e.pipeLayout(f));this.gDeform=e.group(f,[this.src,this.tags,this.strands,this.out,this.E,this.table,s.aux??e.storage(64)]),this.runDeform=y=>{const E=Math.ceil(p.points.length/4/256),B=y.beginComputePass();B.setPipeline(k),B.setBindGroup(0,this.gDeform),B.dispatchWorkgroups(Math.min(E,256),Math.ceil(E/256)),B.end()}}}g;frame;post;E;orbit;geo;bush;table;out;src;tags;strands;leaves;stems;L0;code;group0;extraGroup=null;extraLayout;light={sun:I([.19,.89,.41]),sunCol:[14.5,10.2,6.8],through:1.5,ambUp:[.44,.4,.6],ambLow:[.08,.07,.09],ambSun:[.85,.56,.46],haze:[.98,.68,.76],fog:.95,dapple:.72,wind:1,day:1,stars:0,flower:1,nestAmb:1.35,nestGloss:1.5};tint={leafA:[.05,.15,.1],leafB:[.42,.46,.2],bloomA:[.85,.5,.78],bloomB:[.98,.86,.8]};fstop=2.8;focusOn=[0,0,.01];warming=!1;nestMoved=!0;lightMoved=!0;P;PS=null;leafFront;leafLayers;nestDepth;gStr;gBush;gDeform;groupZ;groupN;coreIndex;wide={c:[0,.35,-.05],r:1.7,half:2.2};fine;drawExtra=null;before=null;after=null;runDeform=()=>{};resize(e,t){return this.post.resize(e,t)}page(e,t,s=0,r=0,o=0){this.E.v(14+e,t,s,r,o)}render(e,t,s,r,o,a){const{post:c,E:u,light:d,tint:z}=this;this.orbit.step(o);const{eye:h,at:M}=this.orbit,v=18/35,l=c.w>=c.h?v:v*c.h/c.w;this.frame.set(h,M,l,c.w,c.h,.03,60,s,a);const x=I(ge(d.sun,Math.abs(d.sun[2])>.98?[0,1,0]:[0,0,1])),g=ge(x,d.sun);if(u.v(0,...d.sun,r).v(1,...d.sunCol,d.through).v(2,...d.ambUp,d.dapple).v(3,...d.ambLow,d.wind).v(4,...d.ambSun,d.day),u.v(5,...this.wide.c,this.wide.r).v(6,...x,this.wide.half).v(7,...g,this.fine.half).v(8,...this.fine.c,this.fine.r),u.v(9,...d.haze,d.fog).v(10,...z.leafA,d.stars).v(11,...z.leafB,d.flower).v(12,...z.bloomA,d.nestAmb),u.v(13,...z.bloomB,d.nestGloss),u.push(),this.geo&&this.nestMoved&&this.runDeform(e),this.before?.(e),this.warming)return;const m=p=>this.extraGroup&&p.setBindGroup(2,this.extraGroup);if(this.lightMoved){const p=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:this.leafFront.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});p.setBindGroup(0,this.groupZ),m(p),this.drawBush(p,this.P.leafZ,this.P.flowerZ,this.P.stemZ),p.end();const f=e.beginRenderPass({colorAttachments:[{view:this.leafLayers.createView(),loadOp:"clear",storeOp:"store"}]});f.setBindGroup(0,this.groupN),m(f),this.drawBush(f,this.P.leafN,this.P.flowerN,this.P.stemN),f.end()}if(this.nestMoved||this.lightMoved){const p=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:this.nestDepth.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});this.geo&&(p.setBindGroup(0,this.groupZ),m(p),this.drawNest(p,this.P.strandZ,this.P.coreZ)),p.end()}this.nestMoved=this.lightMoved=!1;const q=c.begin(e);q.setBindGroup(0,this.group0),m(q),this.geo&&this.drawNest(q,this.P.strand,this.P.core),this.drawBush(q,this.P.leaf,this.P.flower,this.P.stem),this.drawExtra?.(q),q.setBindGroup(0,this.group0),q.setPipeline(this.P.sky),q.draw(3),q.end(),this.after?.(e);const V=Math.max(Re(le(this.focusOn,h)),.1),D=.035/this.fstop*.035/(V-.035)/.036*Math.min(c.w,c.h)*.5;c.focus(V,D,Math.min(D*2.4,46)),c.run(e,a,t)}drawBush(e,t,s,r){const o=this.bush;e.setBindGroup(1,this.gBush),e.setPipeline(t),e.draw(72,o.leafCount),e.setPipeline(s),e.draw(360,o.flowerCount,0,o.leafCount),e.setPipeline(r),e.draw(30,o.stemCount)}surfaces(e,t,s){const r=this.PS,o=e.beginRenderPass({colorAttachments:[{view:t,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:s,depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:1}});o.setBindGroup(0,this.group0),this.geo&&this.drawNest(o,r.strand,r.core),this.drawBush(o,r.leaf,r.flower,r.stem),o.end()}drawNest(e,t,s){const r=this.geo;e.setBindGroup(1,this.gStr),e.setPipeline(t),e.draw(6,r.strandPoints),e.setPipeline(s),e.setIndexBuffer(this.coreIndex,"uint32"),e.drawIndexed(r.coreIndex.length)}}const Ut=()=>({...Kt(),exposure:1,contrast:1.12,bloom:.2,threshold:1,vignette:.32,white:[1.03,.98,.95],cool:[.96,.96,1.1],warm:[1.04,.99,.95],grain:.014,crush:.07,saturation:1.14}),$t=48,$e=[0,0,.044],rs=.047,un=7,n0=`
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
}`,os={deform:`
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
fn strandLight(p: vec3f, n: vec3f, albedo: vec3f, id: u32, tag: vec4f, px: vec2f) -> vec3f { return orbOn(p, n, albedo * 1.7, albedo * 0.35, 0.8, px); }`,sky:n0},pn=`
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
}`,Ze={moon:[.68,.8,1],sun:[1,.76,.46],ray:[14.5,10.2,6.8],night:[.044,.06,.098],dawn:[.62,.38,.5]},s0=(n,e)=>{const t=n*Math.PI/180,s=e*Math.PI/180;return[Math.sin(t)*Math.cos(s),Math.cos(t)*Math.cos(s),Math.sin(s)]},wn=s0(-7,5.2),$n=s0(160,68),as=(n,e,t)=>{const s=Math.acos(pe(Ee(n,e),-1,1)),r=Math.sin(s);return r<1e-4?n:I(O(A(n,Math.sin((1-t)*s)/r),A(e,Math.sin(t*s)/r)))};function is(n){const e=Ge(n,$t),t=Se($e,wn,un),s=(z,h,M,v)=>qe(qe(z,h,v),qe(h,M,v),v);let r;e<4?r=t:e<15?r=s(t,[.3,1.9,.62],$e,1-(1-ue(4,15,e))**1.7):e<30?r=O($e,[0,0,.0025*Math.sin((e-15)*1.25)*ue(15,16,e)*ue(30,29,e)]):e<35?r=s($e,[0,0,1.5],Se($e,$n,un),ue(30,35,e)**1.35):e<44?r=Se($e,as($n,wn,ue(35,44,e)),un):r=t;const o=Re(le(r,$e)),a=ue(.6,3.2,o),c=ue(16,20,e)*(1-ue(26,30,e)),u=ue(20,26,e)*(1-ue(44,47.6,e)),d=ue(25.5,33,e)*(1-ue(41,47.2,e));return{t:e,at:r,d:o,away:a,close:c,sun:u,day:d,radius:rs+o*.043}}function cs(n,e){const t=new Tt(n,e,{rules:os,eye:[0,-.57,.235],at:[0,.05,.08],bush:{flowers:.36,eye:[0,-.57,.235]}}),s=n.render({code:t.code+pn,vs:"orbVS",fs:"orbFS",layout:n.pipeLayout(t.L0)}),r=n.layout("m","render"),o=n.device.createRenderPipeline({layout:n.pipeLayout(t.L0,r),vertex:{module:n.module(t.code+pn),entryPoint:"fullscreen"},fragment:{module:n.module(t.code+pn),entryPoint:"haloFS",targets:[{format:Pe,blend:Ye}]}});let a;t.drawExtra=v=>{v.setPipeline(s),v.draw(1568*6)},t.after=v=>{const l=v.beginRenderPass({colorAttachments:[{view:t.post.hdr.createView(),loadOp:"load",storeOp:"store"}]});l.setPipeline(o),l.setBindGroup(0,t.group0),l.setBindGroup(1,a),l.draw(3),l.end()};const c=Ut(),u={...t.light},d={...t.tint},z={time:0,play:!0,speed:1,mist:1,night:1,exposure:1};e.slider(z,"time","时刻",0,$t,.01,()=>z.play=!1),e.slider(z,"speed","快慢",0,3,.05),e.toggle(z,"play","播放"),e.slider(z,"mist","夜雾",0,3,.01),e.slider(z,"night","夜色亮度",.3,3,.01),e.slider(z,"exposure","曝光",.3,2,.01);let h=[0,0,0],M=-1;return{loop:$t,state:z,resize(v,l){t.resize(v,l)&&(a=n.group(r,[t.post.depthMS.createView()]))},draw(v,l,x,g){const m=is(z.time),q=t.light,V=A(qe(A(Ze.moon,.085),A(Ze.sun,.42),m.sun),(1-m.away)*(1+1.7*m.close)),R=qe(A(Ze.moon,2.6),A(Ze.sun,10+46*m.away),m.sun);t.page(0,...m.at,m.radius),t.page(1,...V,m.close),t.page(2,...R,m.sun),t.page(3,...A(V,.0125*z.mist*(1-.75*m.day)*(1-.62*m.close)),0),t.page(15,m.close*.3);const D=m.d<.35?wn:I(le(m.at,$e));q.sun=D,q.sunCol=A(qe(A(Ze.moon,.62),Ze.ray,m.sun),m.away);const p=m.day<.5?qe(Ze.night,Ze.dawn,m.day*2):qe(Ze.dawn,[1,1,1],m.day*2-1),f=y=>[y[0]*p[0],y[1]*p[1],y[2]*p[2]],L=re(2.1*z.night,1,m.day);q.ambUp=A(f(u.ambUp),L),q.ambLow=A(f(u.ambLow),L),q.ambSun=A(f(u.ambSun),L);const k=1-Math.abs(m.day*2-1);q.haze=qe([.42,.56,.92],u.haze,m.day),q.haze=O(q.haze,A([.22,-.04,0],k)),q.day=m.day,q.nestAmb=re(6.5,u.nestAmb,m.day),q.stars=1-ue(0,.4,m.day),q.dapple=u.dapple*m.day,t.tint={...d},Re(le(D,h))>1e-4&&(t.lightMoved=!0,h=D),m.close!==M&&(t.nestMoved=!0,M=m.close),t.focusOn=m.d>.5?qe($e,m.at,.1):$e,t.post.look={...c,exposure:c.exposure*z.exposure*re(1.7,1,m.day),white:qe([.98,.99,1.06],c.white,m.day),bloom:re(.3,.2,m.day),crush:re(.03,.07,m.day)},t.render(v,l,z.time,m.t/$t,x,g)}}}function ls(n,e,t){const s=[],r=[],o=[],a=(p,f,L)=>{s.push(...p,L,f[0]-p[0],f[1]-p[1],f[2]-p[2],0,0,0,0,0);for(let k=0;k<3;k++)r.push(Math.min(p[k],f[k])-L),o.push(Math.max(p[k],f[k])+L)},c=(p,f,L,k=1)=>{s.push(...p,0,f[0]-p[0],f[1]-p[1],f[2]-p[2],k,L[0]-p[0],L[1]-p[1],L[2]-p[2],0);for(let y=0;y<3;y++)r.push(Math.min(p[y],f[y],L[y])),o.push(Math.max(p[y],f[y],L[y]))},u=n.points;for(let p=0;p<n.strandCount;p++){const f=n.strands[p*4],L=n.strands[p*4+1];for(let k=0;k<L-1;k+=3){const y=(f+k)*4,E=(f+Math.min(k+3,L-1))*4;a([u[y],u[y+1],u[y+2]],[u[E],u[E+1],u[E+2]],Math.max(u[y+3],u[E+3]))}}const d=p=>{const f=(p+n.strandPoints)*4;return[u[f],u[f+1],u[f+2]]};for(let p=0;p<n.coreIndex.length;p+=3)c(d(n.coreIndex[p]),d(n.coreIndex[p+1]),d(n.coreIndex[p+2]),2);for(let p=0;p<t.length;p+=8)a([t[p],t[p+1],t[p+2]],[t[p+4],t[p+5],t[p+6]],t[p+3]);for(const p of e){if(p.flower){const J=I(p.nor),i=I(ge(p.axis,J)),P=O(p.p,A(p.axis,p.size*.2)),F=[0,1,2,3].map(S=>O(P,O(A(i,Math.cos(S*1.5708)*p.size*.9),A(J,Math.sin(S*1.5708)*p.size*.9))));c(F[0],F[1],F[2]),c(F[0],F[2],F[3]);continue}const f=I(ge(p.axis,p.nor)),L=ge(f,p.axis),k=(J,i,P)=>O(p.p,A(O(O(A(p.axis,J),A(f,i)),A(L,P)),p.size)),y=k(0,0,0),E=k(.55,0,-.03),B=k(.95,0,-.16),C=k(.45,-.28,.06),X=k(.45,.28,.06);c(y,C,E),c(y,E,X),c(C,B,E),c(E,B,X)}const z=r.length/3,h=new Float32Array(r),M=new Float32Array(o),v=new Uint32Array(z).map((p,f)=>f),l=[],x=12,g=(p,f)=>{const L=f[0]-p[0],k=f[1]-p[1],y=f[2]-p[2];return L*k+k*y+y*L},m=new Uint32Array(x),q=new Float64Array(x*3),V=new Float64Array(x*3),R=(p,f)=>{const L=l.length/8,k=[1e9,1e9,1e9],y=[-1e9,-1e9,-1e9],E=[1e9,1e9,1e9],B=[-1e9,-1e9,-1e9];for(let J=p;J<f;J++){const i=v[J]*3;for(let P=0;P<3;P++){k[P]=Math.min(k[P],h[i+P]),y[P]=Math.max(y[P],M[i+P]);const F=h[i+P]+M[i+P];E[P]=Math.min(E[P],F),B[P]=Math.max(B[P],F)}}l.push(...k,0,...y,-1);const C=f-p;let X=-1;if(C>2){let J=C*g(k,y),i=-1,P=0;for(let F=0;F<3;F++){const S=B[F]-E[F];if(S<1e-7)continue;m.fill(0),q.fill(1e9),V.fill(-1e9);for(let G=p;G<f;G++){const H=v[G]*3,Z=Math.min(x-1,Math.floor((h[H+F]+M[H+F]-E[F])/S*x));m[Z]++;for(let ne=0;ne<3;ne++)h[H+ne]<q[Z*3+ne]&&(q[Z*3+ne]=h[H+ne]),M[H+ne]>V[Z*3+ne]&&(V[Z*3+ne]=M[H+ne])}const W=new Float64Array(x);let w=[1e9,1e9,1e9],te=[-1e9,-1e9,-1e9],N=0;for(let G=x-1;G>0;G--){N+=m[G];for(let H=0;H<3;H++)w[H]=Math.min(w[H],q[G*3+H]),te[H]=Math.max(te[H],V[G*3+H]);W[G]=N?N*g(w,te):1e18}w=[1e9,1e9,1e9],te=[-1e9,-1e9,-1e9],N=0;for(let G=0;G<x-1;G++){N+=m[G];for(let Z=0;Z<3;Z++)w[Z]=Math.min(w[Z],q[G*3+Z]),te[Z]=Math.max(te[Z],V[G*3+Z]);if(!N||N===C)continue;const H=N*g(w,te)+W[G+1];(H<J||i<0)&&(J=H,i=F,P=E[F]+S*(G+1)/x)}}if(i>=0){let F=p,S=f-1;for(;F<=S;){const W=v[F]*3;if(h[W+i]+M[W+i]<P)F++;else{const w=v[F];v[F]=v[S],v[S--]=w}}X=F}(X<=p||X>=f)&&(X=p+f>>1)}X<0?l[L*8+7]=p*4+C:(R(p,X),R(X,f)),l[L*8+3]=l.length/8};R(0,z);const D=new Float32Array(z*12);for(let p=0;p<z;p++)for(let f=0;f<12;f++)D[p*12+f]=s[v[p]*12+f];return{nodes:new Float32Array(l),prims:D,nodeCount:l.length/8,primCount:z}}const He=24,jn=4096,Nt=16,qt=n=>{const[e,...t]=K0.split(/^\/\/#/m);return e+t.find(s=>s.startsWith(n+`
`)).slice(n.length)},fs={sway:"const FLUTTER = 0.0;",light:`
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
}`,sky:n0};function us(n,e){const t=new Tt(n,e,{rules:fs,eye:[.02,-.5,.27],at:[0,.03,.02],bush:{flowers:.32,eye:[.02,-.5,.27]},extra:"ntt",surfaces:!0}),s=ls(t.geo,t.bush.boxes,t.bush.stems),r=n.storage(s.nodes),o=n.storage(s.prims),a=n.storage(jn*32),c=n.storage(Nt**3*8*8),u=n.uniform(32),d=n.layout("usswu","compute"),z=n.layout("usw","compute"),h=n.layout("uussssswnnttoo","compute"),M=n.layout("unttoo","compute"),v=n.layout("usm","render"),l=n.compute(qt("fly"),"fly",n.pipeLayout(d)),x=n.compute(qt("grid"),"grid",n.pipeLayout(z)),g=n.compute(qt("trace"),"trace",n.pipeLayout(h)),m=n.compute(qt("smooth"),"smoothen",n.pipeLayout(M)),q=n.module(dt+qt("draw")),V=n.layout("u","render"),R=n.device.createRenderPipeline({layout:n.pipeLayout(V,v),vertex:{module:q,entryPoint:"dotVS"},fragment:{module:q,entryPoint:"dotFS",targets:[{format:Pe,blend:Ye}]}}),D=n.group(d,[u,t.out,t.strands,a,t.frame.u]),p=n.group(z,[u,a,c]),f=n.group(V,[t.frame.u]),L=[1,2,4].map(ne=>{const ce=n.uniform(4);return ce.v(0,ne).push(),ce});let k=0,y=0,E=[],B,C=[],X=[],J=[],i=[],P;const F=()=>{for(const $ of E)$.surf.destroy(),$.front.destroy(),$.back.destroy(),$.kept.destroy();C.forEach($=>$.destroy()),B?.destroy();const ne=()=>n.target(k,y,Pe,{storage:!0});E=[0,1].map(()=>({surf:n.target(k,y,"rgba32float"),front:ne(),back:ne(),kept:n.storage(k*y*16)})),B=n.target(k,y,"depth32float"),C=[ne(),ne(),ne(),ne()];const ce=$=>$.createView(),[Q,b,U,_]=C.map(ce);X=[0,1].map($=>{const T=E[$],oe=E[1-$];return n.group(h,[u,t.frame.u,r,o,a,c,oe.kept,T.kept,ce(T.surf),ce(oe.surf),ce(oe.front),ce(oe.back),ce(T.front),ce(T.back)])}),J=[0,1].map($=>{const T=ce(E[$].surf);return[n.group(M,[L[0],T,ce(E[$].front),ce(E[$].back),Q,b]),n.group(M,[L[1],T,Q,b,U,_]),n.group(M,[L[2],T,U,_,Q,b])]}),i=[0,1].map($=>n.group(t.extraLayout,[ce(E[$].surf),w?ce(E[$].front):Q,w?ce(E[$].back):b])),P=n.group(v,[u,a,t.post.depthMS.createView()])},S={time:0,play:!0,speed:1,count:1200,weave:.82,bright:1,shadow:!0,mist:1,exposure:1};e.slider(S,"time","时刻",0,He,.01,()=>S.play=!1),e.slider(S,"speed","快慢",0,3,.05),e.toggle(S,"play","播放"),e.slider(S,"count","萤火虫",50,jn,1),e.slider(S,"weave","编织的比例",0,1,.01),e.slider(S,"bright","亮度",.1,4,.01),e.toggle(S,"shadow","投影"),e.slider(S,"mist","光晕",0,3,.01),e.slider(S,"exposure","曝光",.3,2,.01);const W=t.light;Object.assign(W,{sun:I([-.35,.8,.5]),sunCol:[.03,.05,.085],ambUp:[.012,.02,.036],ambLow:[.003,.006,.008],ambSun:[.006,.01,.018],haze:[.16,.26,.36],day:0,stars:.7,wind:.3});const w=Fe.has("brute");let te=0,N=new Float32Array(16),G=[0,0,0],H=0;t.before=ne=>{const ce=Math.max(Re(le(t.focusOn,t.orbit.eye)),.1),Q=.035/t.fstop*.035/(ce-.035)/.036*Math.min(t.post.w,t.post.h)*.5;te||(N=new Float32Array(t.frame.viewProj),G=t.frame.eye),u.v(0,(S.time%He+He)%He/He,S.count,S.weave,.0048*S.bright),u.v(1,te,(S.shadow?1:0)+(w?2:0),k,y).set(8,N).v(6,...G).v(7,ce,Q,Math.min(Q*2.4,46),.22*S.mist),u.push(),N=new Float32Array(t.frame.viewProj),G=[...t.frame.eye],t.surfaces(ne,E[H].surf.createView(),B.createView());const b=ne.beginComputePass(),U=(T,oe,ae,ye=1,se=1)=>{b.setPipeline(T),b.setBindGroup(0,oe),b.dispatchWorkgroups(ae,ye,se)};U(l,D,Math.ceil(S.count/64)),U(x,p,Nt/4,Nt/4,Nt/4);const _=Math.ceil(k/8),$=Math.ceil(y/8);U(g,X[H],_,$);for(const T of w?[]:J[H])U(m,T,_,$);b.end(),te++},t.post.over=(ne,ce)=>{const Q=ne.beginRenderPass({colorAttachments:[{view:ce,loadOp:"load",storeOp:"store"}]});Q.setPipeline(R),Q.setBindGroup(0,f),Q.setBindGroup(1,P),Q.draw(6,Math.round(S.count)),Q.end()};const Z=Ut();return{loop:He,state:S,warm:ne=>{t.warming=ne},resize(ne,ce){if(!t.resize(ne,ce))return;const Q=Math.min(1,Math.sqrt(11e5/(ne*ce)));k=Math.max(8,Math.round(ne*Q)),y=Math.max(8,Math.round(ce*Q)),te=0,F()},draw(ne,ce,Q,b){S.count=Math.round(S.count),H=te&1,t.extraGroup=i[H],t.post.look={...Z,exposure:1.35*S.exposure,white:[.98,1,1.02],cool:[.9,.98,1.12],warm:[1.02,1,.94],bloom:.26,crush:.03,saturation:1.1},t.render(ne,ce,S.time,(S.time%He+He)%He/He,Q,b)}}}const An=3,zt=4,Yt=10,At=An+2*zt+Yt,r0=.15,ps=`
// aux：每枝两个 vec4：(枝长, 航线长, 圈数, 离巢次序) 与四个随机数
struct Ring { R: f32, H: f32, core: f32, wind: f32, flutter: f32, band: f32, flocks: f32, climb: f32 };
fn ring() -> Ring { let a = E.page[0]; let b = E.page[1]; return Ring(a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w); }
/// 匀加速—匀速—匀减速的位移（速度按 sin² 起落），x 与返回值都是 0..1
fn glide(x: f32) -> f32 {
  let r = ${r0};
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
  let begin = ${(An/2).toFixed(3)} + ${zt}.0 * a.w;
  let span = ${Yt}.0 + ${2*zt}.0 * (1.0 - a.w);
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
}`;function dn(n,e,t,s,r){const o=D=>D-Math.floor(D),a=Math.atan2(e[1],e[0]),c=(o((Math.atan2(t[1],t[0])-a)/me)+s)*me,u=pe(n.climb/(n.R*c+2*n.climb),.02,.45),d=Math.floor(r[0]*n.flocks),z=o(r[1]*9.17)<=.035,h=(r[2]*2-1)**3,M=(r[3]*2-1)**3,v=n.core*(z?.2+1.3*r[2]:.42+.58*o(d*.7548))+h*n.band,l=z?r[3]*me:o(d*.381966)*me+M*n.band/Math.max(n.core,.01),x=n.R*(1+.24*((z?r[1]:o(d*.5698))-.5)),g=Math.hypot(e[0],e[1]),m=Math.hypot(t[0],t[1]);let q=0,V=e;const R=40;for(let D=1;D<=R;D++){const p=D/R,f=a+c*p,L=ue(0,u,p)*ue(0,u,1-p),k=l+n.wind*f,y=re(re(g,m,p),x+v*Math.cos(k),L),E=re(re(e[2],t[2],p),n.H+v*Math.sin(k),L),B=[y*Math.cos(f),y*Math.sin(f),E];q+=Math.hypot(B[0]-V[0],B[1]-V[1],B[2]-V[2]),V=B}return q}function ds(n,e){const t=t0(),s={R:.24,H:.31,core:.085,wind:3,flutter:.014,band:.026,flocks:5,climb:.22},r=f=>[t.points[f*4],t.points[f*4+1],t.points[f*4+2]],o=t.strandCount,a=new ht(77),c=Array.from({length:o},(f,L)=>r(t.strands[L*4]+t.strands[L*4+1]-1)[2]+.03*a.u()),u=c.map((f,L)=>L).sort((f,L)=>c[L]-c[f]),d=new Float32Array(o);u.forEach((f,L)=>d[f]=L/(o-1));const z=new Float32Array(o*8);for(let f=0;f<o;f++)z.set([t.lengths[f],1,1,d[f],a.u(),a.u(),a.u(),a.u()],f*8);const h=n.storage(z),M={time:0,play:!0,speed:1,pace:.32,exposure:1,follow:!0},v=()=>{for(let f=0;f<o;f++){const L=t.strands[f*4],k=t.strands[f*4+1],y=r(L+k-1),E=r(L),B=[...z.subarray(f*8+4,f*8+8)],C=M.pace*(1-r0)*(Yt+2*zt*(1-d[f]))-t.lengths[f],X=dn(s,y,E,1,B),J=dn(s,y,E,2,B),i=Math.max(1,1+Math.round((C-X)/Math.max(J-X,.05)));z[f*8+1]=dn(s,y,E,i,B),z[f*8+2]=i}n.write(h,z)};v();const l=.007,x=new Map,g=(f,L,k)=>(Math.floor(f/l)+64)*16384+(Math.floor(L/l)+64)*128+Math.floor(k/l)+64;for(let f=0;f<t.strandPoints;f+=2){const L=g(t.points[f*4],t.points[f*4+1],t.points[f*4+2]),k=x.get(L);k?k.push(f):x.set(L,[f])}const m=new Uint32Array(t.coreCount);for(let f=0;f<t.coreCount;f++){const[L,k,y]=r(t.strandPoints+f);let E=0,B=1e9;for(let C=1;C<5&&B>1;C++)for(let X=-C;X<=C;X++)for(let J=-C;J<=C;J++)for(let i=-C;i<=C;i++)for(const P of x.get(g(L+X*l,k+J*l,y+i*l))??[]){const F=(t.points[P*4]-L)**2+(t.points[P*4+1]-k)**2+(t.points[P*4+2]-y)**2;F<B&&(B=F,E=P)}m[f]=E}const q=new Tt(n,e,{nestReach:.46,nestCentre:[0,0,.14],aux:h,rules:{deform:ps.replace(/ {4}let id = u32\(aux.*\n/,"").replace("","")+`
fn coreOwner(i: u32) -> vec2u { let p = tags[i].y; let id = tags[p].x & 0xfffffu; return vec2u(id, p - strandInfo[id].x); }`}});{const f=new Uint32Array(t.coreCount*2);for(let L=0;L<t.coreCount;L++)f[L*2]=1073741824,f[L*2+1]=m[L];n.write(q.tags,f,t.strandPoints*8)}const V=Ut(),R=()=>(v(),q.nestMoved=!0);e.slider(M,"time","时刻",0,At,.01,()=>M.play=!1),e.slider(M,"speed","快慢",0,3,.05),e.toggle(M,"play","播放"),e.slider(M,"pace","飞行速度",.12,.8,.01,R),e.slider(s,"R","环半径",.1,.42,.005,R),e.slider(s,"H","环高",.1,.55,.005,R),e.slider(s,"core","环芯粗细",.01,.18,.002,R),e.slider(s,"wind","缠绕",-4,4,1,R),e.slider(s,"flocks","群数",1,24,1,R),e.slider(s,"band","群的宽窄",0,.08,.001,R),e.slider(s,"flutter","抖动",0,.05,.001,R),e.toggle(M,"follow","镜头后退"),e.slider(M,"exposure","曝光",.3,2,.01);const D=f=>{let L=0;for(let k=0;k<64;k++){const y=k/63,E=An/2+zt*y;f>E&&f<E+Yt+2*zt*(1-y)&&L++}return L/64};let p=-1;return{loop:At,state:M,resize:(f,L)=>{q.resize(f,L)},draw(f,L,k,y){const E=Ge(M.time,At);q.page(0,s.R,s.H,s.core,s.wind),q.page(1,s.flutter,s.band,s.flocks,s.climb),q.page(2,E),E!==p&&(q.nestMoved=!0,p=E);let B=0;for(let X=-4;X<=4;X++)B+=D(Ge(E+X*.35,At))/9;const C=M.follow?ue(0,.9,B):0;q.page(15,C*.8),q.orbit.set(qe([0,-.42,.36],[0,-.75,.56],C),qe([0,.03,-.01],[0,.05,.17],C)),q.focusOn=qe([0,0,.01],[0,-s.R*.6,s.H],C),q.post.look={...V,exposure:V.exposure*M.exposure},q.render(f,L,M.time,E/At,k,y)}}}const Pn=()=>Array.from({length:25},(n,e)=>e%6===0?1:0),et=(n,e)=>{const t=new Array(25).fill(0);for(let s=0;s<5;s++)for(let r=0;r<5;r++)for(let o=0;o<5;o++)t[s*5+r]+=n[s*5+o]*e[o*5+r];return t},gt=(n,e,t)=>{const s=Pn(),r=Math.cos(t),o=Math.sin(t);return s[n*5+n]=s[e*5+e]=r,s[n*5+e]=-o,s[e*5+n]=o,s},kn=(n,e)=>{const t=Pn();return t[n*5+n]=t[24]=Math.cosh(e),t[n*5+4]=t[20+n]=Math.sinh(e),t},vs=n=>{const e=new Array(25);for(let t=0;t<5;t++)for(let s=0;s<5;s++)e[t*5+s]=n[s*5+t]*(t===4?-1:1)*(s===4?-1:1);return e},Gt=n=>kn(3,Math.log(n)),_t=[{id:"evert",name:"翻转",hint:"杯中的空气翻到无穷远，再翻回来"},{id:"clifford",name:"双转",hint:"一边翻一边沿 Hopf 圆滑动"},{id:"loxodrome",name:"螺旋",hint:"绕轴上两个不动点旋进旋出"},{id:"drift",name:"漂移",hint:"在双曲球里漂向地平线"},{id:"wring",name:"拧转",hint:"像拧毛巾，不保角，作对照"}];function hs(n,e){switch(n){case"evert":return gt(2,3,e);case"clifford":return et(gt(0,1,e),gt(2,3,e));case"loxodrome":{const t=1.25*Math.sin(e/2),s=.72;return et(Gt(s),et(et(gt(0,1,e),kn(2,t)),Gt(1/s)))}case"drift":{const t=1.9*Math.sin(e/2)**2,s=2,r=et(et(gt(0,1,e),kn(0,t)),gt(0,1,-e));return et(Gt(s),et(r,Gt(1/s)))}default:return Pn()}}const Pt=[0,0,.02],wt=.085;function Zn(n,e){const t=[];for(let s=0;s<5;s++)for(let r=0;r<5;r++)t.push(n[r*5+s]);return t.push(e,0,0),t}const Xn=`
fn m5(at: i32, i: i32) -> f32 { return E.page[at + i / 4][i % 4]; }
fn conform(p: vec3f, at: i32) -> vec4f {
  let c = vec3f(${Pt.join(", ")});
  let u = (p - c) / ${wt};
  let q = dot(u, u);
  var X = array<f32, 5>(u.x, u.y, u.z, (q - 1.0) * 0.5, (q + 1.0) * 0.5);
  var Y = array<f32, 5>(0.0, 0.0, 0.0, 0.0, 0.0);
  for (var k = 0; k < 5; k++) { for (var r = 0; r < 5; r++) { Y[r] += m5(at, k * 5 + r) * X[k]; } }
  let lam = 1.0 / max(Y[4] - Y[3], 1e-6);
  var o = vec3f(Y[0], Y[1], Y[2]) * lam * ${wt};
  let a = o.x * m5(at, 25);
  o = vec3f(o.x, cos(a) * o.y - sin(a) * o.z, sin(a) * o.y + cos(a) * o.z);
  return vec4f(o + c, lam);
}`;function ms(n,e,t){const s=n.map((M,v)=>(M-Pt[v])/wt),r=s[0]**2+s[1]**2+s[2]**2,o=[s[0],s[1],s[2],(r-1)/2,(r+1)/2],a=[0,1,2,3,4].map(M=>o.reduce((v,l,x)=>v+e[M*5+x]*l,0)),c=1/Math.max(a[4]-a[3],1e-6),u=a[0]*c*wt,d=a[1]*c*wt,z=a[2]*c*wt,h=u*t;return[u+Pt[0],Math.cos(h)*d-Math.sin(h)*z+Pt[1],Math.sin(h)*d+Math.cos(h)*z+Pt[2],c]}const Dt=28,Ht=3;function xs(n,e){const t=new Tt(n,e,{nestReach:.33,rules:{deform:`${Xn}
fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f {
  let q = conform(p.xyz, 0);
  // 放大得太厉害的地方（趋向无穷远）剪掉，先变细再消失
  let most = select(4.2, 8.0, (tag.y >> 24u) > 80u && (tag.y >> 24u) < 140u);
  return vec4f(q.xyz, select(p.w * q.w * smoothstep(most, most * 0.75, q.w), select(-E.page[14].x, -1.0, q.w > 2.6), p.w == 0.0));
}`,room:`${Xn}
fn roomFor(p: vec3f) -> f32 {
  let q = conform(p, 7);
  // 距离要换回眼前的尺度；枝条因放大过头而剪掉的地方，叶子留着
  return max(smoothstep(0.001, 0.012, nestDistance(q.xyz) / max(q.w, 1e-3)), smoothstep(0.42, 0.28, q.w));
}`}}),s=Ut(),r={time:0,play:!0,speed:1,phase:-1,sun:24,sunSide:12,light:1,ambient:1,fstop:2.8,exposure:1,fog:1};let o=Fe.get("turn")??"evert";_t.some(l=>l.id===o)||(o="evert"),e.choices([..._t],l=>{o=_t[l].id,r.time=0,r.phase>=0&&(r.phase=0)})(_t.findIndex(l=>l.id===o));const c={phase:0};e.slider(c,"phase","相位",0,360,1,()=>{r.play=!1,r.time=Ht/2+c.phase/360*(Dt-Ht)}),e.slider(r,"speed","快慢",0,3,.05),e.toggle(r,"play","播放"),e.slider(r,"sun","太阳高度",6,75,.5,()=>t.lightMoved=!0),e.slider(r,"sunSide","太阳方位",-90,90,.5,()=>t.lightMoved=!0),e.slider(r,"light","阳光",0,2,.01),e.slider(r,"ambient","天光",0,2,.01),e.slider(r,"fog","雾",0,3,.01),e.slider(r,"fstop","光圈",1,16,.1),e.slider(r,"exposure","曝光",.3,2,.01);const u=t.geo,d=[];for(let l=0;l<u.strandPoints;l+=97)d.push([u.points[l*4],u.points[l*4+1],u.points[l*4+2]]);const z=[0,-.42,.36],h=[0,.03,-.01];let M="";const v={...t.light};return{loop:Dt,state:r,resize:(l,x)=>{t.resize(l,x)},draw(l,x,g,m){const q=Math.min(1,Math.max(0,(r.time-Ht/2)/(Dt-Ht))),V=q-Math.sin(q*Math.PI*2)/(Math.PI*2)*.75,R=r.play?V*2*Math.PI:q*2*Math.PI;r.play&&(c.phase=R*180/Math.PI);const D=hs(o,R),p=o==="wring"?11*Math.sin(R)*.085/.085:0,f=Zn(D,p),L=Zn(vs(D),0);for(let S=0;S<7;S++)t.page(S,f[S*4],f[S*4+1],f[S*4+2],f[S*4+3]),t.page(7+S,L[S*4],L[S*4+1],L[S*4+2],L[S*4+3]);const k=o+R.toFixed(5);k!==M&&(t.nestMoved=!0,t.lightMoved=!0,M=k);let y=[0,0,0],E=0;const B=[];for(const S of d){const W=ms(S,D,p);W[3]>3||(B.push([W[0],W[1],W[2]]),y=O(y,[W[0],W[1],W[2]]),E++)}y=A(y,1/Math.max(E,1));const C=Math.sqrt(B.reduce((S,W)=>S+Re(le(W,y))**2,0)/Math.max(E,1)),X=Math.sin(R/2)**2,J=re(1,Math.min(1.5,Math.max(1,C/.105)),X),i=O(h,A(y,.55*X));t.page(14,Math.min(1,X*2.2)),t.page(15,X*.85),t.orbit.set(O(i,A(le(z,h),J)),i),t.focusOn=O([0,0,.01],A(y,X));const P=r.sun*Math.PI/180,F=r.sunSide*Math.PI/180;t.light.sun=I([Math.sin(F)*Math.cos(P),Math.cos(F)*Math.cos(P),Math.sin(P)]),t.light.sunCol=A(v.sunCol,r.light),t.light.ambUp=A(v.ambUp,r.ambient),t.light.ambLow=A(v.ambLow,r.ambient),t.light.ambSun=A(v.ambSun,r.ambient),t.light.fog=v.fog*r.fog,t.fstop=r.fstop,t.post.look={...s,exposure:s.exposure*r.exposure},t.render(l,x,r.time,r.time/Dt,g,m)}}}const tt=12,zn=[[.13,-.045,.045],[-.135,0,.03],[-.02,.13,.055]],ys={warp:`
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
}`},bs=`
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
}`;function gs(n){const e=Math.floor(n/tt)%3,t=n-Math.floor(n/tt)*tt,s=zn[e],r=e===1?-1:1,o=[[r*1.15,.45,.62],[r*.62,-.1,.42],O(s,[r*.16,-.05,.16]),s],a=i=>{const P=qe(o[0],o[1],i),F=qe(o[1],o[2],i),S=qe(o[2],o[3],i);return qe(qe(P,F,i),qe(F,S,i),i)},c=3,u=1-(1-Math.min(t/c,1))**1.75;let d=a(u);const z=I([-r*.62,-.78,0]),h=1-ue(c-.5,c+.05,t),M=I(le(a(Math.min(1,u+.01)),a(Math.max(0,u-.01)))),v=I(O(A([M[0],M[1],M[2]*.4],h),A(z,1-h+.001))),l=ue(c,c+.45,t),x=ue(-.35,.1,Math.sin(t*5.4+.6)),g=t*Math.PI*2*10,m=ue(c-.75,c-.45,t),q=re(.12+.75*Math.sin(g)*x,.85+.22*Math.sin(g),m)*(1-l),V=re(.08+1.05*Math.sin(g-.95)*x,1.15+.3*Math.sin(g-.8),m)*(1-l),R=.55*m*(1-l)-.1*l+.12,D=ue(3.6,4.4,t)*(1-ue(9.35,11.9,t)),p=.05+1.02*ue(3.6,7.3,t),f=ue(7.5,8.9,t),L=ue(8.75,9.4,t),k=O(s,[0,0,.062]);d=qe(d,O(k,[0,0,-.026]),f);const y=l*(1-f)*.35*Math.sin(Math.floor(t*1.7)*2.4)*ue(0,.18,Ge(t*1.7,1)),E=kt(v,[0,0,1],y),B=I(ge([0,0,1],E)),C=kt(E,B,-R),X=ge(C,B),J=-r*.5*Math.sin(Math.min(t/c,1)*Math.PI)*h;return{at:d,X:C,Z:kt(X,C,J),root:q,tip:V,fold:l,size:(1-.35*f)*(1-L)*1.25,B:k,pull:D,open:re(Math.PI*.56,Math.PI,f),shell:.088*(1-.96*L),reach:p,wall:re(1.15,.6,f)}}function ws(n,e){const t=new Tt(n,e,{nest:!1,rules:ys,bush:{perches:zn,shoots:2150,flowers:.34,clear:l=>zn.every(x=>Math.hypot(l[0]-x[0],l[1]-x[1],l[2]-x[2]-.035)>.062)}}),s=n.uniform(16),r=n.layout("u","render"),o=n.pipeLayout(t.L0,r),a=t.code+bs,c=n.render({code:a,vs:"bodyVS",fs:"birdFS",layout:o}),u=n.render({code:a,vs:"sheetVS",fs:"birdFS",layout:o}),d=n.group(r,[s]);let z=1;t.drawExtra=l=>{z<.01||(l.setBindGroup(1,d),l.setPipeline(c),l.draw(880*6),l.setPipeline(u),l.draw(576,5))};const h=Ut(),M={...t.light},v={time:0,play:!0,speed:1,pull:1,exposure:1,wind:1};return e.slider(v,"time","时刻",0,tt*3,.01,()=>v.play=!1),e.slider(v,"speed","快慢",0,3,.05),e.toggle(v,"play","播放"),e.slider(v,"pull","拉力",0,1,.01),e.slider(v,"wind","风",0,3,.05),e.slider(v,"exposure","曝光",.3,2,.01),{loop:tt*3,state:v,resize:(l,x)=>{t.resize(l,x)},draw(l,x,g,m){const q=gs(Ge(v.time,tt*3));t.page(0,...q.B,q.pull*v.pull),t.page(1,q.open,q.shell,q.wall/1,q.reach),z=q.size;const V=ge(q.Z,q.X);s.v(0,...q.X,q.root).v(1,...V,q.tip).v(2,...q.Z,q.fold).v(3,...q.at,q.size).push(),t.light.wind=v.wind,t.light.ambLow=A(M.ambLow,1+1.6*q.pull),t.light.ambUp=A(M.ambUp,1+.6*q.pull),t.focusOn=Se([0,0,.02],q.B,.6),t.post.look={...h,exposure:h.exposure*v.exposure},t.render(l,x,v.time,Ge(v.time,tt*3)/(tt*3),g,m)}}}const Yn={index:()=>lt("梦林","一只鸟在林间的光束里飞",Y0),beech:()=>lt("水青冈","一只鸟飞过水青冈林的四季",W0),nest:()=>lt("鸟巢","把巢由内向外翻过来",xs),flight:()=>lt("飞迹","枝条是冻住的飞行轨迹",ds),pocket:()=>lt("口袋","小鸟把森林折成一只巢",ws),moon:()=>lt("月眠","月亮落进巢里，醒来是太阳",cs),fireflies:()=>lt("流萤","每一只都是一盏真的灯",us)};(Yn[qn()]??Yn.index)();Ln()&&addEventListener("hashchange",()=>location.reload());
