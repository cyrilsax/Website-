/* =========================================================
   Fond animé : halo ambré qui monte du noir, avec un grain de pellicule.
   Dessiné en WebGL (un seul shader plein écran, rendu à basse résolution).
   Sans WebGL ou avec « réduire les animations », image fixe / dégradé CSS.
   ========================================================= */
(() => {
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) { canvas.remove(); return; }

  const vert = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  const frag = `
    precision mediump float;
    uniform vec2 uRes; uniform float uT; uniform float uS;

    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.02; a *= 0.5; } return v; }

    void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      float asp = uRes.x / uRes.y;
      vec2 p = vec2((uv.x - 0.5) * asp, uv.y);
      float t = uT * 0.07;

      // matière qui ondule : le halo est déformé par un bruit lent
      vec2 q = vec2(fbm(p * 1.7 + vec2(0.0, t)), fbm(p * 1.7 + vec2(5.2, 1.3) - t));
      float n = fbm(p * 1.4 + q * 1.7 + vec2(t, 0.0));

      // halo principal, au bas de l'écran, qui remonte doucement quand on défile
      vec2 c = vec2(0.10 * sin(uT * 0.18), -0.14 + uS * 0.22);
      float d = length((p - c) * vec2(0.8, 1.3));
      float b = pow(smoothstep(1.05, 0.0, d + (n - 0.5) * 0.7), 1.6);

      // petit halo secondaire en haut à droite
      vec2 c2 = vec2(0.42 * asp, 0.98 - uS * 0.25);
      float b2 = pow(smoothstep(0.75, 0.0, length((p - c2) * vec2(1.0, 1.2)) + (n - 0.5) * 0.5), 2.2) * 0.32;

      float I = b + b2;
      vec3 base = vec3(0.043, 0.039, 0.035);
      vec3 deep = vec3(0.32, 0.12, 0.03);
      vec3 mid  = vec3(0.80, 0.50, 0.16);
      vec3 hot  = vec3(1.00, 0.82, 0.50);
      vec3 col = mix(base, deep, smoothstep(0.0, 0.35, I));
      col = mix(col, mid, smoothstep(0.3, 0.85, I));
      col = mix(col, hot, smoothstep(0.85, 1.3, I) * 0.5);
      col *= 0.58 * (1.0 - 0.4 * uS); // reste assez sombre pour garder le texte lisible

      // grain de pellicule, renouvelé 24 fois par seconde, plus marqué dans la lumière
      float g = hash(gl_FragCoord.xy + floor(uT * 24.0) * 17.3);
      col += (g - 0.5) * 0.17 * (0.35 + I);

      gl_FragColor = vec4(col, 1.0);
    }`;

  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = compile(gl.VERTEX_SHADER, vert), fs = compile(gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) { canvas.remove(); return; }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, "uRes"), uT = gl.getUniformLocation(prog, "uT"), uS = gl.getUniformLocation(prog, "uS");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scale = () => Math.min(window.devicePixelRatio || 1, 1) * 0.75; // basse résolution : suffisant pour un halo + grain
  const resize = () => {
    canvas.width = Math.max(2, Math.round(window.innerWidth * scale()));
    canvas.height = Math.max(2, Math.round(window.innerHeight * scale()));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const draw = (time) => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uT, time);
    gl.uniform1f(uS, Math.min(1, window.scrollY / max));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  resize();
  window.addEventListener("resize", () => { resize(); draw(performance.now() / 1000); });
  canvas.classList.add("is-on");

  if (reduced) { draw(8); window.addEventListener("scroll", () => draw(8), { passive: true }); return; }

  let last = 0;
  const loop = (now) => {
    if (!document.hidden && now - last > 33) { last = now; draw(now / 1000); } // ~30 images/s
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
