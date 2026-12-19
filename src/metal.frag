#version 300 es
precision highp float;
uniform vec2 resolution;
uniform vec3 cursor;
uniform vec3 pulses[MAX_RIPPLES];
uniform int pulseCount;
uniform float time;
uniform float dark;
out vec4 color;

float surface(vec2 p) {
  float t = time * .36;
  vec2 q = p * 3.1;
  q.y *= 1. + .32*dark;
  q += .74 * vec2(sin(q.y * 1.26 + t), cos(q.x * .93 - t));
  q += .36 * vec2(cos(q.y * 2.1 - q.x + t), sin(q.x * 1.65 + q.y + t));
  float z = .15*sin(q.x + .74*q.y + t) + .105*cos(q.y*1.46 - t)
          + .038*sin(q.x*2.13 - q.y*1.33 - t);
  if (dark < .5) {
    z += .018*sin(2.8*q.x + 2.*q.y + sin(q.y*3. + t))
       + .009*cos(4.1*q.y - q.x + .7*t);
  }
  else {
    z += .024*sin(2.4*q.x + 2.6*q.y + sin(q.y*3. + t))
       + .011*cos(4.2*q.y - q.x + .7*t);
  }
  vec2 d = p - cursor.xy;
  z += .15*cursor.z*exp(-13.*dot(d,d));
  // Add signed heights before shading so crossing waves reinforce or cancel.
  for (int i = 0; i < pulseCount; i++) {
    vec3 pulse = pulses[i];
    float age = max(0., time - pulse.z);
    float wave = length(p - pulse.xy) - age * .68;
    z += .035*cos(39.*wave)*exp(-23.*wave*wave - 1.35*age);
  }
  return z;
}

// Reflect cool skylight, a warm floor and narrow seams between light panels.
float band(float distanceToLine, float width) {
  float u = distanceToLine / width;
  return exp(-u*u);
}

vec3 chrome(vec3 r) {
  float h = r.y + .34*r.x - .22*r.z + .14*sin(5.*r.x + r.z);
  float v = r.x - .43*r.y + .37*r.z;
  vec3 sky = vec3(.74,.87,.95);
  vec3 champagne = vec3(.92,.83,.71);
  vec3 steel = vec3(.12,.18,.23);
  vec3 c = mix(vec3(.76,.79,.82),sky,smoothstep(-.82,.42,h));
  c = mix(c, champagne, .75*band(h+.48,.24));
  c = mix(c, vec3(.98,.99,1.), .85*band(h-.7,.29));
  c = mix(c, vec3(.31,.49,.62), .7*band(h-.33,.15));
  c = mix(c, steel, .88*band(h-.12,.052));
  c = mix(c, vec3(1.), band(h-.035,.064));
  c = mix(c, vec3(.39,.32,.27), .78*band(h+.35,.17));
  c = mix(c, vec3(1.,.96,.86), band(h+.54,.093));
  c = mix(c, vec3(.055,.079,.11), .95*band(h+.72,.074));
  c = mix(c, vec3(.49,.62,.73), .72*band(h+.99,.14));
  c = mix(c, sky, .95*smoothstep(.21,.83,-v));
  c = mix(c, steel, .76*band(v+.68,.085));
  c = mix(c, vec3(.98), .86*band(v+.8,.052));
  c = mix(c, champagne, .7*band(v-.78,.18));
  c = mix(c, vec3(.34,.22,.15), .66*band(v-.88,.055));
  c += .26*band(v-.99,.06);
  return c;
}

// Dark polished metal reflects narrow light strips against a black studio.
vec3 blackChrome(vec3 r) {
  float h = r.y + .32*r.z + .13*sin(5.*r.x - r.z);
  float v = r.x - .45*r.y + .31*r.z;
  vec3 steel = vec3(.35,.47,.60);
  vec3 ice = vec3(.81,.95,1.);
  vec3 warm = vec3(1.,.82,.64);
  vec3 c = vec3(.009,.014,.026);
  c += steel * (.9*band(h-.48,.24) + .58*band(h+.75,.13));
  c += steel * (.56*band(v+.65,.19) + .24*band(v-.51,.1));
  c *= 1. - .88*band(v-.1,.26);
  c += ice * (.72*band(h-.24,.044) + .32*band(v+.41,.038));
  c += mix(ice,warm,smoothstep(-.4,.55,v)) * band(h+.48,.064)
       * (.22 + 1.25*band(v-.25,.56));
  c += warm * band(v-.82,.036) * (.2 + .79*band(h-.39,.24));
  c += vec3(.83,.29,.09)*band(h+.17,.022)*band(v+.54,.34);
  c += ice * band(v+.84,.058)*band(h-.5,.38);
  return c;
}

void main() {
  vec2 p = (gl_FragCoord.xy - .5*resolution)/resolution.y;

  // Centered samples keep thin reflections smooth on small screens.
  vec2 e = vec2(.001,0.);
  vec2 slope = vec2(surface(p+e)-surface(p-e), surface(p+e.yx)-surface(p-e.yx)) / (2.*e.x);
  vec3 n = normalize(vec3(-slope,1.));
  vec3 ray = reflect(normalize(vec3(.14*p,-1.)), n);
  color = vec4(dark > .5 ? blackChrome(ray) : chrome(ray),1.);
}
