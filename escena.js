import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

// Metros. x: derecha, z: hacia la calle. La cabina está en z negativo.
const EN = document.documentElement.lang === 'en';
const box = document.getElementById('escena'), $ = i => document.getElementById(i);
const S = new T.Scene(); S.background = new T.Color('#07060c'); S.fog = new T.Fog('#1a0a24', 16, 46);
const R = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; box.prepend(R.domElement);
const cam = new T.PerspectiveCamera(72, 1, .05, 90); cam.rotation.order = 'YXZ';
const base = new T.Group(), deco = new T.Group(), gente = new T.Group(); S.add(base, deco, gente);

const mat = (c, o={}) => new T.MeshStandardMaterial({color:c, roughness:.8, ...o});
const luz = (c, k=1.6) => new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k), toneMapped:false});
const m_ = m => m.isMaterial ? m : mat(m);
const caja = (g,w,h,d,x,y,z,m,ry=0) => { const a = new T.Mesh(new T.BoxGeometry(w,h,d), m_(m)); a.position.set(x,y,z); a.rotation.y = ry; g.add(a); return a; };
const plano = (g,w,h,x,y,z,m,ry=0,rx=0) => { const a = new T.Mesh(new T.PlaneGeometry(w,h), m); a.position.set(x,y,z); a.rotation.set(rx,ry,0,'YXZ'); g.add(a); return a; };
const cil = (g,r1,r2,h,x,y,z,m) => { const a = new T.Mesh(new T.CylinderGeometry(r1,r2,h,24), m_(m)); a.position.set(x,y,z); g.add(a); return a; };
const lienzo = (w,h,f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x,w,h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.ctx = x; return t; };
const azul='#12b5ff', rosa='#ff2f8e', naranja='#ff8a1f', amar='#ffd21f';
const letra = (x,t,px,X,Y,c,o) => { x.font = `900 ${px}px "Arial Black",Impact,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if(o){ x.lineWidth = px*.16; x.lineJoin = 'round'; x.strokeStyle = o; x.strokeText(t,X,Y); } x.fillStyle = c; x.fillText(t,X,Y); };

/* ---------- la sala real ---------- */
const blanco = mat('#ece8f2'), marmol = mat('#e9e7e6',{roughness:.35}), negro = mat('#15131a',{roughness:.6}), acero = mat('#8d9099',{metalness:.8,roughness:.35}), gris = mat('#3a3145');
const damero = lienzo(512,512,x => { for(let i=0;i<8;i++) for(let j=0;j<8;j++){ x.fillStyle = (i+j)%2 ? '#17161a' : '#e6e2d8'; x.fillRect(i*64,j*64,64,64); } });
damero.wrapS = damero.wrapT = T.RepeatWrapping; damero.repeat.set(2.2,1.9); damero.center.set(.5,.5); damero.rotation = Math.PI/4;
const madera = lienzo(512,512,x => { for(let i=0;i<16;i++){ x.fillStyle = `hsl(24,${32+i%3*4}%,${20+(i*7%5)*1.6}%)`; x.fillRect(i*32,0,31,512); x.fillStyle = '#0004'; x.fillRect(i*32,(i*97)%480,31,2); } });
madera.wrapS = madera.wrapT = T.RepeatWrapping; madera.repeat.set(2,5);
const suelo = (w,d,x,z,m) => plano(base,w,d,x,0,z,m,0,-Math.PI/2);
// vestíbulo (supuesto: no hay fotos)
suelo(6,6,0,15,mat('#241d2b',{roughness:.5}));
caja(base,.2,3.1,6,-3.1,1.55,15,gris); caja(base,.2,3.1,6,3.1,1.55,15,gris); caja(base,6.4,3.1,.2,0,1.55,18.1,gris); caja(base,6.4,.1,6.2,0,3.12,15,mat('#1d1824'));
caja(base,2.2,3.1,.2,-2,1.55,12,gris); caja(base,2.2,3.1,.2,2,1.55,12,gris); caja(base,1.8,.7,.2,0,2.75,12,gris);
for(const s of [-1,1]) caja(base,.08,2.35,.95,s*.94,1.18,11.5,acero);
// cocina de paso, debajo del balcón
suelo(8,7,0,8.5,new T.MeshStandardMaterial({map:damero,roughness:.3}));
for(const s of [-1,1]) caja(base,.2,3.1,7,s*4.1,1.55,8.5,mat('#dcd6d0'));
caja(base,8.4,.3,7,0,3.2,8.5,blanco);
caja(base,1.2,1.02,4.6,-2.9,.51,8.4,mat('#1b1a20',{roughness:.2})); caja(base,1.3,.06,4.7,-2.9,1.05,8.4,acero);
caja(base,1.1,1.05,4.6,2.9,.52,8.4,marmol); caja(base,1.25,.07,4.8,2.9,1.09,8.4,mat('#a4713d'));
const botellas = (x0,z0,n,paso,ys) => { const g = new T.InstancedMesh(new T.CylinderGeometry(.035,.045,.28,7), new T.MeshStandardMaterial({roughness:.2,emissive:'#331a08'}), n*ys.length), o = new T.Object3D(), c = new T.Color(); let k = 0; for(const y of ys) for(let i=0;i<n;i++){ o.position.set(x0,y,z0+i*paso); o.updateMatrix(); g.setMatrixAt(k,o.matrix); g.setColorAt(k,c.set(['#8a3b12','#2c5a3c','#c98a2a','#d8d2c4','#5a1620'][(i*3+k)%5])); k++; } base.add(g); };
for(const y of [1.55,1.95,2.35]) caja(base,.3,.03,3.6,3.82,y,8.4,acero);
botellas(3.82,6.75,24,.14,[1.71,2.11,2.51]);
for(const x of [-2.2,0,2.2]){ caja(base,.16,.06,3.4,x,3.02,8.6,acero); for(const z of [7.6,8.6,9.6]) cil(base,.06,.06,.02,x,2.98,z,luz('#ffe2b0',2)); }
// sala principal
suelo(8,13,0,-1.5,new T.MeshStandardMaterial({map:madera,roughness:.45}));
for(const s of [-1,1]) caja(base,.2,8,13,s*4.1,4,-1.5,blanco);
const ab = new T.Mesh(new T.CylinderGeometry(4,4,8,48,1,true,Math.PI/2,Math.PI), mat('#ece8f2',{side:T.DoubleSide})); ab.position.set(0,4,-8); base.add(ab);
const techoT = lienzo(1024,1024,x => { x.fillStyle = '#f0ecf5'; x.fillRect(0,0,1024,1024); x.strokeStyle = '#cfc6da'; x.lineWidth = 5; for(const r of [60,78,130,150,210]){ x.beginPath(); x.ellipse(512,512,r*1.3,r*.8,0,0,7); x.stroke(); } for(let i=0;i<24;i++){ const a = i/24*Math.PI*2; x.beginPath(); x.arc(512+Math.cos(a)*182,512+Math.sin(a)*112,9,0,7); x.stroke(); } x.strokeRect(120,60,784,904); x.strokeRect(140,80,744,864); });
plano(base,8,17,0,7.9,-3.5,new T.MeshStandardMaterial({map:techoT}),0,Math.PI/2);
const matLed = luz(rosa,1.5);
for(const s of [-1,1]){ caja(base,.5,.45,13,s*3.8,6.45,-1.5,blanco); caja(base,.06,.06,13,s*3.5,6.78,-1.5,matLed); }
const cor = new T.Mesh(new T.RingGeometry(3.55,4.05,48,1,0,Math.PI), mat('#ece8f2',{side:T.DoubleSide})); cor.rotation.x = -Math.PI/2; cor.position.set(0,6.3,-8); base.add(cor);
const aro = new T.Mesh(new T.TorusGeometry(3.5,.035,8,60,Math.PI), matLed); aro.rotation.x = -Math.PI/2; aro.position.set(0,6.78,-8); base.add(aro);
{ const f = new T.InstancedMesh(new T.SphereGeometry(.05,8,6), luz('#ffd9a0',1.8), 32), o = new T.Object3D(); for(let i=0;i<32;i++){ o.position.set(i%2?3.3:-3.3,6.72,4.6-(i>>1)*.8); o.updateMatrix(); f.setMatrixAt(i,o.matrix); } base.add(f); }
// pilastras y paneles donde proyecta el club
const pil = (x,z,ry) => { const g = new T.Group(); caja(g,.5,4.6,.14,0,3.95,0,blanco); caja(g,.66,.28,.22,0,6.12,0,blanco); for(let i=-2;i<3;i++) caja(g,.03,4.2,.02,i*.09,3.9,.08,mat('#cfc8da')); g.position.set(x,0,z); g.rotation.y = ry; base.add(g); };
const zs = [4.6,1.3,-2,-5.2,-8], paneles = [];
for(const s of [-1,1]){ for(const z of zs) pil(s*3.96,z,-s*Math.PI/2); for(let i=0;i<4;i++) paneles.push([s*3.98,(zs[i]+zs[i+1])/2,-s*Math.PI/2,zs[i]-zs[i+1]-.6]); }
for(let i=0;i<5;i++){ const a = Math.PI*(i+.5)/5; paneles.push([Math.cos(a)*3.76,-8-Math.sin(a)*3.76,Math.atan2(-Math.cos(a),Math.sin(a)),1.85]); if(i){ const b = Math.PI*i/5; pil(Math.cos(b)*3.9,-8-Math.sin(b)*3.9,Math.atan2(-Math.cos(b),Math.sin(b))); } }
const baseP = mat('#e4def0',{emissive:'#5a3cff',emissiveIntensity:.25});
for(const [x,z,ry,w] of paneles) plano(base,w,3.8,x,3.95,z,baseP,ry).translateZ(.03);
// sofás
const gCoj = new RoundedBoxGeometry(.17,.52,.54,4,.08);
const colch = mat('#17141d'), coj = mat('#f3f0f5'), cojines = [];
const sofa = (x,z,l,s) => { caja(base,1.5,.5,l,x,.25,z,colch); caja(base,.16,1.1,l,x+s*.72,.95,z,blanco); caja(base,.03,.04,l,x-s*.78,.08,z,luz('#ffb045',1.4)); for(let k=0;k<l/.62-1;k++){ const c = new T.Mesh(gCoj,coj); c.position.set(x+s*.42,.76,z-l/2+.4+k*.62); c.rotation.set((k%3-1)*.12,0,-s*.28); base.add(c); cojines.push(c); } };
sofa(-3.2,-1.2,11.2,-1); sofa(3.2,1.9,5,1);
// barra de la sala
caja(base,.65,1.12,5,2.5,.56,-3.6,marmol); caja(base,.8,.06,5.1,2.5,1.14,-3.6,marmol);
for(const y of [1.1,1.55,2,2.45]) caja(base,.28,.03,4.4,3.78,y,-3.6,acero);
for(const z of [-5.8,-4.3,-2.9,-1.4]) caja(base,.04,2.6,.04,3.65,1.3,z,acero);
botellas(3.78,-5.65,30,.14,[1.27,1.72,2.17,2.62]);
// tarima y cabina
{ const f = new T.Shape(); f.moveTo(-4,0); f.lineTo(4,0); f.absarc(0,0,4,0,Math.PI,false); const t = new T.Mesh(new T.ExtrudeGeometry(f,{depth:.6,bevelEnabled:false,curveSegments:32}), mat('#d9d3e0')); t.rotation.x = -Math.PI/2; t.position.set(0,0,-7.4); t.scale.y = 1.12; base.add(t); }
caja(base,3.3,1.5,.12,.35,.75,-6.95,blanco); caja(base,3,.08,.9,.35,1.42,-7.5,negro); caja(base,3.3,.04,.04,.35,1.66,-6.95,acero);
for(const x of [-.55,1.25]){ caja(base,.42,.09,.5,x,1.5,-7.45,negro); cil(base,.15,.15,.02,x,1.56,-7.4,acero); cil(base,.05,.05,.025,x,1.565,-7.4,luz('#3fd0ff',1.4)); }
caja(base,.4,.09,.5,.35,1.5,-7.45,negro); for(let i=0;i<6;i++) caja(base,.02,.02,.02,.2+i*.06,1.56,-7.4,luz(i%2?'#ff5a2a':'#4dff88',1.5));
for(let i=0;i<3;i++) caja(base,.9,.2*(i+1),.3,-1.9,.1*(i+1),-6.35-i*.3,blanco);
// bolas de espejo (ya las tiene el club)
const bolas = [];
for(const [x,y,z,r] of [[0,5.3,-2.6,.55],[-1.2,5.1,-1.8,.3],[1.2,5.2,-3.3,.34],[-.9,5.6,-3.9,.26],[1,5.5,-1.2,.24]]){ const b = new T.Mesh(new T.IcosahedronGeometry(r,3), new T.MeshStandardMaterial({color:'#cfd3e6',metalness:1,roughness:.22,flatShading:true,emissive:'#4a2a5a',emissiveIntensity:.5})); b.position.set(x,y,z); base.add(b); caja(base,.015,7.9-y,.015,x,(7.9+y)/2,z,negro); bolas.push(b); }
// balcón
caja(base,8,1,.18,0,3.75,5.05,blanco); caja(base,8,.05,.05,0,4.65,5.05,acero);
for(const x of [-1.5,1.5]){ cil(base,.2,.23,3.1,x,1.55,4.85,blanco); cil(base,.18,.2,3.1,x,4.9,4.85,blanco); }
caja(base,8.2,4.8,.2,0,5.6,11,mat('#6b5078')); caja(base,2.2,2,.1,0,4.8,10.85,negro); caja(base,8.4,1.9,.2,0,7.1,5.1,blanco);
const barT = lienzo(512,256,x => letra(x,'BAR',190,256,135,'#ff5a3c')); plano(base,1.6,.8,0,5.4,10.75,new T.MeshBasicMaterial({map:barT,transparent:true,side:T.DoubleSide}),Math.PI);

/* ---------- decoración que se compra ---------- */
const img = new Image(); await new Promise(ok => { img.onload = img.onerror = ok; img.src = window.LOGO; });
const lw = img.naturalWidth||1, lh = img.naturalHeight||1, pon = (x,cx,cy,w) => x.drawImage(img,cx-w/2,cy-w*lh/lw/2,w,w*lh/lw);
const cart = (t,e=.35) => new T.MeshStandardMaterial({map:t,roughness:.9,emissive:'#fff',emissiveMap:t,emissiveIntensity:e,side:T.DoubleSide});
const foco = (c,i,d,x,y,z) => { const p = new T.PointLight(c,i,d); p.position.set(x,y,z); deco.add(p); };
const neon = (t,k) => { const m = new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide,toneMapped:false}); m.color.setScalar(k); return m; };
// 1 neón del logo con pie
{ const g = new T.Group(), t = lienzo(1024,600,x => { x.shadowColor = azul; x.shadowBlur = 34; pon(x,512,300,900); });
  caja(g,1.75,1.02,.02,0,1.85,0,new T.MeshStandardMaterial({color:'#fff',transparent:true,opacity:.04})); plano(g,1.68,.98,0,1.85,.03,neon(t,1.08));
  for(const s of [-1,1]){ cil(g,.02,.02,1.4,s*.75,.7,-.04,negro); caja(g,.06,.04,.6,s*.75,.02,-.04,negro); }
  g.position.set(1.95,0,12.45); deco.add(g); foco(azul,9,6,1.9,1.8,13.2); }
// dibujos propios, sin marcas ni artistas
const casete = (x,cx,cy,w,c1,c2,giro=0) => { const h = w*.63; x.save(); x.translate(cx,cy); x.fillStyle = c1; x.strokeStyle = '#0a0a12'; x.lineWidth = w*.02; x.beginPath(); x.roundRect(-w/2,-h/2,w,h,w*.05); x.fill(); x.stroke(); x.fillStyle = '#1a1030'; x.fillRect(-w*.42,-h*.39,w*.84,h*.5); x.fillStyle = c2; x.fillRect(-w*.42,-h*.13,w*.84,h*.07); x.fillRect(-w*.42,-h*.02,w*.84,h*.07);  x.beginPath(); x.roundRect(-w*.3,-h*.04,w*.6,h*.28,w*.08); x.fill(); for(const s of [-1,1]){ x.save(); x.translate(s*w*.18,h*.1); x.rotate(giro); x.fillStyle = '#fff'; x.beginPath(); x.arc(0,0,w*.065,0,7); x.fill(); x.fillStyle = '#0a0a12'; for(let i=0;i<6;i++){ x.rotate(Math.PI/3); x.fillRect(-w*.01,-w*.065,w*.02,w*.03); } x.restore(); } pon(x,0,-h*.225,w*.34); x.fillStyle = '#0a0a1266'; x.beginPath(); x.moveTo(-w*.3,h/2); x.lineTo(-w*.25,h*.33); x.lineTo(w*.25,h*.33); x.lineTo(w*.3,h/2); x.fill(); x.restore(); };
const palma = (x,X,Y,h,c) => { x.strokeStyle = c; x.lineWidth = h*.05; x.beginPath(); x.moveTo(X,Y); x.quadraticCurveTo(X+h*.1,Y-h*.5,X+h*.02,Y-h); x.stroke(); for(let i=0;i<7;i++){ const a = -Math.PI*(i/6)*1.15+.25; x.lineWidth = h*.035; x.beginPath(); x.moveTo(X+h*.02,Y-h); x.quadraticCurveTo(X+Math.cos(a)*h*.28,Y-h+Math.sin(a)*h*.28-h*.06,X+Math.cos(a)*h*.46,Y-h+Math.sin(a)*h*.2+h*.1); x.stroke(); } };
const calle = (x,w,h,top='#2a0f6b') => { const g = x.createLinearGradient(0,0,0,h); g.addColorStop(0,top); g.addColorStop(.45,rosa); g.addColorStop(.75,naranja); x.fillStyle = g; x.fillRect(0,0,w,h); x.fillStyle = amar; x.beginPath(); x.arc(w/2,h*.62,w*.2,0,7); x.fill(); const cs = ['#0fb5c9','#ff5f7e','#ffc928','#7b4dff','#25c48b']; let X = 0, i = 0; while(X<w){ const a = w*(.16+(i*7%3)*.03), b = h*(.26+(i*5%4)*.05), y = h*.86-b; x.fillStyle = cs[i%5]; x.fillRect(X,y,a,b); x.fillStyle = '#0007'; x.fillRect(X,y,a,h*.015); x.fillStyle = '#120a22'; x.fillRect(X+a*.36,h*.86-b*.42,a*.28,b*.42); x.fillStyle = '#fff3b0'; x.fillRect(X+a*.12,y+b*.2,a*.2,b*.22); x.fillRect(X+a*.66,y+b*.2,a*.2,b*.22); X += a; i++; } x.fillStyle = '#160b26'; x.fillRect(0,h*.86,w,h*.14); x.strokeStyle = '#160b26'; x.lineWidth = h*.006; for(const k of [.2,.24]){ x.beginPath(); x.moveTo(0,h*k); x.quadraticCurveTo(w/2,h*(k+.12),w,h*k); x.stroke(); } palma(x,w*.06,h*.9,h*.6,'#160b26'); palma(x,w*.9,h*.9,h*.52,'#160b26'); };
// 2 photocall
{ const t = lienzo(1536,1180,(x,w,h) => { calle(x,w,h); pon(x,w/2,h*.36,w*.72); casete(x,w*.24,h*.83,w*.26,azul,rosa); casete(x,w*.76,h*.83,w*.26,amar,naranja); }), g = new T.Group();
  caja(g,3.06,2.36,.08,0,1.2,0,negro); plano(g,3,2.3,0,1.2,.05,cart(t)); for(const s of [-1,1]) caja(g,.08,.04,.6,s*1.3,.02,0,negro);
  g.position.set(-2.8,0,15); g.rotation.y = Math.PI/2; deco.add(g); foco('#ffd0a0',12,6,-.8,2.6,15); }
// 3 colmado
{ const t = lienzo(1024,256,(x,w,h) => { for(let i=0;i<16;i++){ x.fillStyle = i%2?'#fff6e0':rosa; x.fillRect(i*64,0,64,h); } });
  plano(deco,4.6,.95,-2.15,2.42,8.4,cart(t,.12),Math.PI/2,-1);
  const f = lienzo(1600,360,(x,w,h) => { x.fillStyle = '#0b87c9'; x.fillRect(0,0,w,h); x.fillStyle = amar; x.fillRect(0,0,w,26); x.fillRect(0,h-26,w,26); letra(x,'COLMADO DALE',170,w/2,h/2,'#fff','#0a0a12'); });
  plano(deco,4.5,.98,-2.27,.52,8.4,cart(f,.25),Math.PI/2);
  for(const z of [6.2,10.6]) cil(deco,.025,.025,2.75,-2.3,1.38,z,acero);
  for(let i=0;i<14;i++) caja(deco,.16,.05,.06,-2.6-(i%2)*.3,1.11,6.8+i*.25,luz([rosa,amar,azul,'#37e08a'][i%4],1.1));
  foco('#ffcf8a',8,5,-1.4,2.2,8.4); }
// 4 banderines
const estrella = (x,cx,cy,r) => { x.beginPath(); for(let i=0;i<10;i++){ const a = -Math.PI/2+i*Math.PI/5, q = i%2?r*.4:r; x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q); } x.fill(); };
const R_ = (x,c,a,b,d,e) => { x.fillStyle = c; x.fillRect(a,b,d,e); };
const band = [
  (x,w,h) => { for(let i=0;i<5;i++) R_(x,i%2?'#fff':'#e0142c',0,i*h/5,w,h/5); x.fillStyle = '#1c5fd6'; x.beginPath(); x.moveTo(0,0); x.lineTo(w*.5,h/2); x.lineTo(0,h); x.fill(); x.fillStyle = '#fff'; estrella(x,w*.17,h/2,h*.17); },
  (x,w,h) => { R_(x,'#fff',0,0,w,h); R_(x,'#1b3f9c',0,0,w*.43,h*.4); R_(x,'#1b3f9c',w*.57,h*.6,w*.43,h*.4); R_(x,'#d3122f',w*.57,0,w*.43,h*.4); R_(x,'#d3122f',0,h*.6,w*.43,h*.4); },
  (x,w,h) => { R_(x,'#fff',0,0,w,h); R_(x,'#d8121f',w/2,0,w/2,h/2); R_(x,'#0a3a8c',0,h/2,w/2,h/2); estrella(x,w*.25,h*.25,h*.16); x.fillStyle = '#d8121f'; estrella(x,w*.75,h*.75,h*.16); },
  (x,w,h) => { R_(x,'#fcd116',0,0,w,h/2); R_(x,'#133a9b',0,h/2,w,h/4); R_(x,'#ce1126',0,h*.75,w,h/4); },
  (x,w,h) => { R_(x,'#fcd116',0,0,w,h/3); R_(x,'#1b3f9c',0,h/3,w,h/3); R_(x,'#cf142b',0,h*2/3,w,h/3); x.fillStyle = '#fff'; for(let i=0;i<8;i++){ const a = Math.PI*(1.15+.7*i/7); estrella(x,w/2+Math.cos(a)*h*.24,h*.68+Math.sin(a)*h*.24,h*.035); } }];
const mB = band.map(f => cart(lienzo(240,160,f),.2));
const tira = (x0,x1,y,z,n,caida) => { for(let i=0;i<n;i++){ const k = (i+.5)/n; plano(deco,.42,.28,x0+(x1-x0)*k,y-caida*4*k*(1-k)-.16,z,mB[i%5]); } };
tira(-3.9,-1.7,3.02,4.6,5,.1); tira(-1.3,1.3,3.02,4.6,6,.2); tira(1.7,3.9,3.02,4.6,5,.1); tira(-3.9,3.9,4.55,4.9,15,0);
// 5 proyecciones (con los proyectores del club)
const tCalle = lienzo(512,900,(x,w,h) => calle(x,w,h));
const tPal = lienzo(512,900,(x,w,h) => { const g = x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#071b5e'); g.addColorStop(1,azul); x.fillStyle = g; x.fillRect(0,0,w,h); for(let i=0;i<5;i++) letra(x,'DALE',148,w/2,110+i*170,i===2?amar:'#ffffff22'); });
const tPe = lienzo(512,900,(x,w,h) => { R_(x,'#e3126f',0,0,w,h); for(const k of [.18,.5,.82]) pon(x,w/2,h*k,w*.92); });
const tLogo = lienzo(512,900,(x,w,h) => { const g = x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#2a0f6b'); g.addColorStop(1,'#07031a'); x.fillStyle = g; x.fillRect(0,0,w,h); });
const tCas = lienzo(512,900,()=>{}), tEq = lienzo(512,900,()=>{});
const dibCas = s => { const x = tCas.ctx; R_(x,'#2b0a5e',0,0,512,900); for(let i=0;i<5;i++) R_(x,`hsla(${330+i*14},100%,60%,.25)`,0,((s*60+i*190)%1000)-80,512,60); casete(x,256,230,430,azul,rosa,s*2); casete(x,256,560,430,amar,naranja,-s*2); letra(x,EN ? 'SIDE A' : 'LADO A',80,256,800,'#fff'); tCas.needsUpdate = true; };
const dibEq = s => { const x = tEq.ctx; R_(x,'#070312',0,0,512,900); for(let i=0;i<8;i++){ const n = Math.floor(4+Math.abs(Math.sin(s*3.1+i*1.7)*Math.sin(s*5+i))*17); for(let j=0;j<n;j++) R_(x,j>15?rosa:j>9?naranja:azul,16+i*61,870-j*40,50,30); } tEq.needsUpdate = true; };
dibCas(0); dibEq(0);
const orden = [tCalle,tCas,tPe,tEq, tPal,tEq,tCas,tCalle, tPe,tCalle,tLogo,tCalle,tPal];
paneles.forEach(([x,z,ry,w],i) => plano(deco,w,3.8,x,3.95,z,new T.MeshBasicMaterial({map:orden[i],color:'#c9c9c9'}),ry).translateZ(.06));
// 6 radios hinchables
const radio = lienzo(1024,640,(x,w,h) => { R_(x,rosa,0,0,w,h); R_(x,'#14101f',30,30,w-60,90); for(let i=0;i<9;i++) R_(x,[amar,azul,'#fff'][i%3],70+i*100,52,66,46); for(const X of [235,789]) for(const [r,c] of [[190,'#14101f'],[160,amar],[135,'#2a2438'],[70,azul],[36,'#14101f']]){ x.fillStyle = c; x.beginPath(); x.arc(X,385,r,0,7); x.fill(); } casete(x,512,360,170,'#fff',azul); letra(x,'DALE',62,512,520,'#fff'); });
for(const [s,X] of [[1,-2.75],[-1,2.85]]){ const g = new T.Group(), lat = mat('#d81f76',{roughness:.35}), c = new T.Mesh(new T.BoxGeometry(1.8,1.12,.45), [lat,lat,lat,lat,cart(radio),lat]); c.position.y = .58; g.add(c); const a = new T.Mesh(new T.TorusGeometry(.62,.07,10,30,Math.PI),lat); a.scale.y = .6; a.position.y = 1.12; g.add(a); g.position.set(X,.62,-8.6); g.rotation.y = s*.28; deco.add(g); }
// 7 frontal de cabina y neón del logo
{ const t = lienzo(1650,750,(x,w,h) => { R_(x,'#0d0a18',0,0,w,h); for(const X of [220,w-220]) for(const [r,c] of [[190,'#26203a'],[165,azul],[148,'#151023'],[90,'#2c2545'],[44,rosa]]){ x.fillStyle = c; x.beginPath(); x.arc(X,h/2,r,0,7); x.fill(); } pon(x,w/2,h/2,760); }); plano(deco,3.3,1.5,.35,.75,-6.87,cart(t,.55));
  const n = lienzo(1024,600,x => { x.shadowColor = rosa; x.shadowBlur = 40; pon(x,512,300,880); });
  plano(deco,1.75,1.025,.35,3.2,-9.1,neon(n,1.25)); for(const s of [-1,1]) cil(deco,.02,.02,2.3,.35+s*.6,1.75,-9.14,negro); foco(rosa,14,7,.35,2.8,-8.4); }
// 8 fundas de cojín
const fund = [rosa,azul,amar,naranja].map(c => mat(c,{emissive:c,emissiveIntensity:.12}));

/* ---------- gente y luces ---------- */
const pieza = (g,x,y,z,rz=0,rx=0) => { g.rotateZ(rz); g.rotateX(rx); g.translate(x,y,z); return g; };
const cap = (r,l) => new T.CapsuleGeometry(r,l,3,8);
const torso = cap(.15,.34); torso.scale(1.15,1,.72);
const tronco = mergeGeometries([pieza(torso,0,1.22,0), pieza(cap(.048,.24),-.25,1.5,0,.5), pieza(cap(.048,.24),.25,1.36,0,-.75), pieza(cap(.042,.22),-.27,1.76,0,-.25), pieza(cap(.042,.2),.4,1.42,.08,.5)]);
const piernas = mergeGeometries([pieza(cap(.085,.72),-.1,.46,0,-.05), pieza(cap(.085,.72),.1,.46,0,.05), pieza(new T.SphereGeometry(.16,10,8).scale(1,.75,.68),0,.96,0)]);
const cabeza = mergeGeometries([pieza(new T.SphereGeometry(.1,12,10).scale(.9,1.18,1),0,1.7,0), pieza(new T.CylinderGeometry(.045,.05,.12,8),0,1.56,0)]);
const pelo = mergeGeometries([pieza(new T.SphereGeometry(.112,12,10,0,7,0,1.75).scale(.95,1.15,1.05),0,1.715,.012)]);
const N = 32, inst = g => { const m = new T.InstancedMesh(g,mat('#fff'),N); m.frustumCulled = false; gente.add(m); return m; };
const cu = inst(tronco), pi = inst(piernas), ca = inst(cabeza), pe = inst(pelo), ps = [];
{ const c = new T.Color(); let i = 7; const ra = () => (i = (i*16807)%2147483647)/2147483647;
  for(let k=0;k<4000&&ps.length<N;k++){ const x = -2+ra()*3.9, z = -4.7+ra()*7.3; if((Math.abs(x-.05)<.62&&z>-4)||z>2.6||ps.some(p=>Math.hypot(p[0]-x,p[1]-z)<.58)) continue; const n = ps.length; ps.push([x,z,ra()*7,.92+ra()*.16]); cu.setColorAt(n,c.set(['#2a2540','#e9e4ee','#3a2140','#7a1f3d','#20344f','#c9a15a'][n%6])); ca.setColorAt(n,c.set(['#8a5a44','#c68e6c','#5c3a2a','#e0ac8a'][n%4])); pi.setColorAt(n,c.set(['#1b1c2c','#2d4468','#15131a','#d8d2dc'][n%4])); pe.setColorAt(n,c.set(['#120d0c','#2a1710','#0c0a0c','#5a3a1e'][n%4])); } }
for(const m of [cu,pi,ca,pe]) m.count = ps.length;
const dj = new T.Group(); { const d = dj; for(const [g,c] of [[piernas,'#15131a'],[tronco,'#23202e'],[cabeza,'#b98263'],[pelo,'#0c0b10']]) d.add(new T.Mesh(g,mat(c))); d.position.set(.35,.6,-8.1); gente.add(d); }
S.add(new T.HemisphereLight('#cdb6ff','#3a1530',.75));
const pts = [[rosa,60,-2.6,5.6,1.5],['#4a6bff',60,2.6,5.6,-2],['#ff6a2a',50,0,5.2,-6],['#ffd9a8',5,0,2.7,9.4],['#b08cff',9,0,2.7,15.6],['#ff5fb0',16,0,6,8]].map(([c,i,x,y,z]) => { const p = new T.PointLight(c,i,15,1.8); p.position.set(x,y,z); S.add(p); return p; });
const haz = []; for(let i=0;i<4;i++){ const g = new T.ConeGeometry(.75,5.2,20,1,true); g.translate(0,-2.6,0); const m = new T.Mesh(g,new T.MeshBasicMaterial({color:[rosa,azul,naranja,'#8a5cff'][i],transparent:true,opacity:.06,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false})); m.position.set(i%2?3:-3,6.3,i<2?2:-4); S.add(m); haz.push(m); }

/* ---------- cámara y controles ---------- */
const paradas = {entrada:[-.1,17.3,0,.02],photocall:[1.9,15.2,Math.PI/2,-.05],cocina:[.9,10.8,.42,-.08],sala:[0,4,0,.1],pista:[-.1,-3.5,-.04,.12],cabina:[.35,-8.2,Math.PI,-.1,2.35],balcon:[0,5.3,0,-.2,5.15]};
const est = {x:-.1,z:17.3,y:1.65,yaw:0,pit:.02}; let viaje = null, ruta = null, s = 0;
const sua = k => k*k*(3-2*k);
const ir = (n,seg=1.8) => { const [x,z,a,p,y=1.65] = paradas[n]; let da = a-est.yaw; da = Math.atan2(Math.sin(da),Math.cos(da)); viaje = {de:{...est},a:{x,z,y,yaw:est.yaw+da,pit:p},t:0,s:seg}; };
const camino = [[0,17.3,0,.02],[0,15.6,.75,-.02],[0,14.2,-.45,0],[0,12.2,0,0],[0,9.6,.75,-.08],[0,6.6,.05,.02],[0,4,0,.16],[0,1.6,.7,.15],[0,-.8,-.5,.15],[0,-3.2,0,.06],[-.1,-4.7,-.03,.04]];
const enRuta = k => { const u = k*(camino.length-1), i = Math.min(camino.length-2,Math.floor(u)), f = sua(u-i), A = camino[i], B = camino[i+1]; [est.x,est.z,est.yaw,est.pit] = A.map((v,j) => v+(B[j]-v)*(j===1?u-i:f)); est.y = 1.65; };
const parar = () => { ruta = null; $('tour').textContent = EN ? 'Start tour' : 'Ver recorrido'; };
const marca = n => document.querySelectorAll('#paradas button').forEach(b => b.setAttribute('aria-pressed',b.dataset.p===n));
document.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click',() => { parar(); ir(b.dataset.p); marca(b.dataset.p); if(!b.closest('#escena')) box.scrollIntoView({behavior:'smooth'}); }));
$('tour').addEventListener('click',() => { if(ruta!==null) return parar(); ruta = 0; viaje = null; marca(''); $('tour').textContent = EN ? 'Stop' : 'Parar'; });
const conDeco = v => { deco.visible = v; cojines.forEach((c,i) => c.material = v&&i%2 ? fund[(i>>1)%4] : coj); $('deco').setAttribute('aria-pressed',v); $('deco').textContent = v ? (EN ? 'Decorated' : 'Con decoración') : (EN ? 'Empty room' : 'Sala vacía'); }; conDeco(true);
$('deco').addEventListener('click',() => conDeco(!deco.visible));
$('gente').addEventListener('click',() => { gente.visible = !gente.visible; $('gente').setAttribute('aria-pressed',gente.visible); });
const te = {}; addEventListener('keydown',e => { if(/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)&&visible&&!e.metaKey&&!e.ctrlKey){ te[e.code] = 1; e.preventDefault(); } }); addEventListener('keyup',e => te[e.code] = 0); addEventListener('blur',() => { for(const k in te) te[k] = 0; });
for(const [id,k] of [['ad','KeyW'],['at','KeyS']]){ const b = $(id); b.onpointerdown = () => te[k] = 1; b.onpointerup = b.onpointerleave = b.onpointercancel = () => te[k] = 0; }
const el = R.domElement; let ux = 0, uy = 0;
el.onpointerdown = e => { el.setPointerCapture(e.pointerId); ux = e.clientX; uy = e.clientY; };
el.onpointermove = e => { if(!el.hasPointerCapture(e.pointerId)) return; viaje = null; if(ruta!==null) parar(); est.yaw += (e.clientX-ux)*.005; if(e.pointerType==='mouse') est.pit = Math.max(-1,Math.min(1,est.pit+(e.clientY-uy)*.004)); ux = e.clientX; uy = e.clientY; };
const libre = (x,z) => z>12.3 ? Math.abs(x)<2.3&&z<17.7 : z>11 ? Math.abs(x)<.65 : z>4.4 ? Math.abs(x)<(z<5.8?1.1:1.9) : z>-6.4&&x>-2.2&&x<1.9;
const comp = new EffectComposer(R); comp.addPass(new RenderPass(S,cam)); comp.addPass(new UnrealBloomPass(new T.Vector2(2,2),.38,.5,.88)); comp.addPass(new OutputPass());
const tam = () => { const w = box.clientWidth, h = box.clientHeight; R.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.3:1.6)); R.setSize(w,h); comp.setPixelRatio(R.getPixelRatio()); comp.setSize(w,h); cam.aspect = w/h; cam.fov = w<h?84:68; cam.updateProjectionMatrix(); };
const obs = new ResizeObserver(tam); obs.observe(box); tam();
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const o = new T.Object3D(); let ant = performance.now(), cuadro = 0, visible = true;
const ojo = new IntersectionObserver(e => visible = e[0].isIntersecting); ojo.observe(box);
const pinta = dt => {
  if(!quieto) s += dt;
  if(ruta!==null){ ruta += dt/30; enRuta(Math.min(1,ruta)); if(ruta>=1) parar(); }
  else if(viaje){ viaje.t += dt/viaje.s; const k = sua(Math.min(1,viaje.t)); for(const i in viaje.a) est[i] = viaje.de[i]+(viaje.a[i]-viaje.de[i])*k; if(viaje.t>=1) viaje = null; }
  const av = (te.KeyW||te.ArrowUp?1:0)-(te.KeyS||te.ArrowDown?1:0), la = (te.KeyD?1:0)-(te.KeyA?1:0); est.yaw += ((te.ArrowLeft?1:0)-(te.ArrowRight?1:0))*1.5*dt;
  if(av||la){ viaje = null; if(ruta!==null) parar(); if(est.y>2||!libre(est.x,est.z)){ est.y = 1.65; est.x = 0; est.z = 3.8; } const v = 2.2*dt, dx = (-Math.sin(est.yaw)*av+Math.cos(est.yaw)*la)*v, dz = (-Math.cos(est.yaw)*av-Math.sin(est.yaw)*la)*v; if(libre(est.x+dx,est.z)) est.x += dx; if(libre(est.x,est.z+dz)) est.z += dz; }
  dj.visible = Math.hypot(est.x-.35,est.z+8.1)>1.2;
  cam.position.set(est.x,est.y,est.z); cam.rotation.set(est.pit,est.yaw,0);
  const pu = s*Math.PI*94/60;
  ps.forEach(([x,z,f,e],i) => { const b = Math.abs(Math.sin(pu+f*.15))*.05, d = Math.hypot(x-est.x,z-est.z)<.9?0:e; o.position.set(x,b,z); o.rotation.set(0,Math.PI+Math.sin(f)*.6,Math.sin(pu+f)*.06); o.scale.setScalar(d); o.updateMatrix(); for(const m of [cu,pi,ca,pe]) m.setMatrixAt(i,o.matrix); });
  for(const m of [cu,pi,ca,pe]) m.instanceMatrix.needsUpdate = true;
  bolas.forEach((b,i) => b.rotation.y = s*(.3+i*.05)); haz.forEach((h,i) => h.rotation.set(Math.cos(s*.5+i*2)*.3,0,Math.sin(s*.7+i)*.45+(i%2?-.35:.35)));
  matLed.color.setHSL((.86+Math.sin(s*.25)*.12)%1,1,.6).multiplyScalar(1.5); pts[0].intensity = 55+Math.sin(s*1.5)*15; pts[1].intensity = 55+Math.cos(s*1.3)*15;
  if(deco.visible&&cuadro++%4===0){ dibCas(s); dibEq(s); }
  comp.render();
};
R.setAnimationLoop(n => { const dt = Math.min(.05,(n-ant)/1000); ant = n; if(visible) pinta(dt); });
$('carga').remove();
// para sacar fotos desde fuera
window.sala = {foto:(n,d=true,g=true) => { parar(); viaje = null; const [x,z,a,p,y=1.65] = paradas[n]; Object.assign(est,{x,z,yaw:a,pit:p,y}); conDeco(d); gente.visible = g; pinta(.016); return R.info.render.triangles; }, tour:k => { parar(); viaje = null; enRuta(k); pinta(.016); }};
