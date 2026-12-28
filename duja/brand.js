/* دُجى: interactive sections. Pure DOM, no shop logic. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FRAG = `precision highp float;uniform vec2 r,l;uniform float t;
float h(vec2 p){float w=p.x*9.+.55*sin(p.y*1.7+p.x*4.)+.35*sin(p.x*5.3+t*.22)+.12*sin(p.y*3.1-t*.3);
 float a=.5+.5*sin(w);float b=.5+.5*sin(w*2.37+1.3+p.y*.8);return pow(a,.62)*.72+pow(b,1.4)*.2+.05*sin(w*5.1+p.y*2.);}
float n(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/r;float as=r.x/r.y;vec2 p=vec2(u.x*as,u.y);vec2 e=vec2(.004,0.);
 float c=h(p),dx=(h(p+e.xy)-h(p-e.xy))/.008,dy=(h(p+e.yx)-h(p-e.yx))/.008;
 vec3 N=normalize(vec3(-dx*.17,-dy*.17,1.));vec3 L=vec3(l.x*as,l.y,.34)-vec3(p,c*.08);float d=length(L);L/=d;
 float di=max(dot(N,L),0.),f=1./(1.+d*d*5.2);float sh=pow(1.-abs(N.z),1.6);
 vec3 wine=vec3(.37,.082,.145),lamp=vec3(1.,.84,.72);
 vec3 col=wine*(.075+.16*c)+wine*lamp*di*f*1.65+vec3(.62,.27,.27)*sh*f*.32;
 col*=.42+.58*smoothstep(0.,.55,c);col+=(n(gl_FragCoord.xy)-.5)*.014;gl_FragColor=vec4(col,1.);}`;

function drape(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(p, n), r = U('r'), l = U('l'), t = U('t');
  return (x, y, s) => {
    const k = Math.min(1, 900 / canvas.clientWidth), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h) }
    gl.uniform2f(r, w, h); gl.uniform2f(l, x, 1 - y); gl.uniform1f(t, s); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/* The lantern: one light position drives the curtain shader and the mask on the lit photo */
export function initLantern(root) {
  const canvas = root.querySelector('canvas'), fig = root.querySelector('.dj-fig'), lamp = root.querySelector('.dj-lamp');
  const paint = canvas && drape(canvas); let x = .34, y = .5, tx = x, ty = y, idle = true, raf = 0, seen = false, paused = false, on = false, last = 0;
  const place = s => {
    paint?.(x, y, s); const R = root.getBoundingClientRect(), F = fig.getBoundingClientRect();
    fig.style.setProperty('--lx', x * R.width + R.left - F.left + 'px'); fig.style.setProperty('--ly', y * R.height + R.top - F.top + 'px');
    lamp.style.transform = `translate(${x * R.width}px,${y * R.height}px)`;
  };
  const loop = ms => {
    raf = on ? requestAnimationFrame(loop) : 0; if (ms - last < 15) return; last = ms; const s = ms / 1000;
    if (idle) { const F = fig.getBoundingClientRect(), R = root.getBoundingClientRect(); const cx = (F.left + F.width / 2 - R.left) / R.width, cy = (F.top - R.top + Math.min(F.height, R.height) * .47) / R.height; tx = cx + Math.sin(s * .55) * F.width / R.width * .48; ty = cy + Math.sin(s * .8) * .2 }
    x += (tx - x) * .07; y += (ty - y) * .07; place(s);
  };
  const move = e => { const R = root.getBoundingClientRect(); idle = false; tx = (e.clientX - R.left) / R.width; ty = (e.clientY - R.top) / R.height };
  const leave = () => idle = true;
  if (calm.matches) { root.classList.add('is-lit'); x = .36; y = .4; place(0); const ro = new ResizeObserver(() => place(0)); ro.observe(root); return () => ro.disconnect() }
  root.addEventListener('pointermove', move); root.addEventListener('pointerleave', leave);
  const sync = () => { on = seen && !paused; if (on && !raf) raf = requestAnimationFrame(loop) };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync() }); io.observe(root);
  const msg = e => { if (e.data === 'store:hide' || e.data === 'store:show') { paused = e.data === 'store:hide'; sync() } }; addEventListener('message', msg);
  return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); removeEventListener('message', msg) };
}

/* Height in cm to abaya length. Rule: height minus shoulder and heel (about 24 cm), in inches, nearest even size */
export const abayaLength = cm => Math.min(60, Math.max(50, Math.round((cm - 24) / 2.54 / 2) * 2));
export function initLength(root) {
  const range = root.querySelector('input'), set = () => {
    const v = +range.value, L = abayaLength(v); root.style.setProperty('--grow', (v - 145) / 40);
    root.querySelector('[data-cm]').textContent = v; root.querySelector('[data-len]').textContent = L;
    root.querySelectorAll('[data-n]').forEach(n => n.classList.toggle('on', +n.dataset.n === L));
    root.dispatchEvent(new CustomEvent('length', { detail: L, bubbles: true }));
  };
  range.addEventListener('input', set); set();
}
export function initDuja(root = document) {
  const off = [...root.querySelectorAll('.dj-hero')].map(initLantern);
  root.querySelectorAll('.dj-length').forEach(initLength); return off;
}
