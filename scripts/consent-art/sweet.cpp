// The sweet of the cookie notice, seen from above: its relief, and light traced over it.
// clang++ -O3 -std=c++17 sweet.cpp -o sweet && ./sweet whole.pam 0 236 400 && ./sweet bitten.pam 1 236 400
// (bitten or not, side in pixels, samples per pixel). The PAM files, with alpha, are what `public/textures/consent/sweet*.webp` hold.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <thread>
#include <algorithm>
using namespace std; typedef float F;
struct V{F x,y,z;}; static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static V operator*(V a,F k){return{a.x*k,a.y*k,a.z*k};} static V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V norm(V a){return a*(1/sqrtf(dot(a,a)));}
static F cl(F v,F a=0,F b=1){return v<a?a:v>b?b:v;} static F sm(F a,F b,F v){F t=cl((v-a)/(b-a));return t*t*(3-2*t);} static F mix(F a,F b,F t){return a+(b-a)*t;} static V mix(V a,V b,F t){return a*(1-t)+b*t;}
static F hs(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;h^=h>>16;return(h&0xffffff)/16777216.f;}
static F ns(F x,F y,int s){int i=floorf(x),j=floorf(y);F f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hs(i,j,s),hs(i+1,j,s),f),mix(hs(i,j+1,s),hs(i+1,j+1,s),f),g);}
static F fbm(F x,F y,int s,int o){F a=.5,r=0,n=0;for(int i=0;i<o;i++){r+=a*ns(x,y,s+i);n+=a;a*=.52;F t=x*1.62-y*1.21;y=x*1.21+y*1.62;x=t;}return r/n;}
static void wor(F x,F y,int s,F&d1,F&d2,F&id){d1=d2=9;int i=floorf(x),j=floorf(y);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){F u=i+a+hs(i+a,j+b,s)-x,v=j+b+hs(i+a,j+b,s+7)-y,d=sqrtf(u*u+v*v);if(d<d1){d2=d1;d1=d;id=hs(i+a,j+b,s+13);}else if(d<d2)d2=d;}}
const F R=52,TALL=42,SPAN=116;int N=1160;F CELL=SPAN/1160;vector<F>H;vector<V>A;vector<F>SS;F TOP=0;bool bite;
static F biteDepth(F x,F y){ // >0 dentro del mordisco
  F cx=.70f*R*1.10f,cy=-.71f*R*1.10f,dx=x-cx,dy=y-cy,an=atan2f(dy,dx);
  return 37.5f+3.6f*fabsf(cosf(an*3.6f+.5f))-hypotf(dx,dy)+(fbm(x*.5f,y*.5f,77,3)-.5f)*4.2f;}
static void shape(){H.assign(N*N,0);A.assign(N*N,V{});SS.assign(N*N,0);
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=(i+.5f)*CELL-SPAN/2,y=(j+.5f)*CELL-SPAN/2,an=atan2f(y,x),rad=hypotf(x,y);
  F wob=1+.010f*sinf(an*2+1)+.008f*sinf(an*3+4)+.005f*sinf(an*5+2)+.004f*sinf(an*9)+.012f*(fbm(cosf(an)*7+9,sinf(an)*7+9,4,3)-.5f),q=rad/(R*wob);
  F z=0;V al={.90f,.885f,.855f};F ss=.15f;
  if(q<1){z=TALL*(.80f*powf(1-powf(q,8),.42f)+.20f*powf(1-powf(q,2.6f),.62f));
   z+=(fbm(x*.045f,y*.045f,11,3)-.5f)*5.5f*sm(1,.6f,q);
   // grietas del canto hacia dentro
   F warp=(fbm(x*.10f,y*.10f,21,3)-.5f)*9,wa=an*7.2f+warp*.32f,cr=fabsf(ns(wa+40,rad*.012f,31)-.5f)*2,crk=sm(.085f,.0f,cr)*sm(.50f,.86f,q+(ns(an*3+8,2,8)-.5f)*.34f);
   F d1,d2,id;wor(x*.075f+warp*.1f,y*.075f+warp*.08f,41,d1,d2,id);F net=sm(.075f,0,d2-d1)*sm(.40f,.62f,fbm(x*.03f+3,y*.03f,51,2));
   F crack=cl(crk+net*.55f);z-=crack*(2.2f+2.6f*sm(.6f,1,q));
   F gr=fbm(x*.9f,y*.9f,61,4)-.5f,pit;wor(x*.55f,y*.55f,71,d1,d2,pit);F hole=pit>.72f?sm(.36f,.1f,d1):0;
   z+=gr*1.5f-hole*.9f;
   F toast=cl(fbm(x*.05f+9,y*.05f+2,81,3)*1.5f-.35f)*.55f+sm(.55f,.97f,q)*.85f;
   V dough={.78f,.565f,.31f},brown={.52f,.285f,.105f};al=mix(dough,brown,cl(toast));al=al*(.90f+.34f*(gr+.35f));al=mix(al,V{.40f,.225f,.09f},crack*.55f+hole*.35f);
   F aid;wor(x*.13f+2,y*.13f+9,91,d1,d2,aid);if(aid>.86f){F m=sm(.27f,.20f,d1+(fbm(x*.5f,y*.5f,97,2)-.5f)*.35f);al=mix(al,V{.50f,.27f,.11f},m*.7f);z+=m*.6f;}
   wor(x*.42f,y*.42f,95,d1,d2,aid);if(aid>.93f)al=mix(al,V{.25f,.12f,.05f},sm(.25f,.12f,d1)*.8f);
   // azúcar glas: cae de arriba, se queda en lo llano y a montones
   F pat=fbm(x*.055f+31,y*.055f+7,101,4),dust=(.30f+.70f*sm(.42f,.66f,pat+.10f*(1-q)+.16f*(fbm(x*.42f,y*.42f,111,3)-.5f)))*sm(1.02f,.70f,q+.12f*(pat-.5f));
   F lump;wor(x*.62f+ns(x,y,5),y*.62f,121,d1,d2,lump);F fine=fbm(x*2.1f,y*2.1f,131,2);
   F cov=cl(dust*(1.12f+.5f*lump-.95f*fine)-crack*.8f-.06f);
   z+=cov*(.45f+1.25f*sm(.55f,.1f,d1)*lump+.5f*fine);al=mix(al,V{.955f,.945f,.93f},sm(.12f,.72f,cov)*.95f);ss=.7f;
   if(bite){F b=biteDepth(x,y);if(b>-1.6f){F wall=7+7.5f*fbm(x*.12f,y*.12f,141,2),t=b/wall,c1,c2,c3;wor(x*.27f+fbm(x*.3f,y*.3f,152,3)*2.4f,y*.27f+fbm(x*.3f+9,y*.3f,153,3)*2.4f,151,c1,c2,c3);F e1,e2,e3;wor(x*.8f+fbm(x*.8f,y*.8f,162,3)*1.8f,y*.8f+fbm(x*.8f+5,y*.8f,163,3)*1.8f,161,e1,e2,e3);
     F rough=(sm(.75f,.05f,c1)-.45f)*5.2f*(.5f+c3)+(sm(.7f,.05f,e1)-.45f)*2.1f+gr*1.8f;F zi=TALL*(1-powf(cl(t),.8f))*.97f+rough*sm(0,.12f,t)*sm(1.12f,.9f,t);
     if(t>=1)zi=0;if(b>0||zi<z){F edge=sm(-1.6f,.6f,b);z=mix(z,min(z,zi),edge);V in={.86f,.645f,.36f};in=in*(.84f+.24f*sm(.8f,.0f,e1)+.45f*gr);in=mix(in,V{.50f,.28f,.10f},sm(.45f,.85f,c1)*.4f);if(c3>.90f)in=mix(in,V{.55f,.29f,.11f},sm(.40f,.28f,c1)*.9f);if(c3<.09f)in=mix(in,V{.93f,.83f,.64f},sm(.42f,.28f,c1));al=mix(al,in,edge);}
     if(z<=0.02f){z=0;al={.90f,.885f,.855f};ss=.15f;}}}
   z=max(z,0.f);}
  H[j*N+i]=z;A[j*N+i]=al;SS[j*N+i]=ss;TOP=max(TOP,z);}
 }
static F hat(F x,F y){F u=(x+SPAN/2)/CELL-.5f,v=(y+SPAN/2)/CELL-.5f;int i=floorf(u),j=floorf(v);if(i<0||j<0||i>=N-1||j>=N-1)return 0;F f=u-i,g=v-j;return mix(mix(H[j*N+i],H[j*N+i+1],f),mix(H[(j+1)*N+i],H[(j+1)*N+i+1],f),g);}
static V nat(F x,F y){F e=CELL*1.2f;return norm(V{(hat(x-e,y)-hat(x+e,y))/(2*e),(hat(x,y-e)-hat(x,y+e))/(2*e),1});}
static V alb(F x,F y){int i=(x+SPAN/2)/CELL,j=(y+SPAN/2)/CELL;return i<0||j<0||i>=N||j>=N?V{.90f,.885f,.855f}:A[j*N+i];}
struct Rn{unsigned s;F operator()(){s^=s<<13;s^=s>>17;s^=s<<5;return(s&0xffffff)/16777216.f;}};
static bool march(V o,V d,V&hit){F st=.28f;F t=.12f;F prev=t;for(int k=0;k<900;k++){V p=o+d*t;if(d.z>0&&p.z>TOP)return false;if(fabsf(p.x)>SPAN*.9f||fabsf(p.y)>SPAN*.9f){if(d.z<0){F q=-o.z/d.z;hit=o+d*q;hit.z=0;return true;}return false;}
  F h=hat(p.x,p.y);if(p.z<h){F a=prev,b=t;for(int m=0;m<6;m++){F c=(a+b)/2;V r=o+d*c;if(r.z<hat(r.x,r.y))b=c;else a=c;}hit=o+d*a;return true;}
  prev=t;F gap=p.z-h;t+=max(st,min(gap*.35f,4.f));}return false;}
static V KEY=norm(V{.62f,-.40f,.675f}),SKY=norm(V{-.56f,-.5f,.66f});const V KC={.74f,.56f,.355f},SC={.125f,.18f,.31f},UC={.10f,.125f,.195f};
static V env(V d){F k=max(0.f,dot(d,SKY));V r=UC*.9f+SC*(1.9f*k*k);return r+V{.06f,.035f,.015f}*max(0.f,1-d.z*2);}
static V cosdir(V n,Rn&r){F u=r()*6.28318f,v=r(),q=sqrtf(v),w=sqrtf(1-v);V a=fabsf(n.x)>.5f?V{0,1,0}:V{1,0,0};V t=norm(V{a.y*n.z-a.z*n.y,a.z*n.x-a.x*n.z,a.x*n.y-a.y*n.x}),b={n.y*t.z-n.z*t.y,n.z*t.x-n.x*t.z,n.x*t.y-n.y*t.x};return norm(t*(cosf(u)*q)+b*(sinf(u)*q)+n*w);}
static V irr(V p,V n,Rn&r,int depth){V jit=norm(KEY+V{(r()-.5f)*.17f,(r()-.5f)*.17f,(r()-.5f)*.17f});V e={0,0,0},h;F c=dot(n,jit);if(c>0&&!march(p,jit,h))e=KC*c;V d=cosdir(n,r);if(march(p,d,h)){if(depth>0){h.z+=.03f;V m=nat(h.x,h.y);e=e+irr(h+m*.05f,m,r,depth-1)*alb(h.x,h.y);}}else e=e+env(d);return e;}
int main(int c,char**v){bite=atoi(v[2]);int n=atoi(v[3]),spp=atoi(v[4]);shape();vector<V>E(n*n),B(n*n);vector<F>al(n*n);F px=SPAN/n;vector<thread>T;
 for(int t=0;t<4;t++)T.emplace_back([&,t]{Rn r{unsigned(t*7919+17)};for(int j=t;j<n;j+=4)for(int i=0;i<n;i++){V e={0,0,0},b={0,0,0};F a=0;for(int s=0;s<spp;s++){F x=(i+r())*px-SPAN/2,y=(j+r())*px-SPAN/2;F h=hat(x,y);if(h>.35f)a+=1;V m=nat(x,y);e=e+irr(V{x,y,h+.03f}+m*.05f,m,r,3);b=b+alb(x,y);}E[j*n+i]=e*(1.f/spp);B[j*n+i]=b*(1.f/spp);al[j*n+i]=a/spp;}});for(auto&t:T)t.join();
 // la luz se reparte un poco por dentro de la masa
 auto blur=[&](F rad,int ch){vector<F>o(n*n);int k=ceilf(rad*2.5f);for(int j=0;j<n;j++)for(int i=0;i<n;i++){F s=0,w=0;for(int b=-k;b<=k;b++)for(int a=-k;a<=k;a++){int x=i+a,y=j+b;if(x<0||y<0||x>=n||y>=n)continue;F g=exp(-(a*a+b*b)/(2*rad*rad));V q=E[y*n+x];s+=g*(ch==0?q.x:ch==1?q.y:q.z);w+=g;}o[j*n+i]=s/w;}return o;};
 F u=n/SPAN;auto r0=blur(1.5f*u,0),g0=blur(.95f*u,1),b0=blur(.5f*u,2);FILE*f=fopen(v[1],"wb");fprintf(f,"P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",n,n);
 for(int i=0;i<n*n;i++){V e=E[i];F k=.38f;V l=V{mix(e.x,r0[i],k),mix(e.y,g0[i],k),mix(e.z,b0[i],k)}*B[i];auto t=[](F x){F y=1-expf(-x*2.25f);y=y<=.0031308f?y*12.92f:1.055f*powf(y,1/2.4f)-.055f;return(unsigned char)(cl(y)*255+.5f);};unsigned char o[4]={t(l.x),t(l.y),t(l.z),(unsigned char)(al[i]*255+.5f)};fwrite(o,1,4,f);}fclose(f);}
