/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  'use strict';

  const stage = document.querySelector('[data-hologram]');
  if (!stage) return;
  const canvas = stage.querySelector('[data-graph-canvas]');
  const ctx = canvas?.getContext('2d', { alpha: true });
  if (!ctx) return;

  // Use the same geodesic mesh for WebGL and for the immediate 2D preview.
  function geodesicMesh() {
    const golden = (1 + Math.sqrt(5)) / 2;
    const unit = ([x, y, z]) => {
      const length = Math.hypot(x, y, z);
      return [x / length, y / length, z / length];
    };
    const vertices = [
      [-1, golden, 0], [1, golden, 0], [-1, -golden, 0], [1, -golden, 0],
      [0, -1, golden], [0, 1, golden], [0, -1, -golden], [0, 1, -golden],
      [golden, 0, -1], [golden, 0, 1], [-golden, 0, -1], [-golden, 0, 1],
    ].map(unit);
    let faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];
    const midpoints = new Map();
    function midpoint(a, b) {
      const key = Math.min(a, b) + ':' + Math.max(a, b);
      if (!midpoints.has(key)) {
        const middle = vertices[a].map((n, axis) => (n + vertices[b][axis]) / 2);
        midpoints.set(key, vertices.push(unit(middle)) - 1);
      }
      return midpoints.get(key);
    }
    for (let level = 0; level < 2; level++) {
      faces = faces.flatMap(([a, b, c]) => {
        const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
        return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
      });
    }
    const unique = new Map();
    for (const [a, b, c] of faces) {
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        unique.set(Math.min(p, q) + ':' + Math.max(p, q), [p, q]);
      }
    }
    return { vertices, faces, edges: [...unique.values()] };
  }

  const mesh = geodesicMesh();
  const projected = mesh.vertices.map(() => ({ x: 0, y: 0, z: 0 }));
  const palette = Array.from({ length: 64 }, (_, i) => {
    const stops = [[34, 238, 246], [56, 189, 248], [129, 140, 248], [232, 121, 249], [52, 211, 153]];
    const t = (i / 63) * 4;
    const start = Math.min(3, Math.floor(t));
    return stops[start].map((v, k) => Math.round(v + (stops[start + 1][k] - v) * (t - start))).join(',');
  });
  const tint = x => palette[Math.max(0, Math.min(63, Math.round((x + 1) * 31.5)))];
  const rgba = (rgb, a) => 'rgba(' + rgb + ',' + a + ')';
  const twoPi = Math.PI * 2;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionToggle = document.querySelector('[data-motion-toggle]');
  const tagPositions = {
    React: [-1.29, 0.68], 'AI/ML': [-0.18, 1.12], 'UI/UX': [-1.43, -0.12],
    Python: [1.34, 0.3], SQL: [1.28, -0.62], 'Node.js': [0.33, -1.13],
  };
  const tags = [...stage.querySelectorAll('[data-skill]')].map((el, i) => ({
    el, location: tagPositions[el.dataset.skill], phase: i * 2.18,
  })).filter(tag => tag.location);
  const orbits = [
    { rx: 1.66, ry: 0.44, angle: -0.34, color: '34,211,238', opacity: 0.72 },
    { rx: 1.46, ry: 0.52, angle: 0.61, color: '232,121,249', opacity: 0.56 },
    { rx: 1.32, ry: 0.39, angle: -1.1, color: '129,140,248', opacity: 0.44 },
    { rx: 1.16, ry: 0.28, angle: 1.42, color: '52,211,153', opacity: 0.38 },
  ];
  let width = 0, height = 0, radius = 0, cx = 0, cy = 0, ratio = 1;
  let time = 0, previous = 0, frame = 0, visible = true;
  let paused = false;
  let pointerX = 0, pointerY = 0, tiltX = 0, tiltY = 0;
  let webgl = null;
  const atmosphere = document.createElement('canvas');

  function mist(context, x, y, size, color, strength) {
    const glow = context.createRadialGradient(x, y, 0, x, y, size);
    glow.addColorStop(0, rgba(color, strength));
    glow.addColorStop(0.42, rgba(color, strength * 0.44));
    glow.addColorStop(1, rgba(color, 0));
    context.fillStyle = glow;
    context.fillRect(x - size, y - size, size * 2, size * 2);
  }

  function paintAtmosphere() {
    atmosphere.width = canvas.width;
    atmosphere.height = canvas.height;
    const bg = atmosphere.getContext('2d');
    bg.scale(ratio, ratio);
    mist(bg, cx - radius * 0.55, cy + radius * 0.11, radius * 1.36, '16,185,231', 0.18);
    mist(bg, cx + radius * 0.48, cy - radius * 0.02, radius * 1.46, '104,65,244', 0.24);
    // Short sections of bright limb give the shell depth without lighting
    // its entire outline equally. Cache their falloff instead of blurring frames.
    for (const [angle, color] of [[2.92, '64,233,255'], [-0.55, '165,108,255']]) {
      for (let i = -4; i <= 4; i++) {
        const arc = angle + i * 0.14;
        mist(bg, cx + Math.cos(arc) * radius * 0.96, cy + Math.sin(arc) * radius * 0.96,
          radius * 0.29, color, 0.13 - Math.abs(i) * 0.015);
      }
    }
    // A deterministic star field stays stationary behind the rotating mesh.
    let seed = 93;
    function random() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < 250; i++) {
      const x = random() * width, y = random() * height;
      const fade = Math.max(0, 1 - Math.hypot((x - cx) / (width * 0.58), (y - cy) / (height * 0.62)) ** 2);
      const dot = random() * 0.8 + 0.3;
      bg.fillStyle = rgba(tint((x - cx) / radius), (0.12 + random() * 0.65) * fade);
      bg.beginPath();
      bg.arc(x, y, dot, 0, twoPi);
      bg.fill();
      if (i % 21 === 0) {
        bg.fillRect(x - 2.4, y - 0.28, 4.8, 0.56);
        bg.fillRect(x - 0.28, y - 2.4, 0.56, 4.8);
      }
    }
    // Transmitted color and backlighting are visible through both renderers.
    const shell = bg.createRadialGradient(cx, cy, 0, cx, cy, radius);
    shell.addColorStop(0, 'rgba(28,36,84,0.54)');
    shell.addColorStop(0.78, 'rgba(32,43,102,0.42)');
    shell.addColorStop(0.96, 'rgba(87,109,219,0.21)');
    shell.addColorStop(1, 'rgba(80,127,244,0.03)');
    bg.fillStyle = shell;
    bg.beginPath();
    bg.arc(cx, cy, radius, 0, twoPi);
    bg.fill();
    bg.save();
    bg.clip();
    mist(bg, cx - radius * 0.31, cy - radius * 0.17, radius * 0.66, '64,118,223', 0.17);
    for (let i = 0; i < 660; i++) {
      const angle = random() * twoPi;
      // Perspective concentrates dust toward the silhouette of a spherical shell.
      const z = random();
      const distance = Math.sqrt(1 - z * z) * radius;
      const x = Math.cos(angle) * distance, y = Math.sin(angle) * distance;
      const sparkle = random();
      bg.fillStyle = rgba(tint(x / radius), (0.1 + sparkle * 0.42) * (1 - z * 0.58));
      const size = 0.4 + sparkle * 0.7;
      bg.fillRect(cx + x, cy + y, size, size);
    }
    bg.restore();
  }

  function layout() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    radius = Math.min(width * 0.267, height * 0.335);
    cx = width * 0.51;
    cy = height * 0.47;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintAtmosphere();
    webgl?.resize();
    positionTags();
    requestFrame();
  }

  function positionTags() {
    for (const { el, location: [x, y] } of tags) {
      el.style.left = ((cx + x * radius) / width * 100).toFixed(2) + '%';
      el.style.top = ((cy - y * radius) / height * 100).toFixed(2) + '%';
    }
  }

  function rotate(yaw, pitch) {
    const s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    mesh.vertices.forEach(([x, y, z], i) => {
      const h = -s * x + c * z;
      const p = projected[i];
      p.x = c * x + s * z;
      p.y = cp * y - sp * h;
      p.z = sp * y + cp * h;
    });
  }

  function point(x, y, size, color, alpha, spark = false) {
    ctx.fillStyle = rgba(color, alpha * 0.16);
    ctx.beginPath();
    ctx.arc(x, y, size * 2.65, 0, twoPi);
    ctx.fill();
    ctx.fillStyle = rgba(color, alpha);
    ctx.beginPath();
    ctx.arc(x, y, size, 0, twoPi);
    ctx.fill();
    if (spark) {
      ctx.fillStyle = rgba('219,248,255', alpha * 0.8);
      ctx.fillRect(x - size * 3, y - 0.34, size * 6, 0.68);
      ctx.fillRect(x - 0.34, y - size * 3, 0.68, size * 6);
    }
  }

  function drawMesh() {
    for (let i = 0; i < mesh.faces.length; i++) {
      const face = mesh.faces[i];
      const a = projected[face[0]], b = projected[face[1]], c = projected[face[2]];
      const depth = (a.z + b.z + c.z) / 3;
      if (depth < 0) continue;
      const facet = (Math.sin(i * 85.31) + 1) * 0.5;
      ctx.fillStyle = rgba(tint(a.x), 0.02 + facet * 0.135 + (1 - depth) ** 2 * 0.16);
      ctx.beginPath();
      ctx.moveTo(cx + a.x * radius, cy - a.y * radius);
      ctx.lineTo(cx + b.x * radius, cy - b.y * radius);
      ctx.lineTo(cx + c.x * radius, cy - c.y * radius);
      ctx.closePath();
      ctx.fill();
    }
    ctx.lineWidth = Math.max(0.65, radius / 162);
    for (const [i, j] of mesh.edges) {
      const a = projected[i], b = projected[j];
      const z = (a.z + b.z) * 0.5;
      const intensity = z < 0 ? 0.09 : 0.55 + (1 - z) * 0.31;
      ctx.strokeStyle = rgba(tint((a.x + b.x) / 2), intensity);
      ctx.beginPath();
      ctx.moveTo(cx + a.x * radius, cy - a.y * radius);
      ctx.lineTo(cx + b.x * radius, cy - b.y * radius);
      ctx.stroke();
    }
    projected.forEach((p, i) => {
      if (p.z < -0.12) return;
      const large = i % 7 === 0;
      const pulse = 0.88 + 0.12 * Math.sin(time * 1.5 + i);
      point(cx + p.x * radius, cy - p.y * radius, (large ? 2.1 : 1.15) * Math.min(1.15, Math.max(0.75, radius / 145)), large ? '191,235,255' : tint(p.x), pulse, large);
    });
  }

  function drawOrbits(front) {
    orbits.forEach((orbit, i) => {
      const angle = orbit.angle + tiltX * 0.025;
      const rx = orbit.rx * radius;
      const ry = (orbit.ry + tiltY * 0.04) * radius;
      ctx.strokeStyle = rgba(orbit.color, orbit.opacity * (front ? 0.86 : 0.48));
      ctx.lineWidth = front ? 0.95 : 0.65;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, angle, front ? 0 : Math.PI, front ? Math.PI : twoPi);
      ctx.stroke();
      if (i === 0 && !front) {
        ctx.setLineDash([1, 6]);
        ctx.strokeStyle = rgba(orbit.color, 0.26);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 4, ry + 4, angle, 0, twoPi);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const phase = (time * (0.11 + i * 0.013) + 0.6 + i * 2.92) % twoPi;
      if ((phase < Math.PI) !== front) return;
      const x = rx * Math.cos(phase), y = ry * Math.sin(phase);
      point(cx + x * Math.cos(angle) - y * Math.sin(angle), cy + x * Math.sin(angle) + y * Math.cos(angle), 2.15, orbit.color, 1, true);
    });
  }

  function drawSignals() {
    const sigColors = ['34,211,238', '232,121,249', '52,211,153', '129,140,248'];
    for (let i = 0; i < 18; i++) {
      const [a, b] = mesh.edges[(i * 37 + 5) % mesh.edges.length];
      const start = projected[a], end = projected[b];
      if (start.z < 0 && end.z < 0) continue;
      const t = (time * 0.42 + i * 0.217) % 1;
      const dx = end.x - start.x, dy = end.y - start.y;
      const x = cx + (start.x + dx * t) * radius, y = cy - (start.y + dy * t) * radius;
      ctx.strokeStyle = rgba(sigColors[i % sigColors.length], Math.sin(t * Math.PI) * 0.92);
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(x - dx * Math.min(0.28, t) * radius, y + dy * Math.min(0.28, t) * radius);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    for (const { el, location: [x, y], phase } of tags) {
      const driftX = reducedMotion.matches ? 0 : Math.sin(time * 0.51 + phase) * 2.8;
      const driftY = reducedMotion.matches ? 0 : Math.cos(time * 0.65 + phase) * 3.5;
      el.style.translate = driftX.toFixed(2) + 'px ' + driftY.toFixed(2) + 'px';
      const length = Math.hypot(x, y);
      const px = cx + (x / length) * radius * 0.97;
      const py = cy - (y / length) * radius * 0.97;
      ctx.strokeStyle = rgba(tint(x), 0.49);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx + x * radius + driftX, cy - y * radius + driftY);
      ctx.stroke();
      point(px, py, 1.8, tint(x), 0.85, false);
    }
  }

  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || !width || !height) {
      previous = 0;
      return;
    }
    const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
    previous = now;
    const moving = !paused && !reducedMotion.matches;
    if (moving) {
      time += dt;
      const smooth = 1 - Math.exp(-dt * 6);
      tiltX += (pointerX - tiltX) * smooth;
      tiltY += (pointerY - tiltY) * smooth;
    } else if (reducedMotion.matches) {
      tiltX = tiltY = 0;
    }
    const yaw = 0.38 + time * 0.047 + tiltX * 0.22;
    const pitch = -0.16 + tiltY * 0.16;
    rotate(yaw, pitch);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(atmosphere, 0, 0, width, height);
    drawOrbits(false);
    if (webgl) webgl.draw(yaw, pitch);
    else drawMesh();
    drawOrbits(true);
    drawSignals();
    if (moving) requestFrame();
  }

  function requestFrame() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function updatePointer(event) {
    if (event.pointerType === 'touch' || reducedMotion.matches || paused || !width || !height) return;
    // Both the stage and its canvas share an origin. The labels ignore pointer events.
    pointerX = Math.max(-1, Math.min(1, event.offsetX / width * 2 - 1));
    pointerY = Math.max(-1, Math.min(1, event.offsetY / height * 2 - 1));
  }
  motionToggle?.addEventListener('click', () => {
    paused = !paused;
    motionToggle.dataset.paused = String(paused);
    motionToggle.textContent = paused ? 'Resume motion' : 'Pause motion';
    previous = 0;
    requestFrame();
  });
  stage.addEventListener('pointermove', updatePointer, { passive: true });
  stage.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });
  reducedMotion.addEventListener('change', requestFrame);
  document.addEventListener('visibilitychange', () => { previous = 0; requestFrame(); });
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage);
  else window.addEventListener('resize', layout);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      previous = 0;
      requestFrame();
    }).observe(stage);
  }
  layout();

  // Progressively enhance the mesh while retaining the orbit/annotation layer.
  // This pinned module is standalone and works directly from Live Server.
  async function enableWebGL() {
    if (!navigator.onLine || !window.WebGL2RenderingContext) return;
    const gpuCanvas = document.createElement('canvas');
    let renderer;
    try {
      const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
      const context = gpuCanvas.getContext('webgl2', {
        alpha: true, antialias: true, depth: true, powerPreference: 'low-power',
      });
      if (!context) return;
      renderer = new THREE.WebGLRenderer({ canvas: gpuCanvas, context, alpha: true, antialias: true });
      renderer.setClearColor(0, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 10);
      camera.position.z = 4;
      const graph = new THREE.Group();
      graph.rotation.order = 'XYZ';
      scene.add(graph);
      const innerGraph = new THREE.Group();
      innerGraph.rotation.order = 'XYZ';
      innerGraph.scale.setScalar(0.56);
      scene.add(innerGraph);
      const colors = `
        uniform float uTime;
        vec3 colorAt(float x, float y) {
          vec3 cyan = vec3(.13,.83,.93), indigo = vec3(.50,.55,.97);
          vec3 magenta = vec3(.91,.47,.98), emerald = vec3(.20,.83,.60);
          float shift = fract((x + 1.) * .35 + y * .15 + uTime * .06) * 4.;
          return shift < 1. ? mix(cyan, indigo, shift)
            : (shift < 2. ? mix(indigo, magenta, shift - 1.)
            : (shift < 3. ? mix(magenta, emerald, shift - 2.)
            : mix(emerald, cyan, shift - 3.)));
        }`;
      const timeUniform = { value: 0 };
      const material = (vertexShader, fragmentShader, uniforms = {}) => new THREE.ShaderMaterial({
        vertexShader, fragmentShader, uniforms: { uTime: timeUniform, ...uniforms }, transparent: true,
        depthWrite: false, depthTest: false,
      });
      const pos = (geo, array) => geo.setAttribute('position', new THREE.Float32BufferAttribute(array, 3));
      const facets = new THREE.BufferGeometry();
      const facetValues = [], trianglePositions = [];
      mesh.faces.forEach((face, i) => {
        const value = (Math.sin(i * 85.31) + 1) * 0.5;
        face.forEach(index => { trianglePositions.push(...mesh.vertices[index]); facetValues.push(value); });
      });
      pos(facets, trianglePositions);
      facets.setAttribute('facet', new THREE.Float32BufferAttribute(facetValues, 1));
      const surface = new THREE.Mesh(facets, material(`
        attribute float facet;
        varying float vFacet;
        varying vec3 vPos;
        void main() {
          vFacet = facet;
          vPos = (modelMatrix * vec4(position,1.)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`, colors + `
        varying float vFacet;
        varying vec3 vPos;
        void main() {
          float rim = pow(1. - clamp(vPos.z,0.,1.), 2.);
          float scan = pow(max(0., sin(vPos.y * 5.2 - uTime * 2.1)), 6.);
          gl_FragColor = vec4(colorAt(vPos.x, vPos.y), .03 + .14*vFacet + rim*.18 + scan*.14);
        }`));
      surface.renderOrder = 1;
      graph.add(surface);
      const vertexShader = `
        varying vec3 vPos;
        void main() {
          vPos = (modelMatrix * vec4(position,1.)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`;
      const wires = new THREE.BufferGeometry();
      pos(wires, mesh.edges.flatMap(([a, b]) => [...mesh.vertices[a], ...mesh.vertices[b]]));
      const lines = new THREE.LineSegments(wires, material(vertexShader, colors + `
        varying vec3 vPos;
        void main() {
          float scan = pow(max(0., sin(vPos.y * 5.2 - uTime * 2.1)), 8.);
          float alpha = mix(.11, .62 + (1. - max(vPos.z, 0.)) * .32 + scan * .25, smoothstep(-.12,.08,vPos.z));
          gl_FragColor = vec4(colorAt(vPos.x, vPos.y), min(1., alpha));
        }`));
      lines.renderOrder = 2;
      graph.add(lines);
      const coreLines = new THREE.LineSegments(wires, material(vertexShader, colors + `
        varying vec3 vPos;
        void main() {
          gl_FragColor = vec4(colorAt(-vPos.x, vPos.y), .26);
        }`));
      coreLines.renderOrder = 0;
      innerGraph.add(coreLines);
      const dots = new THREE.BufferGeometry();
      pos(dots, mesh.vertices.flat());
      dots.setAttribute('size', new THREE.Float32BufferAttribute(mesh.vertices.map((_, i) => i % 7 === 0 ? 13 : 6), 1));
      const dotMaterial = material(`
        uniform float density;
        attribute float size;
        varying vec3 vPos;
        varying float vSize;
        void main() {
          vPos = (modelMatrix * vec4(position,1.)).xyz;
          vSize = size;
          gl_PointSize = size*density;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`, colors + `
        varying vec3 vPos;
        varying float vSize;
        void main() {
          vec2 uv = abs(gl_PointCoord - .5) * 2.;
          float dist = length(uv);
          float star = vSize > 7. ? max(0., 1.-min(uv.x,uv.y)*14.) * max(0.,1.-dist) : 0.;
          float core = 1.-smoothstep(.19,.44,dist);
          float alpha = (.24*exp(-3.8*dist)+core+star*.8)*smoothstep(-.22,.12,vPos.z);
          gl_FragColor = vec4(mix(colorAt(vPos.x, vPos.y),vec3(.92,.98,1.),core*.7), min(1.,alpha));
        }`, { density: { value: ratio } });
      const nodes = new THREE.Points(dots, dotMaterial);
      nodes.renderOrder = 3;
      graph.add(nodes);
      gpuCanvas.setAttribute('aria-hidden', 'true');
      gpuCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
      canvas.after(gpuCanvas);
      webgl = {
        resize() {
          renderer.setPixelRatio(ratio);
          renderer.setSize(width, height, false);
          dotMaterial.uniforms.density.value = ratio * Math.max(.75, Math.min(1.15, radius / 145));
          camera.left = -cx / radius;
          camera.right = (width - cx) / radius;
          camera.top = cy / radius;
          camera.bottom = -(height - cy) / radius;
          camera.updateProjectionMatrix();
        },
        draw(yaw, pitch) {
          timeUniform.value = time;
          graph.rotation.set(pitch, yaw, 0);
          innerGraph.rotation.set(-pitch * 1.2, -yaw * 1.6, time * 0.08);
          renderer.render(scene, camera);
        },
      };
      gpuCanvas.addEventListener('webglcontextlost', () => {
        webgl = null;
        gpuCanvas.remove();
        requestFrame();
      }, { once: true });
      webgl.resize();
      requestFrame();
    } catch {
      webgl = null;
      renderer?.dispose();
      gpuCanvas.remove();
      requestFrame();
    }
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(enableWebGL, { timeout: 2000 });
  else window.setTimeout(enableWebGL, 80);
})();

/* Landing-page controls work independently of the 3D renderer. */
(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const menuToggle = document.querySelector('#menu-toggle');
  const navLinks = document.querySelector('#nav-links');

  if (menuToggle && navLinks) {
    const setMenuOpen = (open) => {
      menuToggle.setAttribute('aria-expanded', String(open));
      navLinks.classList.toggle('is-open', open);
      navLinks.dataset.open = String(open);
    };
    const menuIsOpen = () => menuToggle.getAttribute('aria-expanded') === 'true';

    menuToggle.addEventListener('click', () => {
      const opening = !menuIsOpen();
      setMenuOpen(opening);
      if (opening) navLinks.querySelector('a')?.focus();
    });
    navLinks.addEventListener('click', (event) => {
      if (event.target.closest('a[href]')) setMenuOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuIsOpen()) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
    const closeOutsideMenu = (event) => {
      if (menuIsOpen() && !navLinks.contains(event.target) && !menuToggle.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeOutsideMenu);
    document.addEventListener('focusin', closeOutsideMenu);
    window.addEventListener('resize', () => {
      if (menuIsOpen() && !menuToggle.getClientRects().length) setMenuOpen(false);
    }, { passive: true });
  }

  // Axes follow the displayed bars: frontend, backend, AI/ML, design.
  // For the frontend fixture, the weighted gaps are [0, 150, 40, 0].
  // The backend engineer covers [0, 150, 33, 0], or 183 / 190 ≈ 96%.
  const axisWeights = [2, 2, 1, 1];
  const profiles = {
    frontend: { own: 'React · TypeScript', levels: [95, 15, 25, 75], goals: [90, 90, 65, 75] },
    backend: { own: 'Node.js · SQL', levels: [15, 95, 60, 30], goals: [90, 90, 65, 75] },
    design: { own: 'UI/UX · Figma', levels: [15, 20, 25, 90], goals: [90, 90, 60, 75] },
    ai: { own: 'Python · AI/ML', levels: [45, 75, 95, 30], goals: [60, 70, 85, 90] }
  };
  const teammates = [
    {
      role: 'Backend engineer', skills: 'Node.js · Python · SQL', initials: 'BE',
      status: 'Available for Hackathons', bars: [24, 94, 58, 32]
    },
    {
      role: 'Frontend developer', skills: 'React · TypeScript · CSS', initials: 'FD',
      status: 'Looking for Team', bars: [95, 22, 30, 68]
    },
    {
      role: 'Full-stack developer', skills: 'React · Node.js · SQL', initials: 'FS',
      status: 'Have an Idea', bars: [91, 88, 58, 26]
    },
    {
      role: 'Product designer', skills: 'UI/UX · Figma · Prototyping', initials: 'PD',
      status: 'Available for Hackathons', bars: [57, 28, 20, 98]
    }
  ];

  const profileButtons = [...document.querySelectorAll('button[data-profile]')];
  const announcement = document.querySelector('#match-announcement');
  const fields = {
    role: document.querySelector('[data-result-role]'),
    skills: document.querySelector('[data-result-skills]'),
    own: document.querySelector('[data-result-own]'),
    score: document.querySelector('[data-score]'),
    status: document.querySelector('[data-result-status]'),
    initials: document.querySelector('[data-result-initials]')
  };
  const resultBars = document.querySelectorAll('[data-result-bars] i');
  const scoreRing = document.querySelector('[data-score-ring]');

  function showProfile(button, announce) {
    const builder = profiles[button.dataset.profile];
    if (!builder) return;
    const gaps = builder.goals.map((goal, axis) =>
      Math.max(0, goal - builder.levels[axis]) * axisWeights[axis]
    );
    const totalGap = gaps.reduce((sum, gap) => sum + gap, 0);
    let bestCoverage = -1;
    let partner;
    for (const candidate of teammates) {
      const coverage = candidate.bars.reduce((sum, level, axis) => {
        const gain = Math.max(0, level - builder.levels[axis]) * axisWeights[axis];
        return sum + Math.min(gain, gaps[axis]);
      }, 0);
      if (coverage > bestCoverage) {
        partner = candidate;
        bestCoverage = coverage;
      }
    }
    const score = totalGap > 0 ? Math.round(100 * bestCoverage / totalGap) : 0;
    const profile = { ...partner, own: builder.own, score };
    profileButtons.forEach((item) => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    for (const [key, field] of Object.entries(fields)) {
      if (field) field.textContent = key === 'score' ? profile.score + '%' : profile[key];
    }
    resultBars.forEach((bar, index) => {
      if (index < profile.bars.length) bar.style.width = profile.bars[index] + '%';
    });
    if (scoreRing) scoreRing.style.setProperty('--score', profile.score + '%');
    const statusBadge = fields.status?.closest('.status');
    if (statusBadge) {
      statusBadge.classList.toggle('available', profile.status === 'Available for Hackathons');
      statusBadge.classList.toggle('looking', profile.status === 'Looking for Team');
      statusBadge.classList.toggle('idea', profile.status === 'Have an Idea');
    }
    if (announce && announcement) {
      announcement.textContent = profile.role + ' matched at ' + profile.score +
        ' percent. Complementary skills include ' + profile.skills.replace(/ · /g, ', ') + '.';
    }
  }

  const initialProfile = profileButtons.find((button) => button.getAttribute('aria-pressed') === 'true')
    || profileButtons[0];
  if (initialProfile) showProfile(initialProfile, false);
  profileButtons.forEach((button) => {
    button.addEventListener('click', () => showProfile(button, true));
  });

  // Readable HTML supplies every final metric even when scripting or motion is disabled.
  function countUp(element) {
    const value = Number(element.dataset.count);
    if (reducedMotion.matches || !Number.isFinite(value)) return;
    const finalText = element.textContent;
    const precision = (element.dataset.count.split('.')[1] || '').length;
    const formatter = new Intl.NumberFormat(document.documentElement.lang || 'en', {
      useGrouping: finalText.includes(','),
      minimumFractionDigits: precision,
      maximumFractionDigits: precision
    });
    const start = performance.now();
    const duration = 900;
    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      if (progress === 1 || reducedMotion.matches || document.hidden) {
        element.textContent = finalText;
        return;
      }
      element.textContent = formatter.format(value * (1 - Math.pow(1 - progress, 3)));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const reveal = (element) => {
    if (element.classList.contains('reveal')) element.classList.add('is-visible');
    if (element.hasAttribute('data-count')) countUp(element);
  };
  const observed = document.querySelectorAll('.reveal, [data-count]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        reveal(entry.target);
      });
    }, { threshold: 0.07 });
    observed.forEach((element) => observer.observe(element));
  } else {
    observed.forEach(reveal);
  }

  const finePointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    let pending = 0;
    let x = 0;
    let y = 0;
    function updateTilt() {
      pending = 0;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (y - rect.top) / rect.height));
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      card.style.setProperty('--rx', ((0.5 - py) * 5).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((px - 0.5) * 6).toFixed(2) + 'deg');
    }
    function resetTilt() {
      cancelAnimationFrame(pending);
      pending = 0;
      ['--mx', '--my', '--rx', '--ry'].forEach((name) => card.style.removeProperty(name));
    }
    card.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || !finePointer.matches || reducedMotion.matches) return;
      x = event.clientX;
      y = event.clientY;
      if (!pending) pending = requestAnimationFrame(updateTilt);
    }, { passive: true });
    card.addEventListener('pointerleave', resetTilt);
    card.addEventListener('pointercancel', resetTilt);
    reducedMotion.addEventListener('change', resetTilt);
  });
})();

// The standalone app currently offers previews of its room and chat modules.
// Remove data-preview from a pillar link when its destination page is installed.
(() => {
  const previews = new Map([...document.querySelectorAll('dialog.preview-dialog')]
    .map(dialog => ['#' + dialog.id, dialog]));
  let opener;
  for (const link of document.querySelectorAll('a[data-preview]')) {
    if (previews.has('#' + link.dataset.preview)) link.setAttribute('href', '#' + link.dataset.preview);
  }
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    const dialog = previews.get(link.hash);
    if (!dialog) continue;
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', dialog.id);
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      dialog.showModal();
    });
  }
  for (const [hash, dialog] of previews) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (location.hash === hash) history.replaceState(history.state, '', location.pathname + location.search);
      const focusTarget = opener?.getClientRects().length ? opener :
        (opener?.closest('#nav-links') ? document.querySelector('#menu-toggle') : document.querySelector('.nav .brand'));
      focusTarget?.focus({ preventScroll: true });
      opener = null;
    });
  }
  function syncPreview() {
    for (const [hash, dialog] of previews) {
      if (location.hash === hash && !dialog.open) dialog.showModal();
      else if (location.hash !== hash && dialog.open) dialog.close();
    }
  }
  window.addEventListener('hashchange', syncPreview);
  syncPreview();
})();
