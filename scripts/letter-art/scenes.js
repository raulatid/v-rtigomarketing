const TOP=(hx,hy,cx=0,cy=0)=>`void camera(vec2 uv,out vec3 o,out vec3 d){o=vec3((uv-.5)*2.*vec2(${hx.toFixed(4)},${hy.toFixed(4)})+vec2(${cx.toFixed(4)},${cy.toFixed(4)}),1.6);d=vec3(0,0,-1);}`
const ROOM=`vec3 env(vec3 o,vec3 d){vec3 w=vec3(0);if(d.y>.05){vec2 q=vec2(d.x,d.z)/d.y;if(abs(q.x-.1)<1.1&&q.y>.05&&q.y<2.2&&abs(q.x-.1)>.04)w=vec3(.30,.46,.95)*1.1;}vec3 l=normalize(vec3(-.55,.35,.75));return uAmb+w+vec3(1.,.72,.45)*.16*pow(max(dot(d,l),0.),3.);}`
const HEAD=(o={})=>{const v={TMIN:'0.',TMAX:'8.',STEPS:180,EPS:'.0005',STEPK:'.7',NEPS:'.0016',BOUNCES:5,CATCH:'true',CLAMP:'12.',...o};return Object.entries(v).map(([k,x])=>`#define ${k} ${x}`).join('\n')+'\nfloat sq(float x){return x*x;}\n'}
const PAPER='return Mat(vec3(.80,.735,.625),.75,.03,0.,0.,vec3(0));'
export const SCENES={
 seal:{w:1040,h:1040,down:2,spp:160,q:.8,exposure:1.15,shadow:[.75,.25],shade:.85,light:{lamp:[-2.6,3.0,2.6],r:.7,i:34,amb:[.05,.055,.075]},ground:'#e4d9c6',glsl:HEAD({STEPK:'.55'})+`
 float waxH(vec2 p){float r=length(p),a=atan(p.y,p.x);vec2 k=p/max(r,.001);
  float R=1.02+.045*sin(3.*a+1.)+.03*sin(5.*a+2.1)+.018*sin(8.*a+.4)+.05*(vn(k*2.3+7.)-.5)+.07*exp(-sq((a+1.1)/.24))+.05*exp(-sq((a-2.35)/.2));
  if(uPart>.5){float t=clamp(r/R,0.,1.);float h=.27*pow(1.-pow(t,2.6),.5)+.018*(fbm(p*2.2+3.)-.5)*(1.-t);return r<R?h:-(r-R)*1.6;}
  float ri=.775+.014*(vn(k*3.+2.)-.5);
  float s=texture(uMark,p/1.26+vec2(.5,.492)).r*1.26;
  float fl=.100+.066*smoothstep(.010,-.012,s)+.022*exp(-sq((r-.69)/.013))+.004*(fbm(p*7.)-.5)+.012*smoothstep(.45,0.,r);
  float t=clamp((r-ri+.03)/(R-ri+.03),0.,1.);
  float lip=(.215+.075*(vn(k*2.+11.)-.5)+.02*sin(a*7.+2.))*pow(1.-pow(t,2.4),.5)+.012*(fbm(p*5.+9.)-.5)*(1.-t);
  float wall=fl+max(r-ri,0.)*4.5-.02;
  float h=r<ri?fl:-smin(-lip,-max(lip,0.),.0001);h=r<ri-.004?fl:smin(lip,wall,.03);
  return r<R?h:-(r-R)*1.6;}
 vec2 map(vec3 p){float w=p.z-waxH(p.xy);return w<p.z?vec2(w,1.):vec2(p.z,0.);}
 ${TOP(1.3,1.3)} ${ROOM}
 Mat shade(float id,vec3 p,vec3 n){float r=length(p.xy);float e=smoothstep(.2,.0,p.z);float v=fbm(p.xy*3.+1.);
  return Mat(mix(vec3(.012,.055,.36),vec3(.03,.13,.60),clamp(e*.8+.25*v,0.,1.)),.27+.12*fbm(p.xy*9.),.05,0.,0.,vec3(0));}`},
 envelope:{w:2000,h:1000,down:2,spp:90,q:.8,film:'linear',exposure:1.,shadow:[.6,.4],shade:.75,light:{lamp:[-3.2,3.4,3.4],r:.9,i:33,e:[1,.90,.78],amb:[.36,.36,.37]},glsl:HEAD({CATCH:'(uPart<.5)',TMAX:'5.'})+`
 float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
 float slab(vec3 p,float d2,float z,float th){return max(d2,abs(p.z-z)-th);}
 vec2 map(vec3 p){vec2 r=vec2(uPart<.5?p.z:p.z+9.,0.);float w=.003*(fbm(p.xy*2.3)-.5);
  if(uPart<.5){float f=max(tri(p.xy,vec2(-1.2,.62),vec2(.0,-.02),vec2(-1.2,-.62)),-10.)-.035;float g=tri(p.xy,vec2(1.2,.62),vec2(.0,-.02),vec2(1.2,-.62))-.035;
   float a=slab(p,f,.010+.007*smoothstep(-1.,0.,p.x)+w,.0022),b=slab(p,g,.017+.007*smoothstep(1.,0.,p.x)+w,.0022);
   float k=tri(p.xy,vec2(-1.22,-.62),vec2(1.22,-.62),vec2(0.,.085))-.04;float z=.030+.012*smoothstep(-.5,.1,p.y)+w;float e=slab(p,k,z,.0022);
   float m=min(a,min(b,e));return m<r.x?vec2(m,1.):r;}
  if(uPart<1.5){float k=tri(p.xy,vec2(-1.17,.60),vec2(1.17,.60),vec2(0.,-.115))-.05;float z=.020+.020*smoothstep(.4,-.2,p.y)+w;float e=slab(p,k,z,.0024);return e<r.x?vec2(e,1.):r;}
  float k=tri(p.xy,vec2(-1.17,-.60),vec2(1.17,-.60),vec2(0.,.115))-.05;float e=slab(p,k,.012,.003);float l=slab(p,k+.055,.0165,.0018);float m=min(e,l);return m<r.x?vec2(m,l<e?2.:1.):r;}
 void camera(vec2 uv,out vec3 o,out vec3 d){float hy=uPart<.5?.5:.34,cy=uPart<.5?0.:uPart<1.5?.16:-.16;o=vec3((uv.x-.5)*2.,(uv.y-.5)*2.*hy+cy,1.6);d=vec3(0,0,-1);} ${ROOM.replace('*1.1','*.35')}
 Mat shade(float id,vec3 p,vec3 n){if(id>1.5){vec2 q=p.xy*vec2(9.,9.);vec2 c=vec2(mod(floor(q.y),2.)*.5,0.);vec2 g=fract(q+c)-.5;float s=texture(uMark,clamp(g*1.5+.5,0.,1.)).r;float m=smoothstep(.02,-.02,s);return Mat(mix(vec3(.010,.028,.13),vec3(.030,.085,.34),m),.45,.04,0.,0.,vec3(0));}${PAPER}}`},
 stamp:{w:1100,h:1100,down:2,spp:140,q:.78,exposure:1.25,shadow:null,light:{lamp:[-3.4,3.6,5.2],r:1.,i:46,amb:[.035,.04,.055]},ground:'#26314a',glsl:HEAD({TMAX:'14.',CATCH:'false',STEPK:'.6',EPS:'.0008',NEPS:'.002'})+`
 float prof(float z){return z;}
 vec2 map(vec3 p){p.xy-=vec2(.0,.0);vec3 q=p;q.yz=rot(-.20)*q.yz;q.xz=rot(-.16)*q.xz;float r=length(q.xy),z=q.z;
  float disc=max(r-.80,abs(z-.14)-.14)-.02;disc=max(disc,-(length(vec2(r-.80,z-.17))-.045));
  float neck=max(r-(.26+.30*pow(clamp(1.-(z-.26)/.5,0.,1.),3.)),abs(z-.55)-.32);
  float col=length(max(vec2(r-.33,abs(z-.90)-.06),0.))-.035;col=min(col,length(vec2(r-.33,z-1.03))-.035);
  float brass=min(smin(disc,neck,.05),col);
  float h=clamp((z-1.05)/1.75,0.,1.);float w=r-(.25+.23*sin(pow(h,.8)*2.55)*(.55+.45*h));float wood=max(w*.75,max(1.05-z,z-2.44));vec3 c=q-vec3(0,0,2.42);float cap=length(c*vec3(1,1,.92))-.372;wood=smin(wood,cap*.7,.16);
  return brass<wood?vec2(brass,1.):vec2(wood,2.);}
 void camera(vec2 uv,out vec3 o,out vec3 d){o=vec3(0,0,8.2);d=normalize(vec3((uv-.5)*2.*1.62,-8.2+.9));}
 ${ROOM}
 Mat shade(float id,vec3 p,vec3 n){if(id<1.5)return Mat(vec3(.86,.60,.26),.2+.12*fbm(p.xy*14.),.5,1.,0.,vec3(0));vec3 q=p;q.yz=rot(-.20)*q.yz;q.xz=rot(-.16)*q.xz;float g=fbm(vec2(q.x*9.+2.*fbm(q.yz*1.5),q.z*.9+q.y*1.3));g=smoothstep(.25,.75,g);return Mat(mix(vec3(.030,.011,.006),vec3(.12,.045,.020),g),.16,.05,0.,0.,vec3(0));}`},
 pen:{w:2000,h:260,down:2,spp:140,q:.8,exposure:1.2,shadow:null,light:{lamp:[-3.2,3.,3.6],r:.8,i:36,amb:[.04,.045,.06]},ground:'#ece3d3',glsl:HEAD({CATCH:'false',STEPK:'.6',EPS:'.0004',NEPS:'.0009'})+`
 float bar(float x){return x<-.62?mix(.066,.092,smoothstep(-1.06,-.66,x)):.108-.016*smoothstep(.2,1.4,x);}
 vec2 map(vec3 p){float x=p.x,r=length(p.yz);
  float grip=max((r-(bar(min(x,-.63))+.010*exp(-sq((x+1.03)/.03))))*.8,max(-1.05-x,x+.62));
  float e=x-1.36;float barrel=x<1.36?max((r-bar(max(x,-.62)))*.8,-.61-x):length(vec3(e,p.yz))-bar(1.36);
  float ring=length(max(vec2(r-.106,abs(x+.615)-.016),0.))-.006;ring=min(ring,length(max(vec2(r-.104,abs(x-1.05)-.007),0.))-.004);ring=min(ring,length(max(vec2(r-.1035,abs(x-1.10)-.018),0.))-.004);
  float t=clamp((x+1.5)/.5,0.,1.);float hw=.012+.073*pow(sin(min(t*1.35,1.)*1.5708),1.5)*(1.-.25*smoothstep(.75,1.,t));
  float top=.052*smoothstep(-.02,.5,t)-.0-p.y*p.y*3.2+.004;float nib=max(abs(p.y)-hw,abs(p.z-top)-.006);nib=max(nib,max(-1.5-x,x+.99));
  nib=max(nib,-(length(vec2(x+1.19,p.y))-.0125));if(x<-1.19)nib=max(nib,-(max(abs(p.y)-.0019,-(p.z-top)-.002)));
  float feed=max(length(vec2(p.y,p.z+.012))-.040*smoothstep(-1.47,-1.1,x),max(-1.44-x,x+.99));
  vec2 m=vec2(min(grip,barrel),1.);if(ring<m.x)m=vec2(ring,2.);if(nib*.6<m.x)m=vec2(nib*.6,3.);if(feed<m.x)m=vec2(feed,1.);return m;}
 ${TOP(1.56,.2028)} ${ROOM.replace('*1.1','*2.4')}
 Mat shade(float id,vec3 p,vec3 n){if(id>2.5)return Mat(vec3(.95,.72,.36),.15,.5,1.,0.,vec3(0));if(id>1.5)return Mat(vec3(.93,.70,.34),.13,.5,1.,0.,vec3(0));return Mat(vec3(.006,.010,.030),.07,.05,0.,0.,vec3(0));}`},
 desk:{w:2400,h:520,down:1,spp:140,q:.62,exposure:1.0,shadow:null,light:{lamp:[-7.6,4.6,2.2],r:.9,i:62,amb:[.012,.013,.018]},ground:'#2a3650',glsl:HEAD({TMAX:'40.',CATCH:'false',STEPS:220,STEPK:'.8',EPS:'.0012',NEPS:'.003',BOUNCES:7,CLAMP:'10.'})+`
 #define BACKDROP
 float stack(vec3 p){float d=1e3;for(int i=0;i<5;i++){float f=float(i);vec3 q=p-vec3(.05*sin(f*2.3),.035+.062*f,.04*cos(f*1.7));q.xz=rot(.34+.05*sin(f*3.1))*q.xz;d=min(d,box(q,vec3(1.02,.022+.006*sin(q.x*3.),.50),.018));}return d;}
 float well(vec3 p){vec3 q=p-vec3(4.0,.0,-.35);float o=box(q-vec3(0,.36,0),vec3(.42,.36,.42),.10);float n=cyl(q-vec3(0,.80,0),.20,.12,.02);return smin(o,n,.06);}
 float ink(vec3 p){vec3 q=p-vec3(4.0,.0,-.35);return box(q-vec3(0,.29,0),vec3(.33,.20,.33),.06);}
 float cap(vec3 p){vec3 q=p-vec3(4.0,.0,-.35);float k=cyl(q-vec3(0,.96,0),.25,.13,.03);return k+.004*sin(atan(q.z,q.x)*44.)*step(abs(q.y-.96),.10);}
 float stick(vec3 p,vec3 c,float a){vec3 q=p-c;q.xz=rot(a)*q.xz;return box(q,vec3(.72,.062,.062),.022);}
 vec2 map(vec3 p){if(gIn<0.){float a=-well(p),b=ink(p);return b<a?vec2(b,7.):vec2(a,6.);}
  vec2 m=vec2(p.y,0.);if(p.z<-1.9)m.x=max(p.y,-1.9-p.z);
  float rail=box(p-vec3(0,.10,-2.05),vec3(30,.17,.13),.035);rail=min(rail,box(p-vec3(0,.02,-1.88),vec3(30,.09,.07),.03));if(rail<m.x)m=vec2(rail,4.);
  float sn=p.y-(.13+.30*fbm(vec2(p.x*.6,p.z*.4+4.))+.05*fbm(p.xz*4.)-sq(max(-2.62-p.z,0.))*2.4-sq(max(p.z+2.45,0.))*.9);sn=max(sn*.55,p.z+2.19);sn=max(sn,-3.5-p.z);if(sn<m.x)m=vec2(sn,5.);
  float s=box(p-vec3(-4.0,.2,-.2),vec3(1.4,.4,1.0),0.);if(s<.3){s=stack(p-vec3(-4.05,0.,-.25));}if(s<m.x)m=vec2(s,1.);
  float w=box(p-vec3(4.0,.5,-.35),vec3(.5,.7,.5),0.);if(w<.3)w=well(p);if(w<m.x)m=vec2(w,6.);
  float i=box(p-vec3(4.0,.5,-.35),vec3(.5,.7,.5),0.);if(i<.3){float k=cap(p);if(k<m.x)m=vec2(k,8.);}
  float a=min(stick(p,vec3(5.35,.066,.22),.42),min(stick(p,vec3(5.42,.066,.44),.30),stick(p,vec3(5.36,.19,.33),.62)));if(a<m.x)m=vec2(a,9.);
  return m;}
 void camera(vec2 uv,out vec3 o,out vec3 d){vec2 q=(uv-.5)*2.;vec3 ro=vec3(0,3.0,8.4),ta=vec3(0,.12,-.55);vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);d=normalize(f+r*q.x*.755+u*q.y*.755*520./2400.);float fd=8.9;vec3 at=ro+d*fd/dot(d,f);float an=6.283*rnd(),ra=.10*sqrt(rnd());o=ro+(r*cos(an)+u*sin(an))*ra;d=normalize(at-o);}
 vec3 sky(vec3 o,vec3 d){float t=(-9.-o.z)/d.z;vec3 h=o+d*t;vec2 uv=vec2(h.x/30.+.5,(h.y+2.6)/17.);if(uv.y>1.)uv.y=1.;if(uv.x<0.||uv.x>1.||uv.y<0.)return vec3(.03,.05,.09);return texture(uCity,uv).rgb*1.5;}
 vec3 env(vec3 o,vec3 d){if(d.z<-.02&&o.z>-6.)return sky(o,d);return uAmb+vec3(.10,.055,.025)*max(0.,.6-d.y)*.5;}
 vec4 backdrop(vec3 o,vec3 d){return vec4(0);}
 Mat shade(float id,vec3 p,vec3 n){
  if(id<.5){float g=fbm(vec2(p.x*.32+.5*fbm(p.xz*.6),p.z*5.5));float f=fbm(vec2(p.x*1.6,p.z*34.));float k=smoothstep(.25,.8,g*.75+f*.35);vec3 a=mix(vec3(.030,.013,.007),vec3(.135,.062,.028),k);return Mat(a,.20+.14*f,.045,0.,0.,vec3(0));}
  if(id<1.5)return Mat(vec3(.80,.735,.625),.8,.03,0.,0.,vec3(0));
  if(id<4.5)return Mat(vec3(.055,.040,.030)*(.8+.4*fbm(p.xy*vec2(.8,9.))),.34,.045,0.,0.,vec3(0));
  if(id<5.5)return Mat(vec3(.84,.87,.92),.85,.03,0.,0.,vec3(.018,.030,.062));
  if(id<6.5)return Mat(vec3(.95,.97,.98),.02,.04,0.,1.,vec3(0));
  if(id<7.5)return Mat(vec3(.004,.02,.12),.08,.04,0.,0.,vec3(.004,.016,.10)*(.35+1.3*smoothstep(.1,.5,p.y)));
  if(id<8.5)return Mat(vec3(.012,.012,.014),.28,.05,0.,0.,vec3(0));
  return Mat(vec3(.016,.075,.42),.26,.05,0.,0.,vec3(0));}`},
 frame:{w:1200,h:800,down:2,spp:110,q:.7,exposure:1.,shadow:null,light:{lamp:[-3.0,-1.6,2.6],r:.5,i:26,amb:[.02,.022,.03]},ground:'#2a3650',glsl:HEAD({CATCH:'false',STEPK:'.5'})+`
 float hf(vec2 p){vec2 e=vec2(1.5,1.)-abs(p);float d=min(e.x,e.y);float h=.30-.05*smoothstep(.070,.078,d)-.03*smoothstep(.095,.100,d)-.06*smoothstep(.100,.118,d)+.02*smoothstep(.118,.124,d);return h;}
 vec2 map(vec3 p){vec2 e=vec2(1.5,1.)-abs(p.xy);return vec2(max((p.z-hf(p.xy))*.6,min(e.x,e.y)-.137),1.);}
 ${TOP(1.5,1)} ${ROOM.replace('*1.1','*.8')}
 #define BACKDROP
 vec4 backdrop(vec3 o,vec3 d){return vec4(0);}
 Mat shade(float id,vec3 p,vec3 n){vec2 e=vec2(1.5,1.)-abs(p.xy);vec2 q=e.x<e.y?p.yx:p.xy;return Mat(vec3(.060,.042,.030)*(.75+.5*fbm(q*vec2(1.5,26.))),.36,.045,0.,0.,vec3(0));}`},
}
