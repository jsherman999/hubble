// A perspective ray from low orbit, intersected with a unit Earth.
uniform sampler2D ocean, clouds, stars;
uniform float aspect;
varying vec2 v;
const float PI=3.14159265;
vec2 sphere(vec3 n) {
  return vec2(atan(n.x,n.z)*.159155,asin(n.y)*.31831);
}
void main(){
  vec2 p=(v-.5)*vec2(aspect,1.);
  float tilt=.36;
  vec3 ray=normalize(vec3(mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p,1.05));
  vec3 c=vec3(0.,-1.037,.39);
  float h=dot(ray,c), d=h*h-dot(c,c)+1.;
  vec2 st=mat2(.95,.31,-.31,.95)*p*vec2(.135,.27)+vec2(.453,.497);
  vec3 s=texture2D(stars,st).rgb;
  vec3 col=vec3(.006,.011,.026)+s*vec3(1.25,1.42,1.7);
  if (h>-.2){
    float sun=clamp(.42-p.x*.61,0.,1.);
    if(d>0.){
      vec3 n=normalize(ray*(h-sqrt(d))-c);
      vec2 uv=sphere(n.xzy)+vec2(.34,.12);
      vec3 albedo=texture2D(ocean,uv).rgb;
      float detail=texture2D(clouds,uv*12.6).r;
      float cloud=texture2D(clouds,uv*5.36+.17).r;
      float wisps=texture2D(clouds,uv*32.).r;
      float cover=clamp(pow(cloud,1.1)*(.9+detail*.52+wisps*.24)+detail*.3,0.,1.);
      float shadow=texture2D(clouds,uv*5.36+.1714).r;
      vec3 land=albedo*vec3(.65,.94,1.23)+vec3(.016,.045,.13);
      col=mix(land*(1.-shadow*.57),vec3(.96,.98,1.)*(.75+.26*cover),cover);
      col*=vec3(.82,.93,1.)*sun;
      col=mix(col,vec3(.29,.6,1.)*sun,.54*exp(-d*19.));
      col+=vec3(.42,.73,1.)*exp(-d*160.)*sun;
    }else {
      col+=smoothstep(-.2,.05,h)*sun*vec3(.04,.2,.54)*exp(d*34.);
      col+=smoothstep(-.2,.05,h)*sun*vec3(.15,.55,1.)*exp(d*120.);
      col+=smoothstep(-.2,.05,h)*sun*vec3(.68,.8,.97)*exp(d*360.);
    }
  }
  gl_FragColor=vec4(col,1.);
}
