// Offline scanline renderer. Units are half-resolution textile texels.
// Sweep from headboard to foot for correct occlusion by raised knit edges.
#include <cstdio>
#include <cmath>
#include <algorithm>
#include <cstdlib>
using namespace std;
constexpr int W=1672,H=941;
struct Color{float r,g,b;Color operator+(Color c)const{return{r+c.r,g+c.g,b+c.b};}Color operator*(float f)const{return{r*f,g*f,b*f};}};
Color room[H][W],cloth[H][W];
Color paper[H][W];
float depth[H][W];
void load(const char* name,Color t[][W]){
 FILE*f=fopen(name,"rb");
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)t[y][x]={(float)getc(f),(float)getc(f),(float)getc(f)};
 fclose(f);
}
float ramp(float t){t=clamp(t,0.f,1.f);return t*t*(3-2*t);}
float mirror(float x,float n){return abs(remainderf(x,2*n));}
template<typename T>T sample(T tex[][W],float x,float y){
 x=clamp(2*x,0.f,W-1.01f);y=clamp(2*y,0.f,H-1.01f);
 int i=x,j=y;float u=x-i,v=y-j;
 return (tex[j][i]*(1-u)+tex[j][i+1]*u)*(1-v)+(tex[j+1][i]*(1-u)+tex[j+1][i+1]*u)*v;
}
int main(int argc,char**argv){
 load("/tmp/bed",room);
 FILE*src=fopen("/tmp/sheet","rb");for(int y=0;y<820;y++)for(int x=0;x<941;x++)paper[y][x]={(float)getc(src),(float)getc(src),(float)getc(src)};load("/tmp/baby",cloth);
 fread(depth,1,sizeof depth,fopen("/tmp/height","rb"));
 bool phone=atoi(argv[1]);int w=phone?900:1672,h=phone?1600:940;
 unsigned char *out=new unsigned char[w*h*3];
 for(int frame=atoi(argv[2]);frame<=atoi(argv[3]);frame+=atoi(argv[4])){
 float t=frame/120.f;
 float pitch=.423f+1.147796f*t,s=sinf(pitch),c=cosf(pitch);
 float k0=phone?1.24f: .78f,k1=phone?1.22f:2.f;
 float k=k0*powf(k1/k0,t);
 float x0=phone?(.386f+.016f*t)*w:(.573f-.031f*t)*w;
 float y0=phone?(.696f-.031f*t)*h:(.696f-.224f*t)*h;
 float backdrop=k/.39f;
 #pragma omp parallel for schedule(static)
 for(int ix=0;ix<w;ix++){
 Color accum[1600]={};
 for(float sub:{.25f,.75f}){
 Color column[3200]={}; float dx=(ix+sub-x0)/k;
 float last=-10000;Color prev={};
 for(float d=-6000;d<900;d+=d<-1500?1.f:.5f){
 float denom=1-d*c/2600;
 float u=453+dx*denom,v=222+d;
 float z=.22f*((v>93&&v<352&&u>270&&u<800)?sample(depth,u,v):0);
 float y=y0+k*(d*s-z*c)/(denom-z*s/2600);
 float back=-426-(phone?420*ramp(t):0); if(d<back)y=y0+k*back*s/(1-back*c/2600)+(d-back)*k*.4f;
 if(y<0){last=y;continue;}
 if(y>h+6)break;
 float den0=1-d*.9118f/2600;
 float extra=phone?420*ramp(t):0;
 float ry=327+(.160f*(d+extra*ramp((-d-150)/276))-.39f*z*.9118f)/den0,rx=479+.39f*(u-453)/den0;
 ry-=6.65f*ramp(t/.5f)*ramp((d-35)/125)*ramp((380-d)/220);
 // The wall and pillows meet the mattress at its back edge.
 if(d< -426-extra){
   float horizon=y0+k*((-426-extra)*s)/(1+(426+extra)*c/2600);
   ry=268+(y-horizon)/backdrop;
   rx=479+(ix+sub-x0)/backdrop;
 }
 if(ry>410)ry=410+(ry-410)*(1-.28f*t);
 float edge=clamp((ry-268)*.95f,0.f,120.f);
 float alpha=ramp((rx-76+edge)/40)*ramp((660+edge-rx)/40)*ramp((ry-268)/24)*ramp((408-ry)/17);
 if(phone)alpha=ramp((d+426+extra)/142)*ramp((408-ry)/17);
 // Register the close knit detail before the surrounding sheet.
 float garment=ramp((u-170)/90)*ramp((828-u)/34)*ramp((v-60)/40)*ramp((380-v)/30);
 float handoff=ramp((t-.035f)/.30f);
 float seam=ramp((v+120)/90)*ramp((140-v)/34);
 float bedding=ramp(t/.84f);
 alpha*=seam*ramp(t/.225f)+(1-seam)*(garment*handoff+(1-garment)*bedding);
 Color color={};
 if(alpha<1)color=sample(room,rx,ry)*(1-alpha);
 if(alpha>0){
   // Correct for the natural offsets of the two booties at the low angle.
   float toe=ramp((u-627)/45)*(1-ramp((u-802)/33))*ramp((v-65)/40)*ramp((370-v)/44)*(1-ramp(t/.7f));
   u-=toe*(12-6*ramp((u-710)/48));
   v-=toe*(24-26*ramp((u-710)/48));
   float x=u<0?mirror(u,205):u>835?835-mirror(u-835,31):u;
   float stripe=26*ramp((v+30)/48)*ramp((102-v)/60)*(1-ramp((t-.23f)/.7f));
   v+=stripe;
   float yy=v<0?mirror(v,39):v>469?469-mirror(v-469,77):v;
   Color fabric=sample(cloth,x,yy);
   float blank=max(ramp(-v/36),max(ramp((u-808)/27),ramp((170-u)/230)))*(1-ramp((v-10)/37)+ramp((v-65)/40)*(1-ramp((v-348)/34)));
   if(blank>0){
    Color sheet=sample(paper,mirror(u*.49f-82,469),mirror(268+v*.63f,407));
    fabric=fabric*(1-blank)+sheet*blank;
   }
   if(v>=382 && (u<0||u>835)){
    float m=ramp(max(-u,u-835)/12);
    fabric=fabric*(1-m)+sample(cloth,mirror(u,833),yy)*m;
   }
   // Keep the original textile luminance.

   color=color+fabric*alpha;
 }
 // Project near faces over the sheet. Two subpixel samples per axis.
 int first=max(0,(int)ceilf(last*2-.5f)),end=min(h*2,(int)ceilf(y*2-.5f));
 for(int j=first;j<end;j++){
 float f=(.5f*j+.25f-last)/(y-last);
 Color p=prev*(1-f)+color*f;
 column[j]=p;
 }
 last=y;prev=color;
 }
 for(int j=0;j<h;j++)accum[j]=accum[j]+(column[2*j]+column[2*j+1])*.25f;
 }
 for(int iy=0;iy<h;iy++){
 Color a=accum[iy];unsigned char*p=out+3*(iy*w+ix);
 p[0]=min(255.f,a.r+.5f);p[1]=min(255.f,a.g+.5f);p[2]=min(255.f,a.b+.5f);
 }
 }
 fwrite(out,1,w*h*3,stdout);
 }
}
