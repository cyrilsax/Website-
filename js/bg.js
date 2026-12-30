/* =========================================================
   Fond animé : halo ambré qui monte du noir, avec un grain de pellicule.
   Dessiné en WebGL (un seul shader plein écran, rendu à basse résolution).
   Le halo suit la souris. Sans WebGL ou avec « réduire les animations » : image fixe / fond noir.
   ========================================================= */
(() => {
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) { canvas.remove(); return; }

  const vert = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  const frag = `
    precision mediump float;
    uniform vec2 uRes; uniform float uT; uniform vec2 uM;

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

      // halo principal : il suit la souris (position lissée calculée dans bg.js)
      vec2 c = vec2((uM.x - 0.5) * asp, uM.y);
      float d = length((p - c) * vec2(1.25, 1.5));
      float b = pow(smoothstep(1.0, 0.0, d + (n - 0.5) * 0.7), 1.5);

      // petit halo secondaire en haut à droite
      vec2 c2 = vec2(-0.40 * asp, 0.05 + 0.06 * sin(uT * 0.2));
      float b2 = pow(smoothstep(0.75, 0.0, length((p - c2) * vec2(1.0, 1.2)) + (n - 0.5) * 0.5), 2.2) * 0.32;

      float I = b + b2;
      vec3 base = vec3(0.043, 0.039, 0.035);
      vec3 deep = vec3(0.32, 0.12, 0.03);
      vec3 mid  = vec3(0.80, 0.50, 0.16);
      vec3 hot  = vec3(1.00, 0.82, 0.50);
      vec3 col = mix(base, deep, smoothstep(0.0, 0.35, I));
      col = mix(col, mid, smoothstep(0.3, 0.85, I));
      col = mix(col, hot, smoothstep(0.85, 1.3, I) * 0.5);
      col *= 0.62; // reste assez sombre pour garder le texte lisible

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
  const uRes = gl.getUniformLocation(prog, "uRes"), uT = gl.getUniformLocation(prog, "uT"), uM = gl.getUniformLocation(prog, "uM");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scale = () => Math.min(window.devicePixelRatio || 1, 1) * 0.75; // basse résolution : suffisant pour un halo + grain
  const resize = () => {
    canvas.width = Math.max(2, Math.round(window.innerWidth * scale()));
    canvas.height = Math.max(2, Math.round(window.innerHeight * scale()));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  // Position du halo : suit la souris avec un léger retard ; sans souris, il flotte doucement en bas de l'écran
  const rest = { x: 0.5, y: 0.0 };
  const target = { ...rest }, pos = { ...rest };
  let pointer = false;
  window.addEventListener("pointermove", (e) => {
    pointer = true;
    target.x = e.clientX / window.innerWidth;
    target.y = 1 - e.clientY / window.innerHeight;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { pointer = false; });
  let prev = 0;
  const draw = (time) => {
    const dt = Math.min(0.1, Math.max(0, time - prev)); prev = time;
    if (!pointer) { target.x = rest.x + 0.12 * Math.sin(time * 0.2); target.y = rest.y + 0.03 * Math.cos(time * 0.17); }
    const k = 1 - Math.exp(-dt * 4.5); // lissage
    pos.x += (target.x - pos.x) * k;
    pos.y += (target.y - pos.y) * k;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uT, time);
    gl.uniform2f(uM, pos.x, pos.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  resize();
  window.addEventListener("resize", () => { resize(); draw(performance.now() / 1000); });
  canvas.classList.add("is-on");

  if (reduced) { draw(8); return; }

  let last = 0;
  const loop = (now) => {
    if (!document.hidden && now - last > 22) { last = now; draw(now / 1000); } // ~45 images/s, fluide sous la souris
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
