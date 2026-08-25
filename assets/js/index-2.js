
(function() {
  'use strict';

  var container = document.getElementById('hero-mesh');
  if (!container) return;

  /* ========== CONFIG ========== */
  var isMobile = window.innerWidth < 768;
  var NODE_COUNT = isMobile ? 100 : 180;
  var CONNECT_DIST = isMobile ? 1.6 : 1.4;
  var DRIFT_AMP = 0.25;
  var MOUSE_RADIUS = 3.5;
  var MOUSE_PULL = 0.7;

  /* ========== SCENE ========== */
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(
    50,
    container.clientWidth / container.clientHeight,
    0.1, 100
  );
  camera.position.set(1.5, 0.5, 8);
  camera.lookAt(1.5, 0.5, 0);

  var renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  /* ========== GENERATE NODES (biased upper-right) ========== */
  var nodes = [];
  var nodesBase = [];
  var driftPhase = [];

  for (var i = 0; i < NODE_COUNT; i++) {
    var rx = Math.pow(Math.random(), 0.6);
    var ry = Math.pow(Math.random(), 0.6);
    var x = (rx * 2 - 0.35) * 5.5;
    var y = (ry * 2 - 0.35) * 4.5;
    var z = (Math.random() - 0.5) * 1.5;

    nodes.push(new THREE.Vector3(x, y, z));
    nodesBase.push(new THREE.Vector3(x, y, z));
    driftPhase.push({
      px: Math.random() * Math.PI * 2,
      py: Math.random() * Math.PI * 2,
      pz: Math.random() * Math.PI * 2,
      sx: 0.07 + Math.random() * 0.14,
      sy: 0.07 + Math.random() * 0.14,
      sz: 0.05 + Math.random() * 0.1
    });
  }

  /* ========== FIND CONNECTIONS ========== */
  var connections = [];
  for (var i = 0; i < NODE_COUNT; i++) {
    for (var j = i + 1; j < NODE_COUNT; j++) {
      if (nodesBase[i].distanceTo(nodesBase[j]) < CONNECT_DIST) {
        connections.push([i, j]);
      }
    }
  }
  var lineCount = connections.length;

  /* ========== EDGE FADE ========== */
  function smoothstep(a, b, x) {
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function computeFade(v) {
    return smoothstep(-2.5, 1.5, v.x) * smoothstep(-2, 1, v.y);
  }

  /* ========== LINE SEGMENTS ========== */
  var linePos = new Float32Array(lineCount * 6);
  var lineAlpha = new Float32Array(lineCount * 2);

  var lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  lineGeo.setAttribute('aAlpha', new THREE.BufferAttribute(lineAlpha, 1));

  var lineMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMouse: { value: new THREE.Vector3(999, 999, 0) },
      uMouseActive: { value: 0.0 },
      uBaseColor: { value: new THREE.Color(0x7B2FBE) }
    },
    vertexShader: [
      'attribute float aAlpha;',
      'uniform vec3 uMouse;',
      'uniform float uMouseActive;',
      'varying float vAlpha;',
      'varying float vDist;',
      'void main() {',
      '  vAlpha = aAlpha;',
      '  vDist = distance(position, uMouse);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uBaseColor;',
      'uniform float uMouseActive;',
      'varying float vAlpha;',
      'varying float vDist;',
      'void main() {',
      '  vec3 col = uBaseColor;',
      '  float glow = exp(-vDist * vDist * 0.08) * uMouseActive;',
      '  col = mix(col, vec3(1.0), glow * 0.8);',
      '  float a = vAlpha * (1.0 + glow * 0.6);',
      '  gl_FragColor = vec4(col, a);',
      '}'
    ].join('\n')
  });

  scene.add(new THREE.LineSegments(lineGeo, lineMat));

  /* ========== POINT NODES ========== */
  var ptPos = new Float32Array(NODE_COUNT * 3);
  var ptAlpha = new Float32Array(NODE_COUNT);

  var ptGeo = new THREE.BufferGeometry();
  ptGeo.setAttribute('position', new THREE.BufferAttribute(ptPos, 3));
  ptGeo.setAttribute('aAlpha', new THREE.BufferAttribute(ptAlpha, 1));

  var ptMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMouse: lineMat.uniforms.uMouse,
      uMouseActive: { value: 0.0 },
      uBaseColor: { value: new THREE.Color(0x7B2FBE) }
    },
    vertexShader: [
      'attribute float aAlpha;',
      'uniform vec3 uMouse;',
      'uniform float uMouseActive;',
      'varying float vAlpha;',
      'varying float vDist;',
      'void main() {',
      '  vAlpha = aAlpha;',
      '  vDist = distance(position, uMouse);',
      '  float glow = exp(-vDist * vDist * 0.08) * uMouseActive;',
      '  gl_PointSize = mix(2.5, 6.0, glow);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uBaseColor;',
      'uniform float uMouseActive;',
      'varying float vAlpha;',
      'varying float vDist;',
      'void main() {',
      '  float d = length(gl_PointCoord - 0.5) * 2.0;',
      '  if (d > 1.0) discard;',
      '  vec3 col = uBaseColor;',
      '  float glow = exp(-vDist * vDist * 0.08) * uMouseActive;',
      '  col = mix(col, vec3(1.0), glow * 0.8);',
      '  float a = vAlpha * (1.0 + glow * 0.6) * (1.0 - d * 0.4);',
      '  gl_FragColor = vec4(col, a);',
      '}'
    ].join('\n')
  });

  scene.add(new THREE.Points(ptGeo, ptMat));

  /* ========== MOUSE TRACKING ========== */
  var mouseWorldTarget = new THREE.Vector3(999, 999, 0);
  var mouseWorld = new THREE.Vector3(999, 999, 0);
  var mouseActive = false;
  var tmpVec = new THREE.Vector3();

  function updateMouseWorld(clientX, clientY) {
    var rect = container.getBoundingClientRect();
    var ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    var ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    tmpVec.set(ndcX, ndcY, 0.5).unproject(camera);
    var dir = tmpVec.sub(camera.position).normalize();
    var t = -camera.position.z / dir.z;
    mouseWorldTarget.copy(camera.position).addScaledVector(dir, t);
    mouseActive = true;
  }

  document.addEventListener('mousemove', function(e) {
    updateMouseWorld(e.clientX, e.clientY);
  }, { passive: true });

  document.addEventListener('mouseleave', function() {
    mouseActive = false;
  });

  /* Touch support for mobile */
  document.addEventListener('touchmove', function(e) {
    var touch = e.touches[0];
    updateMouseWorld(touch.clientX, touch.clientY);
  }, { passive: true });

  document.addEventListener('touchstart', function(e) {
    var touch = e.touches[0];
    updateMouseWorld(touch.clientX, touch.clientY);
  }, { passive: true });

  document.addEventListener('touchend', function() {
    mouseActive = false;
  });

  /* ========== RESIZE ========== */
  function onResize() {
    var w = container.clientWidth;
    var h = container.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize, { passive: true });

  /* ========== ANIMATE ========== */
  var clock = new THREE.Clock();
  var smoothMA = 0;
  var pull = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);

    var t = clock.getElapsedTime();
    smoothMA += ((mouseActive ? 1 : 0) - smoothMA) * 0.06;
    lineMat.uniforms.uMouseActive.value = smoothMA;
    ptMat.uniforms.uMouseActive.value = smoothMA;
    mouseWorld.lerp(mouseWorldTarget, 0.1);
    lineMat.uniforms.uMouse.value.copy(mouseWorld);

    /* Update node positions: drift + mouse pull */
    for (var i = 0; i < NODE_COUNT; i++) {
      var b = nodesBase[i];
      var p = driftPhase[i];
      nodes[i].set(
        b.x + Math.sin(t * p.sx + p.px) * DRIFT_AMP,
        b.y + Math.cos(t * p.sy + p.py) * DRIFT_AMP,
        b.z + Math.sin(t * p.sz + p.pz) * DRIFT_AMP * 0.5
      );
      if (smoothMA > 0.01) {
        pull.subVectors(mouseWorld, nodes[i]);
        var dist = pull.length();
        if (dist < MOUSE_RADIUS && dist > 0.01) {
          var strength = (1 - dist / MOUSE_RADIUS) * MOUSE_PULL * smoothMA;
          nodes[i].addScaledVector(pull.normalize(), strength);
        }
      }
      ptPos[i * 3]     = nodes[i].x;
      ptPos[i * 3 + 1] = nodes[i].y;
      ptPos[i * 3 + 2] = nodes[i].z;
      ptAlpha[i] = computeFade(nodes[i]) * 0.9;
    }

    /* Update line segment positions and alphas */
    for (var c = 0; c < lineCount; c++) {
      var a = connections[c][0], bi = connections[c][1];
      var off = c * 6;
      linePos[off]     = nodes[a].x;
      linePos[off + 1] = nodes[a].y;
      linePos[off + 2] = nodes[a].z;
      linePos[off + 3] = nodes[bi].x;
      linePos[off + 4] = nodes[bi].y;
      linePos[off + 5] = nodes[bi].z;
      lineAlpha[c * 2]     = computeFade(nodes[a]) * 0.7;
      lineAlpha[c * 2 + 1] = computeFade(nodes[bi]) * 0.7;
    }

    lineGeo.attributes.position.needsUpdate = true;
    lineGeo.attributes.aAlpha.needsUpdate = true;
    ptGeo.attributes.position.needsUpdate = true;
    ptGeo.attributes.aAlpha.needsUpdate = true;
    renderer.render(scene, camera);
  }
  animate();
})();
