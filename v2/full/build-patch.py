import re,sys
src='/home/claude/hero3d/pub/full.html'; out='/home/claude/ferc-3d/v2/full/evo-ns-0150.html'
s=open(src,encoding='utf-8').read()
def rep(old,new,count=1):
    global s
    n=s.count(old); assert n==count,(n,old[:80]); s=s.replace(old,new)

# --- head: font + title
rep('<title>FERC • EVO NS 0150 — интерактивная модель</title>',
 '<title>FERC • EVO NS 0150 — интерактивная 3D-модель</title><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap">')

# --- header: FERC word logo + back link, CTA
rep('<div class="brand"><svg viewBox="0 0 36 32"><path d="M0 30 10 2h26l-2.8 7H16.5L9 30zM15 30l5.6-16h11.2l-2.6 7h-4L22 30z"/></svg><strong>FERC</strong><small>3D-КАТАЛОГ</small></div>',
 '<div class="brand"><a class="logo" href="/" target="_top" aria-label="FERC — на главную">FERC</a><a class="back" href="/" target="_top">← На сайт</a></div>')
rep('<button id="full" aria-label="Во весь экран" title="Во весь экран"></button></div></header>',
 '<button id="full" aria-label="Во весь экран" title="Во весь экран"></button><a class="cta" id="cta" href="/contacts" target="_top"><span class="l">Получить расчёт</span><span class="s">Расчёт</span></a></div></header>')

# --- dark FERC theme (overrides appended to the stylesheet)
theme=r'''
/* ===== FERC: тёмная тема в стиле главной ferc.by ===== */
:root{font-family:Manrope,"Segoe UI",Arial,sans-serif;color:#f4f4f2;--yellow:#f2c21b;--line:rgba(255,255,255,.09);--paper:rgba(24,25,28,.84);--muted:#a9abb0;--shadow:0 12px 32px rgba(0,0,0,.38)}
body{background:#111214}
button{font-family:Manrope,"Segoe UI",Arial,sans-serif;font-weight:600}
button:hover{background:rgba(255,255,255,.07)}
button:focus-visible{outline-color:#f2c21b}
header{background:#151618;border-bottom:1px solid rgba(255,255,255,.08)}
.brand{gap:18px}
.brand .logo{font:800 26px/1 Manrope,Arial,sans-serif;letter-spacing:.02em;color:#f2c21b;text-decoration:none}
.brand .back{font-size:13px;font-weight:600;color:#a9abb0;text-decoration:none;padding:8px 12px;border:1px solid rgba(255,255,255,.14);border-radius:10px;transition:border-color .2s,color .2s}
.brand .back:hover{color:#f4f4f2;border-color:rgba(255,255,255,.35)}
.modes{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}
.modes button{color:#a9abb0}
.modes button[aria-pressed=true]{color:#151515;background:#f2c21b;box-shadow:0 6px 18px -6px rgba(242,194,27,.55)}
.actions{align-items:center}
.actions button{color:#d6d6d3}
.cta{display:inline-flex;align-items:center;height:40px;margin-left:8px;padding:0 16px;border-radius:11px;background:#f2c21b;color:#151515;font-weight:700;font-size:14px;text-decoration:none;white-space:nowrap;box-shadow:0 8px 24px -10px rgba(242,194,27,.6)}
.cta:hover{filter:brightness(1.06)}.cta .s{display:none}
#stage{z-index:0;background:radial-gradient(ellipse 62% 48% at 56% 30%,#2c2f33 0%,#1c1d20 46%,#111214 100%)}
#stage:before{content:"";position:absolute;z-index:-1;left:0;right:0;top:calc(13% - 40px);height:80px;pointer-events:none;background:linear-gradient(180deg,transparent calc(50% - .6px),#f2c21b calc(50% - .6px),#f2c21b calc(50% + .6px),transparent calc(50% + .6px)),linear-gradient(180deg,transparent 38%,rgba(242,194,27,.22) 50%,transparent 62%),radial-gradient(ellipse 50% 50% at 60% 50%,rgba(242,194,27,.10),transparent 70%);-webkit-mask-image:linear-gradient(90deg,transparent 0,transparent 34%,#000 54%,#000 84%,transparent 100%);mask-image:linear-gradient(90deg,transparent 0,transparent 34%,#000 54%,#000 84%,transparent 100%)}
#stage:after{content:"";position:absolute;z-index:-1;left:0;right:0;bottom:0;height:46%;pointer-events:none;background:radial-gradient(ellipse 48% 38% at 52% 18%,rgba(255,255,255,.045),transparent 70%),linear-gradient(180deg,transparent,rgba(0,0,0,.38))}
canvas{position:relative}
#eyebrow{color:#8d9299}#eyebrow:before{background:#f2c21b}
h1{font-weight:800;letter-spacing:-.01em;color:#f4f4f2}
#desc{color:#a9abb0}
#sub button{border:1px solid rgba(255,255,255,.14);background:rgba(30,31,34,.82);color:#e8e8e6}
#sub button:hover{box-shadow:none;border-color:rgba(255,255,255,.32);background:rgba(40,41,45,.9)}
#sub button[aria-pressed=true]{background:#f2c21b;border-color:#f2c21b;color:#151515}
#sub button.run{background:#f2c21b;color:#151515;border-color:#f2c21b}
#sub button.run[aria-pressed=true]{background:rgba(30,31,34,.82);color:#f2c21b;border-color:#f2c21b}
.stack{background:var(--paper);border-color:var(--line);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.stack button{color:#e0e0de}.stack button[aria-pressed=true]{background:#f2c21b;color:#151515}
#nav{background:var(--paper);border-color:var(--line);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
#nav button{color:#c9cbcf}#nav button[aria-pressed=true]{background:#f2c21b;color:#151515}
#guide{color:#6f737a}
#hint{background:#1b1c1f;color:#e8e8e6;border-color:var(--line)}#hint p{color:#a9abb0}
#loading{background:#111214;color:#a9abb0}#loading b{font:800 36px Manrope,Arial,sans-serif;letter-spacing:.02em;color:#f2c21b}
progress::-webkit-progress-bar{background:rgba(255,255,255,.1)}progress::-webkit-progress-value{background:#f2c21b}
#gallery{background:#1b1c1f;color:#e8e8e6;border-color:rgba(255,255,255,.1)}#sheet{background:#0f1012}
#gallery button{color:#e8e8e6}.gfoot button{background:rgba(255,255,255,.06)}#sequence{color:#8d9299}
#gallery button:hover{background:#f2c21b;color:#151515}#gallery #locate{background:#f2c21b;color:#151515;font-family:Manrope,Arial,sans-serif}
#ops button,#gatebox button{background:rgba(30,31,34,.86);border-color:rgba(255,255,255,.14);color:#e8e8e6}
#ops button:hover,#gatebox button:hover{background:rgba(242,194,27,.14)}
#ops button[aria-pressed=true],#gatebox button[aria-pressed=true]{background:#f2c21b;color:#151515;border-color:#f2c21b}
#ops #power{background:#f2c21b;border-color:#f2c21b;color:#151515}
#ops #power[aria-pressed=true]{background:rgba(30,31,34,.86);color:#f2c21b;border-color:#f2c21b}
#gatebox{background:rgba(24,25,28,.92);border-color:var(--line)}#gatebox input{accent-color:#f2c21b}
#flowkey{background:rgba(24,25,28,.88);color:#e8e8e6}
@media(max-width:1120px){.brand .back{display:none}}
@media(max-width:860px){.brand .logo{font-size:22px}.cta{height:34px;padding:0 12px;font-size:13px}}
@media(max-width:670px){.modes{background:rgba(24,25,28,.92);border-color:rgba(255,255,255,.1)}.cta .l{display:none}.cta .s{display:inline}#stage:before{top:calc(30% - 40px);-webkit-mask-image:linear-gradient(90deg,transparent,#000 20%,#000 80%,transparent);mask-image:linear-gradient(90deg,transparent,#000 20%,#000 80%,transparent)}}
'''
rep('</style></head>',theme+'</style></head>')

# --- rendering: same studio light, tone mapping and materials as on the home page
studio_fn=r'''
function studioEnv(){
 const s=new T.Scene(),box=new T.BoxGeometry();
 const g=new T.SphereGeometry(30,32,16),col=[],p=g.attributes.position;
 for(let i=0;i<p.count;i++){const h=p.getY(i)/30;const c=new T.Color().setRGB(.10,.105,.11).lerp(new T.Color(.42,.43,.45),Math.max(0,h)**1.4);col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.rotateX(Math.PI/2);
 s.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 const L=(x,y,z,sx,sy,sz,i,c=0xffffff)=>{const m=new T.Mesh(box,new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);s.add(m)};
 L(0,0,16,18,8,.2,2.6);L(-15,-8,5,.2,9,7,2.2,0xfff2e2);L(15,8,6,.2,8,5,1.3,0xe6eeff);L(-2,-16,3,22,.2,2.2,1.1);
 return s}
function spangleTex(){
 const N=256,G=10,c=document.createElement('canvas');c.width=c.height=N;
 const x=c.getContext('2d'),img=x.createImageData(N,N),seeds=[];
 for(let i=0;i<G*G;i++)seeds.push([Math.random(),Math.random(),.55+Math.random()*.45,Math.random()*6.28]);
 for(let py=0;py<N;py++)for(let px=0;px<N;px++){
  const u=px/N*G,v=py/N*G,gi=Math.floor(u),gj=Math.floor(v);let best=99,b2=99,sd0=null;
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const ci=gi+di,cj=gj+dj,sd=seeds[((ci+G)%G)*G+(cj+G)%G];const dx=ci+sd[0]-u,dy=cj+sd[1]-v,d=dx*dx+dy*dy;if(d<best){b2=best;best=d;sd0=sd}else if(d<b2)b2=d}
  const edge=Math.min(1,(Math.sqrt(b2)-Math.sqrt(best))*6),grain=Math.cos((u*Math.cos(sd0[3])+v*Math.sin(sd0[3]))*9)*.04;
  const gg=Math.round(255*Math.min(1,(sd0[2]+grain)*(.84+.16*edge)));const k=(py*N+px)*4;img.data[k]=img.data[k+1]=img.data[k+2]=gg;img.data[k+3]=255}
 x.putImageData(img,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
'''
rep("const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));",
    "const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));"+studio_fn)

rep("""renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;""",
    """renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=1.5;""")

rep("""const hemi=new T.HemisphereLight(0xf6f9ff,0xb4c0cd,1.68);hemi.position.set(0,0,1);scene.add(hemi);
 const sun=new T.DirectionalLight(0xfff5df,2.08),fill=new T.DirectionalLight(0xd5e4ff,1.21),rim=new T.DirectionalLight(0xe5f2ff,1.86);
 fill.position.set(3,-2,1.4);rim.position.set(1,3,3);scene.add(sun,sun.target,fill,rim);""",
"""{const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(studioEnv(),.03).texture;pm.dispose()}
 const hemi=new T.HemisphereLight(0xeef2f6,0x24282d,.25);hemi.position.set(0,0,1);scene.add(hemi);
 const sun=new T.DirectionalLight(0xfff3e2,2.9),rim=new T.DirectionalLight(0xbcd2ff,1.1);
 rim.position.set(6000,5000,3000);scene.add(sun,sun.target,rim);""")

rep("sun.position.set(-.7,-.92,1.7).normalize()","sun.position.set(-4200,-6500,6900).normalize()")

old_mat=s[s.index(" function mat(k,type){"):s.index(" const UNIT=28,big=UNIT===28;")]
new_mat=r''' const spangle=spangleTex();
 function triplanar(m,scale,amp,rough){
  m.onBeforeCompile=sh=>{
   sh.uniforms.tSp={value:spangle};
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 wp4=vec4(transformed,1.0); vec3 wn3=objectNormal;
    #ifdef USE_INSTANCING
     wp4=instanceMatrix*wp4; wn3=mat3(instanceMatrix)*wn3;
    #endif
    vWP=(modelMatrix*wp4).xyz; vWN=normalize(mat3(modelMatrix)*wn3);`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tSp; varying vec3 vWP; varying vec3 vWN; float spg;').replace('#include <color_fragment>',`#include <color_fragment>
    vec3 bw=abs(normalize(vWN)); bw/=(bw.x+bw.y+bw.z);
    spg=texture2D(tSp,vWP.yz*${scale}).r*bw.x+texture2D(tSp,vWP.xz*${scale}).r*bw.y+texture2D(tSp,vWP.xy*${scale}).r*bw.z;
    diffuseColor.rgb*=mix(${1-amp},${1+amp*.5},spg);`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor*=mix(${1-rough},${1+rough},spg);`);
  };
  m.customProgramCacheKey=()=>'tri'+scale+amp+rough;return m}
 // те же материалы, что в 3D на главной ferc.by
 function kind(k,type){
  if(type==='decal')return 'decal';
  if(k==='OBP45_PC')return 'sightGlass';
  if(k==='OBP45_flange'||k==='OBP45_head')return 'sightRing';
  if(/_PRO_(CAST|LID)$/.test(k))return k.endsWith('LID')?'aluLid':'aluCast';
  if(/^(BLADE|LIP|KV_(END|TOP|SIDE|DRIVE|MID)|LINK|MX_(U|LOW|TOP))/.test(k))return 'alu';
  return type}
 function mat(k,type0){
  const type=kind(k,type0),id=type==='decal'?'decal:'+k:type;if(mcache[id])return mcache[id];
  const [roughness,metalness]=({paint:[.62,.06],plastic:[.7,.03],soft:[.6,.04],copper:[.45,.55],metal:[.52,.62],blue:[.46,.3],cloth:[.92,.01],honey:[.7,.25],glass:[.12,.1]})[type]||[.6,.2];
  let m=new T.MeshStandardMaterial({roughness,metalness,vertexColors:true});
  if(type==='metal')triplanar(m,.004,.1,.12);
  if(type==='paint'){m.color.setHex(0x7d7b78);triplanar(m,.02,.03,.1)}
  if(type==='glass'){m.transparent=true;m.opacity=.35;m.depthWrite=false}
  if(type==='honey'){m.map=honey;m.color.setHex(0xffffff)}
  if(type==='sightGlass')m=new T.MeshStandardMaterial({color:0x141a1f,roughness:.04,metalness:.15,transparent:true,opacity:.8,envMapIntensity:3,depthWrite:false});
  if(type==='sightRing')m=new T.MeshStandardMaterial({color:0x26292d,roughness:.5,metalness:.25});
  if(type==='alu')m=new T.MeshStandardMaterial({color:0x80858a,roughness:.42,metalness:.9,envMapIntensity:1});
  if(type==='aluCast')m=new T.MeshStandardMaterial({color:0x75797d,roughness:.58,metalness:.88});
  if(type==='aluLid')m=new T.MeshStandardMaterial({color:0x7f8387,roughness:.42,metalness:.88});
  if(type==='decal')m=new T.MeshStandardMaterial({map:textures[k],color:0xe2e5e8,roughness:.3,metalness:.88,envMapIntensity:2.3,polygonOffset:true,polygonOffsetFactor:-1.2,polygonOffsetUnits:-2});
  return mcache[id]=m;
 }
'''
s=s.replace(old_mat,new_mat)

# sight glass is instanced via "type==='glass'" rule; keep it instanced through kind check
rep("const inst=total>2||uv!==null||type==='glass';","const inst=total>2||uv!==null||type==='glass'||kind(k,type)==='sightGlass';")
# merged meshes must also split by material
rep("const id=mode+'|'+type;","const id=mode+'|'+kind(k,type);")
# castShadow uses material.map test (foil decals now MeshStandard with map) -> fine; transparency for sightGlass -> no shadow

# heading backdrop when zoomed close: dark instead of white
rep("$('#heading').style.filter=close?'drop-shadow(0 0 8px #ffffffcf)':'';","$('#heading').style.filter='';")
rep("$('#heading').style.background=close?'rgba(248,250,251,.94)':'';","$('#heading').style.background=close?'rgba(17,18,20,.86)':'';")
rep("$('#heading').style.boxShadow=close?'0 0 0 9px rgba(248,250,251,.94)':'';","$('#heading').style.boxShadow=close?'0 0 0 9px rgba(17,18,20,.86)':'';")

# soft contact shadow under the unit: black on the dark floor
rep("ctx.fillStyle='#202b36'","ctx.fillStyle='#000'")
rep("map:new T.CanvasTexture(shadowTex),opacity:.22,","map:new T.CanvasTexture(shadowTex),opacity:.62,")

# texts
rep("Для просмотра откройте файл в современном Chrome","Для просмотра откройте страницу в современном Chrome")

# analytics: CTA click inside the frame -> goals of the parent page
rep("init().catch(warn)","init().catch(warn);\ntry{$('#cta').addEventListener('click',()=>{const P=window.parent;try{P.ym(92527289,'reachGoal','3d_full_calc')}catch(e){}try{P.ym(113749548,'reachGoal','3d_full_calc')}catch(e){}try{P.gtag('event','3d_full_calc')}catch(e){}})}catch(e){}")

open(out,'w',encoding='utf-8').write(s)
print('ok',len(s))
