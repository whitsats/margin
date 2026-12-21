// Cloud coordinates are shared by the sky and the light on the ground.
// The lower bank carries the shadow, the higher cirrus travels more slowly.
export const windField = `
float airNoise(vec2 p){
  vec2 f=fract(p);
  return texture2D(airMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}
float currents(vec2 p){
  mat2 m=mat2(1.74,-1.17,1.17,1.74);
  return .54*airNoise(p)+.26*airNoise(m*p)+.13*airNoise(m*m*p)+.07*airNoise(m*m*m*p);
}
vec2 drift(float seconds){
  return vec2(.023,-.009)*seconds+vec2(.051,.035)*sin(seconds*.11);
}
vec2 cloudPoint(vec3 origin,vec3 ray,float t){
  return origin.xz*.024 + ray.xz*max(1.28,2.35-origin.y*.012)/(.21+max(.0,ray.y))+drift(t);
}
float mass(vec2 p,float t){
  float roll=airNoise(p*2.31+vec2(2.4,.006*t));
  return currents(p+vec2(.35,.28)*(roll-.42)+1.36);
}
`

export const skyFragment =
  `
varying vec3 worldRay;
uniform sampler2D airMap;
uniform vec3 zenith,horizon,sun,moon,cloudLight,cloudShade;
uniform bool fullMoon;
uniform float time,night,cloudClear,cloudDensity,starBoost,turns,twilight;
` +
  windField +
  `
// Sparse stars anchored on a turning sphere. Two angular sizes keep
// individual stars visible with both a wide lens and the telescope.
vec3 stars(vec2 uv,float scale,float rarity) {
  vec2 grid=uv*scale;
  vec3 seed=texture2D(airMap,(floor(grid)+.5)/256.).gba;
  vec2 offset=fract(grid)-.22-seed.yz*.56;
  float intensity=smoothstep(rarity,1.,seed.x);
  float radius=.044+.058*intensity;
  float aa=min(.26,scale*fwidth(uv.x)*.47);
  float l=length(offset);
  float sparkle=.82+.18*sin(time*(1.1+seed.g*1.7)+seed.b*69.);
  float glow=(1.-smoothstep(radius*.33,radius+aa,l))+.23*exp(-9.*l);
  return mix(vec3(.68,.83,1.),vec3(1.,.88,.67),seed.g)*intensity*glow*sparkle;
}
// Meteors, like clouds, move in real time even on a long night.
vec3 meteor(vec3 d){
  float event=time/40.+.443;
  float f=fract(event);
  if(f>.036) return vec3(0.);
  float t=f/.036;
  float yaw=-2.55+2.4*(floor(event)-10.);
  vec3 right=vec3(cos(yaw),0.,-sin(yaw));
  vec3 start=normalize(vec3(sin(yaw),.64+.27*cos(yaw*3.),cos(yaw)));
  vec3 tangent=normalize(right-.42*cross(start,right));
  float offset=abs(dot(d,cross(start,tangent)));
  float trail=.34*t-dot(d,tangent);
  float pulse=smoothstep(.0,.18,t)*(1.-smoothstep(.54,1.,t));
  float light=exp(-abs(trail)*18.)*smoothstep(-.004,.001,trail)*smoothstep(.81,.92,dot(d,start));
  return vec3(.75,.86,1.)*pulse*light*(exp(-offset*780.)+.13*exp(-offset*154.));
}
vec3 nightSky(vec3 d) {
  vec3 axis=normalize(vec3(.12,.77,-.63));
  float a=6.2831853*fract(turns);
  vec3 q=d*cos(a)+cross(axis,d)*sin(a)+axis*dot(axis,d)*(1.-cos(a));
  vec2 uv=q.xz*inversesqrt(2.001+2.*q.y);
  float lane=dot(q,normalize(vec3(.45,.23,.86)));
  float dust=currents(q.xy*9.+q.z*15.);
  float band=exp(-48.*lane*lane)*smoothstep(.25,.76,dust);
  return stars(uv,144.,.964)+.57*stars(uv,265.,.937)
    +vec3(.114,.114,.173)*band+meteor(d);
}
vec3 lunar(vec3 col,vec3 d){
  float visible=smoothstep(-.06,.04,moon.y);
  float r=length(d-moon);
  vec3 shade=col+vec3(.04,.055,.075);
  col+=vec3(.34,.48,.65)*visible*(.34*exp(-6.8*r)+.43*exp(-24.*r));
  float edge=1.-smoothstep(.030,.0318,r);
  if(edge>0.){
    vec3 horizontal=normalize(cross(moon,vec3(0.,1.,0.)));
    vec2 xy=vec2(dot(horizontal,d),dot(cross(horizontal,moon),d))/.031;
    vec3 face=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
    // A luminous winter disc at the station. Other skies pass through
    // softer waxing and waning phases over several orbits.
    float phase=fullMoon ? 0. : .72+.47*sin(turns*1.570796);
    float lit=fullMoon ? 1. : smoothstep(-.15,.13,dot(face,vec3(-sin(phase),.08,cos(phase))));
    float maria=.68*currents(xy*2.65+133.)+.32*currents(xy*6.52+45.);
    float limb=.84+.18*face.z;
    vec3 moonColor=vec3(1.,.975,.906)*(limb-.193*smoothstep(.44,.645,maria));
    col=mix(col,mix(shade,moonColor,lit),edge*visible*smoothstep(.52,.92,night));
  }
  return col;
}
void main(){
  vec3 d=normalize(worldRay);
  float h=max(0.,d.y);
  float sunset=1.-smoothstep(-.13,.34,sun.y);
  float sunOn=smoothstep(-.125,.055,sun.y);
  float nightOn=smoothstep(.52,.96,night);
  float glow=max(0.,dot(d,sun));
  vec3 sky=mix(horizon,zenith,pow(smoothstep(-.016,.88,h),.33));
  vec3 warm=mix(vec3(1.,.903,.7),vec3(1.,.622,.336),sunset);
  float blush=pow(glow,4.)*(1.-smoothstep(.01,.32,h))*twilight;
  sky=mix(sky,vec3(1.,.492,.316),blush*.51);
  sky=mix(sky,warm,(pow(glow,5.)*.29+pow(glow,66.)*.47)*sunOn);
  sky+=warm*(.45*pow(glow,348.)+.19*pow(glow,1670.))*sunOn;
  float sunDisk=1.-smoothstep(.025,.027,length(sun-d));
  sky=mix(sky,mix(vec3(1.,1.,.926),vec3(1.,.918,.667),sunset),sunDisk*sunOn);
  if(nightOn>.001){
    sky+=nightSky(d)*nightOn*starBoost*smoothstep(.01,.31,h);
    sky=lunar(sky,d);
  }

  vec2 p=cloudPoint(cameraPosition,d,time);
  vec2 high=cloudPoint(.46*cameraPosition,d,time*.42)*vec2(1.17,5.2);
  float ribbon=currents(high+vec2(.16,1.47)*airNoise(high*.58));
  float veil=.36*smoothstep(.5,.8,ribbon)*smoothstep(.0,.21,h);
  sky=mix(sky,cloudLight,veil);
  float clear=cloudClear*(1.-smoothstep(.08,.56,abs(d.x-.09)))*smoothstep(.022,.105,h);
  float f=mass(p,time)+cloudDensity-.14*h-.58*clear;
  // Eroded edges and a softer, darker belly. Offset the density
  // toward the visible light to keep the silver lining on that side.
  float detail=currents(p*6.1+vec2(0.,.027*time));
  f+=(detail-.48)*.122;
  float mask=smoothstep(.463,.546,f)*smoothstep(.0,.106,h);
  vec3 source=mix(sun,moon,smoothstep(.05,.92,nightOn));
  float thickness=mass(p+source.xz*.17,time)+.045*detail;
  float rim=1.-smoothstep(.49,.62,f);
  float direct=clamp(.47+(f-thickness)*2.9+.33*h+.33*rim,.0,1.);
  vec3 cloud=mix(cloudShade,cloudLight,direct);
  cloud+=vec3(.14,.135,.115)*rim*(.29+.68*glow*sunOn);
  cloud=mix(cloud,horizon,.5*(1.-smoothstep(.03,.19,h)));
  cloud+=warm*sunOn*rim*pow(glow,12.)*.23;
  float clearing=fullMoon ? nightOn*(1.-smoothstep(.03,.16,length(moon-d))) : 0.;
  sky=mix(sky,cloud,mask*(.969-.19*sunDisk-.68*clearing));
  // Match the horizon at the lower edge, including below distant mountains.
  sky=mix(horizon,sky,smoothstep(-.08,.014,d.y));
  gl_FragColor=sRGBTransferEOTF(vec4(sky,1.));
  #include <colorspace_fragment>
}`
