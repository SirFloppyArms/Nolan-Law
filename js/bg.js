/* Subtle full-viewport shader. One static frame when motion is reduced. */
(function () {
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return;

  const vs = `
    attribute vec2 a;
    void main() { gl_Position = vec4(a, 0.0, 1.0); }
  `;
  const fs = `
    precision mediump float;
    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_light;
    void main() {
      vec2 uv = gl_FragCoord.xy / u_res;
      vec2 p = uv - 0.5;
      p.x *= u_res.x / max(u_res.y, 1.0);
      float t = u_time;
      float w = sin(p.x * 2.4 + t) + cos(p.y * 2.1 - t * 0.8);
      w += sin((p.x * 1.4 + p.y) * 3.2 + t * 0.6) * 0.55;
      float band = smoothstep(-0.2, 1.1, w * 0.35 + 0.45);
      vec3 darkA = vec3(0.045, 0.042, 0.038);
      vec3 darkB = vec3(0.16, 0.07, 0.03);
      vec3 col = mix(darkA, darkB, band * 0.55);
      float streak = smoothstep(0.82, 1.0, sin(p.y * 10.0 + p.x * 3.0 + t * 1.4));
      col += vec3(1.0, 0.35, 0.12) * streak * 0.07;
      if (u_light > 0.5) {
        vec3 paper = vec3(0.955, 0.937, 0.90);
        vec3 warm = vec3(0.93, 0.82, 0.72);
        col = mix(paper, warm, band * 0.35);
        col += vec3(0.72, 0.28, 0.08) * streak * 0.05;
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function shader(type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    return sh;
  }
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "u_res");
  const uTime = gl.getUniformLocation(program, "u_time");
  const uLight = gl.getUniformLocation(program, "u_light");
  let light = document.documentElement.getAttribute("data-theme") === "light" ? 1 : 0;
  document.addEventListener("themechange", (event) => {
    light = event.detail === "light" ? 1 : 0;
    draw(performance.now());
  });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  let running = !reduce;
  let frame = 0;
  function draw(now) {
    resize();
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, reduce ? 0.8 : now * 0.00008);
    gl.uniform1f(uLight, light);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function loop(now) {
    if (!running) return;
    draw(now);
    frame = requestAnimationFrame(loop);
  }
  draw(0);
  if (running) frame = requestAnimationFrame(loop);

  document.addEventListener("visibilitychange", () => {
    if (reduce) return;
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      frame = requestAnimationFrame(loop);
    }
  });
  window.addEventListener("resize", () => draw(performance.now()), { passive: true });
})();
