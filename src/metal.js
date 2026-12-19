import fragment from './metal.frag?raw';

export function createMetal(canvas, coords, reduced) {
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:false});
  if (!gl) {
    canvas.style.background = 'linear-gradient(135deg,#101624,#e3edff 32%,#315fca 39%,#fff 53%,#11171c 55%,#bccadd)';
    return;
  }
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `#version 300 es
    void main() {
      vec2 v = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
      gl_Position = vec4(v,0.,1.);
    }`);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform = name => gl.getUniformLocation(program,name);
  const time = uniform('time'), cursor = uniform('cursor'), pulse = uniform('pulse');
  const resolution = uniform('resolution'), dark = uniform('dark');
  let visible = false, frame, x = 0, y = 0, strength = 0, tx = 0, ty = 0, active = 0;
  let clickX = 0, clickY = 0, start = -10;

  function draw(ms) {
    const t = ms / 1000;
    x += (tx-x)*.13;
    y += (ty-y)*.13;
    strength += (active-strength)*.1;
    gl.uniform1f(time, reduced.matches ? 0 : t);
    gl.uniform3f(cursor,x,y,reduced.matches ? 0 : strength);
    gl.uniform3f(pulse,clickX,clickY,reduced.matches ? 10 : Math.min(10,t-start));
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (visible && !reduced.matches) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    const ratio = Math.min(1.5, devicePixelRatio);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(resolution,canvas.width,canvas.height);
    gl.uniform1f(dark,document.documentElement.dataset.theme === 'dark' ? 1 : 0);
    draw(performance.now());
  }
  function point(e) {
    tx = (e.offsetX - canvas.clientWidth / 2) / canvas.clientHeight;
    ty = .5 - e.offsetY / canvas.clientHeight;
    active = 1;
    coords.textContent = 'X ' + Math.round(e.offsetX).toString().padStart(4,'0') + '  Y ' + Math.round(e.offsetY).toString().padStart(4,'0');
  }
  canvas.addEventListener('pointermove',point);
  canvas.addEventListener('pointerleave',()=>{active=0});
  canvas.addEventListener('pointerdown',e=>{
    point(e);
    clickX=tx;
    clickY=ty;
    start=performance.now()/1000;
  });
  new ResizeObserver(refresh).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(canvas);
  new MutationObserver(refresh).observe(document.documentElement,{attributeFilter:['data-theme']});
  reduced.addEventListener('change',refresh);
}
