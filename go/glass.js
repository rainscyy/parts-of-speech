// Authored values from Glass (1:516), relative to BG (1:458).
export const glassReference = {
  frameWidth: 1114, frameHeight: 1386, x: -113, y: 0, width: 1114, height: 1386,
  refraction: 1, depth: 100, lightAngle: -45, lightIntensity: .8,
  dispersion: .32, splay: 1, whiteFill: .01, radius: 0
};

// Approximate the folded ray path seen in the reference footage. At either lip
// the nearest sample of the approaching artwork lies just inside the frame.
// Its tip appears there first, then expands until the white gap closes.
export const lipBend = .95;
// Half-width of the spectral fan relative to bevel depth at full dispersion.
// Calibrated against the reference image at the point of greatest curvature.
const spectralSpread = .24;

const vertexSource = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0., 1.); }
`;

const fragmentSource = `
precision highp float;
uniform sampler2D scene;
uniform vec2 viewport, lightDirection;
uniform vec4 bounds;
uniform float depth, refraction, dispersion, splay, intensity, whiteFill;

// Work in physical pixels. Only rays crossing the rounded bevel of the glass bend.
void main() {
  vec2 p = vec2(gl_FragCoord.x, viewport.y - gl_FragCoord.y);
  vec2 uv = p / viewport;
  vec3 base = texture2D(scene, uv).rgb;
  vec2 nearEdge = p - bounds.xy, farEdge = bounds.zw - p;
  float side = min(nearEdge.x, farEdge.x);
  float end = min(nearEdge.y, farEdge.y);
  if (min(side, end) < 0.) { gl_FragColor = vec4(base, 1.); return; }

  vec2 center = .5 * (bounds.xy + bounds.zw);
  vec2 radial = (p - center) / (.5 * (bounds.zw - bounds.xy));
  // A stationary curved rim has a short optical shoulder and a steeper grazing ray.
  // Its off-center axis makes opposite sides of a passing image bend differently.
  vec2 edge = 1. - smoothstep(vec2(0.), vec2(depth), vec2(side, end));
  vec2 grazing = edge * edge * edge;
  vec2 inward = sign(center - p);
  vec2 displacement = inward * grazing * depth * .31;
  displacement -= radial * grazing.yx * depth * splay * (.40 + .14 * radial * radial);
  float lip = max(0., 1. - end / depth);
  float bend = ${lipBend.toFixed(2)} + .08 * sin(radial.x * 2.4 + inward.y * .4);
  displacement.y += inward.y * depth * (bend * lip * lip * lip - .31 * grazing.y);
  vec2 offset = displacement * refraction / viewport;

  // A fan of nearby rays softens each spectral band as the rim folds the image.
  // All wavelengths sample the same artwork, including the white space around it.
  vec2 fringe = offset * dispersion * ${spectralSpread};
  vec2 ray = uv + offset;
  vec3 middle = texture2D(scene, ray).rgb;
  vec3 warm = texture2D(scene, ray + fringe * .55).rgb;
  vec3 cool = texture2D(scene, ray - fringe * .55).rgb;
  vec3 color = vec3(
    mix(warm.r, texture2D(scene, ray + fringe).r, .6),
    middle.g * .7 + (warm.g + cool.g) * .15,
    mix(cool.b, texture2D(scene, ray - fringe).b, .6)
  );
  vec2 normal = -inward * edge;
  float sheen = pow(max(0., dot(normal, lightDirection)), 4.) * intensity * .14;
  gl_FragColor = vec4(mix(color, vec3(1.), clamp(whiteFill + sheen, 0., 1.)), 1.);
}
`;

function makeProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  return program;
}

// Keep the visible 2D canvas usable when GPU rendering is unavailable.
export function createGlassPass() {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl', {alpha:false, antialias:false, depth:false, stencil:false});
  if (!gl) return null;
  const program = makeProgram(gl);
  if (!program) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const uniform = name => gl.getUniformLocation(program, name);
  const viewport = uniform('viewport'), bounds = uniform('bounds'), depth = uniform('depth');
  const ref = glassReference;
  for (const key of ['refraction','dispersion','splay','whiteFill']) gl.uniform1f(uniform(key),ref[key]);
  gl.uniform1f(uniform('intensity'),ref.lightIntensity);
  const angle = ref.lightAngle * Math.PI / 180;
  gl.uniform2f(uniform('lightDirection'), Math.cos(angle), Math.sin(angle));
  return (scene, output) => {
    if (gl.isContextLost()) return false;
    const w = scene.width, h = scene.height;
    if (surface.width !== w || surface.height !== h) {
      surface.width = w; surface.height = h;
      gl.viewport(0,0,w,h);
      gl.uniform2f(viewport,w,h);
      const scale = Math.min(w/ref.frameWidth,h/ref.frameHeight);
      const left = (w-ref.frameWidth*scale)/2+ref.x*scale;
      gl.uniform4f(bounds,left,0,left+ref.width*scale,h);
      gl.uniform1f(depth,ref.depth*scale);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,scene);
    gl.drawArrays(gl.TRIANGLES,0,3);
    output.drawImage(surface,0,0);
    return true;
  };
}
