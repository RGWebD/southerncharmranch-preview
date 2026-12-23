/* White linen drapes, drawn live so they stay sharp on any screen.
   Drapes(canvas, options) -> {open, name, size, start, stop, draw} */
window.Drapes = function (cv, o) {
  const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return null;
  const COMMON = `precision highp float;
uniform vec4 R;/*w,h,tie y,time*/uniform vec4 G;/*top,tie,tail widths, folds*/uniform vec3 M;/*open,side,hem y*/uniform vec4 P;/*pointer x,y,push x,strength*/
const float T=6.28318;
float width(float v){float vt=R.z/M.z,c=R.x*.5+10.;float a=v<vt?mix(G.x,G.y,pow(clamp(v/vt,1e-4,1.),1.75)):mix(G.y,G.z,1.-pow(clamp(1.-(v-vt)/(1.-vt),1e-4,1.),2.6));
 float lag=v<vt?.62*pow(max((vt-v)/vt,1e-4),1.3):.30*pow(max((v-vt)/(1.-vt),1e-4),1.6);float k=clamp(M.x*1.62-lag,0.,1.);k=k*k*(3.-2.*k);return mix(c,a,k);}
vec3 cloth(vec2 q){float u=q.x,v=q.y,w=width(v),lam=w/G.w,L=(R.x*.5+10.)/G.w*1.10,gat=clamp(1.-w/(R.x*.5+10.),0.,1.);
 float slack=clamp((w-G.y)/(R.x*.25),0.,1.),br=sin(R.w*.55+v*3.6+M.y*1.3)*.6+sin(R.w*.93+v*6.+u*2.)*.4;
 float th=T*(G.w*u+.34*sin(u*8.3+M.y*2.)+.2*sin(u*17.+1.)+slack*(.10*sin(v*3.1+u*6.)+.05*br));
 float a=min(sqrt(max(L*lam-lam*lam,lam*lam*.02))/3.1416,lam*1.4)*mix(.72,1.,smoothstep(0.,.2,gat));
 float z=a*(sin(th)+.22*sin(2.*th+.8)+.12*sin(.5*th+v*2.));
 float x=u*(w+16.)-16.+lam*mix(.03,.14,smoothstep(0.,.25,gat))*sin(2.*th)+slack*br*7.*v*u;
 float y=v*M.z-10.+u*(R.x*.5-w)*-.05*smoothstep(R.z/M.z,1.,v)+smoothstep(.55,1.,v)*z*.2;
 float sx=M.y>0.?x:R.x-x;vec2 d=vec2(sx,y)-P.xy;float f=exp(-dot(d,d)/26000.)*P.w;sx+=P.z*f*smoothstep(0.,.35,u);z+=26.*f;
 return vec3(sx,y,z);}`;
  const VS = COMMON + `attribute vec2 q;varying vec2 uv;void main(){uv=q;vec3 p=cloth(q);gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,-p.z/900.,1.);}`;
  const FS = COMMON + `varying vec2 uv;uniform sampler2D N;uniform vec4 K;/*name shown,name fade,dpr,back light*/uniform vec3 S;/*sun colour*/
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 p=cloth(uv);float e=.0016;vec3 du=cloth(uv+vec2(e,0.))-p,dv=cloth(uv+vec2(0.,.004))-p;vec3 nn=normalize(cross(du,dv))*M.y;if(nn.z<0.)nn=-nn;
 float vt=R.z/M.z,w=width(uv.y),fx=uv.x*(R.x*.5+10.);vec2 fab=vec2(fx,uv.y*M.z);
 float th=max(nn.z,.22),valley=clamp(p.z/(w/G.w*.62)*.5+.5,0.,1.);
 float key=clamp(dot(nn,normalize(vec3(-.45,-.42,.8))),0.,1.),fill=clamp(dot(nn,normalize(vec3(.8,.1,.55))),0.,1.);
 float thin=pow(th,.85);float weave=(n(fab*vec2(1.5,.07)+7.)+n(fab*vec2(.07,1.5)))*.5-.5;
 vec3 lin=vec3(1.,.982,.95);
 vec2 sp=(p.xy-vec2(R.x*.16,R.z*.95))/vec2(R.x*.62,R.z*1.1);float glow=exp(-dot(sp,sp));
 vec3 c=lin*(vec3(.40,.405,.43)+key*vec3(.47,.455,.435)+fill*vec3(.09,.08,.07));
 c+=S*thin*K.w*(.35+.95*glow);
 c*=mix(vec3(.72,.68,.66),vec3(1.03),smoothstep(0.,.66,valley));c*=1.+weave*.06;
 float hem=smoothstep(.0,.0012,1.-uv.y)*(1.-smoothstep(.028,.0288,1.-uv.y));c*=1.-.05*hem;c*=1.-.16*(1.-smoothstep(0.,1.2,abs((1.-uv.y)*M.z-.028*M.z)));
 float edge=(1.-uv.x)*(R.x*.5+10.);c*=1.-.05*step(edge,11.);c*=1.-.13*(1.-smoothstep(0.,1.,abs(edge-11.)));
 float td=(p.y-R.z)/15.;float tie=clamp(M.x*2.-1.,0.,1.);c*=1.-tie*.42*exp(-td*td*.35);
 c*=mix(1.,.86,smoothstep(.3,0.,uv.x)*.6);c*=mix(.93,1.,smoothstep(0.,70.,p.y));
 if(K.y>.001){vec2 t=vec2(M.y>0.?fx:R.x-fx,fab.y-10.)/R.xy;float a=texture2D(N,t).a;float b=texture2D(N,t+vec2(1.1,1.3)/R.xy).a,b2=texture2D(N,t-vec2(1.1,1.3)/R.xy).a,sh=texture2D(N,t-vec2(1.,3.)/R.xy).a;
  float on=smoothstep(0.,.05,K.x*1.1-t.x);float stitch=.5+.5*sin((fab.x*.55+fab.y*1.0)*2.3);
  vec3 g=vec3(.655,.425,.20)*(.62+.62*key+.34*(b2-b)+.10*stitch)*mix(.8,1.03,smoothstep(0.,.62,valley));
  c*=1.-.20*sh*(1.-a)*on*K.y;c=mix(c,g,a*on*K.y);}
 float al=mix(1.,.955,clamp(M.x*1.4-.3,0.,1.)*thin);gl_FragColor=vec4(min(c,1.)*al,al);}`;
  const BV = COMMON + `attribute vec2 q;varying vec2 uv;void main(){uv=q;float w=width(R.z/M.z)+8.;float x=-14.+q.x*(w+14.);float y=R.z-8.+16.*sin(q.x*2.1)+(q.y-.5)*mix(15.,24.,sin(q.x*3.1416));float sx=M.y>0.?x:R.x-x;gl_Position=vec4(sx/R.x*2.-1.,1.-y/R.y*2.,-.9,1.);}`;
  const BF = `precision highp float;varying vec2 uv;uniform vec3 M;uniform vec3 S;void main(){float y=uv.y*2.-1.,r=sqrt(max(0.,1.-y*y*.9));float f=.5+.5*sin(uv.x*46.+uv.y*7.);vec3 c=vec3(1.,.975,.935)*(.46+.5*r*(uv.y<.5?1.:.82)+.08*f)+S*.10;c*=mix(.72,1.,smoothstep(0.,.25,uv.x))*mix(.7,1.,smoothstep(1.,.86,uv.x));float a=smoothstep(.12,.4,M.x);gl_FragColor=vec4(min(c,1.)*a,a);}`;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); const U = {}; for (const k of ['R', 'G', 'M', 'P', 'N', 'K', 'S']) U[k] = gl.getUniformLocation(p, k); return { p, U }; };
  const grid = (nx, ny) => { const a = [], i = []; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) a.push(x / nx, y / ny); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const k = y * (nx + 1) + x; i.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(i), gl.STATIC_DRAW); return { b, e, n: i.length }; };
  let A, B; try { A = prog(VS, FS); B = prog(BV, BF); } catch (e) { console.warn(e); return null; }
  const big = grid(200, 120), band = grid(40, 6), tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  const s = { q: 1, open: 0, shown: 0, fade: 1, time: 0, back: .2, sun: [1, .80, .52], w: 0, h: 0, px: -999, py: -999, push: 0, str: 0,
    size() { const r = cv.getBoundingClientRect(), d = Math.min(Math.max(devicePixelRatio || 1, 1.5), 2, Math.sqrt(5e6 / (r.width * r.height))) * s.q; s.w = r.width; s.h = r.height; const W = Math.round(r.width * d), H = Math.round(r.height * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); s.dpr = d; s.shape = o.shape(r.width, r.height); },
    name(draw) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.scale(s.dpr, s.dpr); draw(x, s.w, s.h); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); },
    draw() { const { w, h, shape: g } = s; gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const [pr, m] of [[A, big], [B, band]]) { if (pr === B && s.open < .12) continue; const U = pr.U; gl.useProgram(pr.p); gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.e); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform4f(U.R, w, h, g.tieY, s.time); gl.uniform4f(U.G, g.top, g.tie, g.tail, g.folds); gl.uniform4f(U.P, s.px, s.py, s.push, s.str); gl.uniform1i(U.N, 0); gl.uniform4f(U.K, s.shown, s.fade, s.dpr, s.back); gl.uniform3fv(U.S, s.sun);
        for (const side of [1, -1]) { gl.uniform3f(U.M, s.open, side, g.hem); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); } } } };
  s.size(); return s;
};
