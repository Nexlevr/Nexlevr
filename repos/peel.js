// Vinyl stickers in WebGL: they curl, lift, bend and cast shadows. No libraries.
// The page decides where each sticker goes (see sheet.js). This file only draws them.
const GRID = 26, PAD = .09, FAR = 1700; // PAD: clear border round each picture, so soft shadows have room. FAR: camera distance in px.

const VERT = `#version 300 es
precision highp float;
in vec2 a; uniform vec2 uSize, uRes, uEye, uBend; uniform vec4 uPos, uPeel; uniform float uMode;
out vec2 vUv; out float vTh, vD, vZ; out vec3 vN;
const float PI = 3.14159265;
void main() {
  vUv = a + .5; vec2 p = a * uSize, dir = uPeel.xy; float R = max(uPeel.w, .001), d = dot(p, dir) - uPeel.z, th = max(d, 0.) / R, z = 0.; vec3 n = vec3(0., 0., 1.);
  if (d > 0.) { // past the fold: round a cylinder, then flat on top
    if (th < PI) { p += dir * (sin(th) * R - d); z = R * (1. - cos(th)); n = vec3(-dir * sin(th), cos(th)); }
    else { p += dir * (PI * R - 2. * d); z = 2. * R; n = vec3(0., 0., -1.); } }
  float b = max(0., dot(a, uBend)); z += b * b * uSize.x * .9; n.xy -= uBend * b * .9; n = normalize(n);
  float c = cos(uPos.w), s = sin(uPos.w); mat2 r = mat2(c, s, -s, c); p = r * p; n.xy = r * n.xy; z += uPos.z;
  vec2 q = uPos.xy + p; float k = FAR / (FAR - min(z, FAR * .7));
  if (uMode > 1.5) { q += vec2(.26, .5) * z + vec2(1., 2.5); k = 1.; }
  q = uEye + (q - uEye) * k; gl_Position = vec4(q.x / uRes.x * 2. - 1., 1. - q.y / uRes.y * 2., 0., 1.);
  vTh = th; vD = d / R; vZ = z; vN = n;
}`.replace(/FAR/g, FAR.toFixed(1));

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; in float vTh, vD, vZ; in vec3 vN; out vec4 o;
uniform sampler2D uTex; uniform float uMode, uAlpha, uGloss, uLen, uCut; uniform vec2 uSheen; uniform vec3 uTone;
void main() {
  if (gl_FragCoord.y < uCut) discard;
  vec3 N = normalize(vN), L = vec3(-.38, -.51, .77);
  if (uMode > 2.5) { o = vec4(uTone, 1.) * texture(uTex, vUv).a * uAlpha; return; }           // the gap a sticker leaves
  if (uMode > 1.5) { float soft = 1. + vZ * .11; float s = textureLod(uTex, vUv, log2(1. + soft)).a * .42 / (1. + vZ * .007); o = vec4(.06, .015, .01, 1.) * s * uAlpha; return; } // shadow
  vec4 c = texture(uTex, vUv);
  if (uMode > .5) { // the underside: bare paper
    if (vTh < 1.5708) discard; float lit = .74 + .26 * smoothstep(1.5708, 3.0, vTh); vec3 p = vec3(.965, .935, .875) * lit; p -= .035 * smoothstep(.42, .5, abs(fract((vUv.x + vUv.y) * 9.) - .5)); o = vec4(p, 1.) * c.a * uAlpha; return; }
  if (vTh >= 1.5708) discard;
  float lit = .42 + .755 * max(dot(N, L), 0.); c.rgb *= lit; c.rgb *= 1. - .34 * uLen * smoothstep(-3.2, 0., vD) * step(vD, 0.);
  vec3 H = normalize(L + vec3(0., 0., 1.)); float spec = pow(max(dot(N, H), 0.), 34.) * .5 * smoothstep(.0, .35, 1. - N.z);
  float g = dot(vUv - .5, vec2(.83, .55)) - uSheen.x; spec += uGloss * (.17 * exp(-g * g * 90.) + .08 * exp(-(g - .17) * (g - .17) * 900.));
  c.rgb += spec * c.a; o = c * uAlpha;
}`;

export class Peel {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance'}); if (!gl) throw Error('no webgl2');
    this.canvas = canvas; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
    this.u = {}; for (const k of ['uSize', 'uRes', 'uEye', 'uBend', 'uPos', 'uPeel', 'uMode', 'uTex', 'uAlpha', 'uGloss', 'uLen', 'uCut', 'uSheen', 'uTone']) this.u[k] = gl.getUniformLocation(p, k);
    const v = [], ix = []; for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) v.push(x / GRID - .5, y / GRID - .5); for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const i = y * (GRID + 1) + x; ix.push(i, i + 1, i + GRID + 1, i + 1, i + GRID + 2, i + GRID + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); this.n = ix.length;
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  }
  size(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; const c = this.canvas; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; this.gl.viewport(0, 0, c.width, c.height); }
  // Turns a loaded picture into a texture, plus a small map of where it is solid (for the mouse and for finding its edge).
  load(img, max) {
    const gl = this.gl, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), iw = Math.round(img.naturalWidth * k), ih = Math.round(img.naturalHeight * k), px = Math.round(Math.max(iw, ih) * PAD), c = document.createElement('canvas'); c.width = iw + px * 2; c.height = ih + px * 2; c.getContext('2d').drawImage(img, px, px, iw, ih);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const M = 40, m = document.createElement('canvas'); m.width = m.height = M; const g = m.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0, M, M); const d = g.getImageData(0, 0, M, M).data, solid = new Uint8Array(M * M); for (let i = 0; i < M * M; i++) solid[i] = d[i * 4 + 3] > 90 ? 1 : 0;
    const ar = iw / ih, reach = (dx, dy) => { let best = -9; for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) if (solid[y * M + x]) best = Math.max(best, ((x + .5) / M - .5) * dx + ((y + .5) / M - .5) / ar * dy); return best; }; // how far the picture goes in a direction, as a share of its width
    return {t, ar, kx: c.width / iw, ky: c.height / ih, solid: (x, y) => x > -.5 && x < .5 && y > -.5 && y < .5 && !!solid[Math.floor((y + .5) * M) * M + Math.floor((x + .5) * M)], reach};
  }
  begin(eyeX, eyeY) { const {gl, u} = this; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(u.uRes, this.w, this.h); gl.uniform2f(u.uEye, eyeX, eyeY); this.cut(0); }
  cut(px) { this.gl.uniform1f(this.u.uCut, px * this.dpr); } // nothing is drawn in the lowest px pixels
  // s: x, y (centre), w (width of the picture), rot, z (lift), dir [x, y], peel (px pulled back), bend [x, y], alpha, gloss, sheen
  draw(tx, s) {
    const {gl, u} = this, h = s.w / tx.ar; gl.bindTexture(gl.TEXTURE_2D, tx.t); gl.uniform2f(u.uSize, s.w * tx.kx, h * tx.ky); gl.uniform4f(u.uPos, s.x, s.y, s.z, s.rot); gl.uniform2f(u.uBend, s.bend[0], s.bend[1]); gl.uniform1f(u.uAlpha, s.alpha); gl.uniform1f(u.uGloss, s.gloss); gl.uniform2f(u.uSheen, s.sheen, 0);
    const on = s.peel > .5, R = Math.max(4, Math.min(s.peel * .3, s.w * .13)); gl.uniform4f(u.uPeel, s.dir[0], s.dir[1], on ? tx.reach(s.dir[0], s.dir[1]) * s.w - s.peel : 1e6, R); gl.uniform1f(u.uLen, Math.min(1, s.peel / (s.w * .12)));
    for (const mode of on ? [2, 0, 1] : [2, 0]) { gl.uniform1f(u.uMode, mode); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0); }
  }
  gap(tx, s, tone, alpha) { const {gl, u} = this; gl.bindTexture(gl.TEXTURE_2D, tx.t); gl.uniform2f(u.uSize, s.w * tx.kx, s.w / tx.ar * tx.ky); gl.uniform4f(u.uPos, s.x, s.y, 0, s.rot); gl.uniform4f(u.uPeel, 1, 0, 1e6, 4); gl.uniform2f(u.uBend, 0, 0); gl.uniform3f(u.uTone, ...tone); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uMode, 3); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0); }
}
