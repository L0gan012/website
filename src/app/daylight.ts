import * as T from "three";

// A distant sky surrounds the garden so the view changes as the camera orbits.
export function windowSky() {
  return new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: new T.Color() },
      zenith: { value: new T.Color() },
      day: { value: 1 },
      orb: { value: new T.Vector2() },
    },
    vertexShader: `varying vec3 direction;
 void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 direction=world.xyz-cameraPosition;
 gl_Position=projectionMatrix*viewMatrix*world;
 }`,
    fragmentShader: `varying vec3 direction;
 uniform vec3 horizon,zenith;
 uniform float day;
 uniform vec2 orb;
 void main(){
 vec3 v=normalize(direction);
 float az=atan(v.x,-v.z);
 vec2 pane=vec2(az*13.+3.85,v.y*13.+3.2);
 vec3 sky=mix(horizon,zenith,smoothstep(0.,4.,pane.y));
 vec2 cell=pane*5.;
 vec2 seed=fract(sin(vec2(dot(floor(cell),vec2(127.1,311.7)),dot(floor(cell),vec2(269.5,183.3))))*43758.54);
 float star=1.-smoothstep(.005,.065,length(fract(cell)-(.1+.8*seed)));
 sky+=star*step(.76,seed.y)*(1.-day)*.82;
 float d=distance(pane,vec2(orb.x+0.65,orb.y));
 vec3 light=mix(vec3(.74,.84,1.),vec3(1.,.87,.51),day);
 sky+=light*(.32+day)*exp(-3.5*d);
 sky=mix(sky,light,1.-smoothstep(.225,.24,d));
 float hills=.54+.29*sin(az*11.)+.11*cos(az*22.);
 sky=mix(mix(vec3(.036,.054,.091),vec3(.28,.5,.42),day),sky,smoothstep(hills,hills+.025,pane.y));
 float ridge=.04+.19*sin(az*18.)+.04*sin(az*61.);
 sky=mix(mix(vec3(.013,.031,.048),vec3(.12,.32,.24),day),sky,smoothstep(ridge,ridge+.02,pane.y));
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`,
  });
}

export function updateDaylight(
  now: Date,
  sky: T.ShaderMaterial,
  ambient: T.HemisphereLight,
  sun: T.DirectionalLight,
  windowLight: T.PointLight,
  lamps: T.PointLight[],
) {
  const hour = now.getHours() + now.getMinutes() / 60;
  const elevation = Math.cos(((hour - 12) * Math.PI) / 12);
  const day = T.MathUtils.smoothstep(elevation, -0.24, 0.22);
  const noon = T.MathUtils.smoothstep(elevation, 0.04, 0.76);
  const color = (night: number, dawn: number, midday: number) =>
    new T.Color(night)
      .lerp(new T.Color(dawn), day)
      .lerp(new T.Color(midday), noon);
  const u = sky.uniforms;
  u.horizon.value.copy(color(0x625890, 0xffac69, 0xfff3cf));
  u.zenith.value.copy(color(0x101c45, 0xb37b93, 0x92ccee));
  u.day.value = day;
  const phase = ((hour + 6) % 12) / 12;
  u.orb.value.set(
    (phase - 0.5) * 2.25 + 0.24,
    0.18 + Math.abs(elevation) * 2.7,
  );
  ambient.color.copy(color(0x97b3ff, 0xffddcb, 0xfff1dc));
  ambient.groundColor.copy(color(0x9d7395, 0xffab86, 0xffc6aa));
  ambient.intensity = 0.83 + 0.69 * day;
  sun.color.copy(color(0x8eacff, 0xff9650, 0xffe4b9));
  sun.intensity = 0.46 + day * 1.05 + noon * 0.85;
  sun.position.set(
    -4,
    3 + 4 * Math.abs(elevation),
    2 + 2.5 * Math.sin(((hour - 12) * Math.PI) / 12),
  );
  windowLight.color.copy(color(0x668aff, 0xff8737, 0xffcf93));
  windowLight.intensity = 9 + day * 8;
  for (const lamp of lamps)
    lamp.intensity = 2 + 17 * (1 - day) + 3 * (1 - noon);
}
