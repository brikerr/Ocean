// Run with Node after changing a mesh. Bake soft contact shading from 64 directions.
// Each orthographic projection records the first surface along every ray.
const fs=require("fs");
global.window=global;
global.THREE=require("./vendor/three-r128.min.js");
require("./specimens.js");
require("./stories.js");
function bake(g){
 const p=g.attributes.position.array, n=g.attributes.normal.array, index=g.index.array;
 const count=p.length/3, size=640, scale=(size-4)/(2*g.boundingSphere.radius);
 const x=new Float32Array(count),y=x.slice(),z=x.slice(),shade=x.slice(),weights=x.slice();
 const map=new Float32Array(size*size);
 const {sqrt,abs,min,max,floor,ceil}=Math,center=g.boundingSphere.center;
 for(let pass=0;pass<64;pass++){
  let h=(pass+.5)/32-1,r=sqrt(1-h*h),t=2.39996322973*pass,cs=Math.cos(t),sn=Math.sin(t);
  map.fill(-1e5);
  for(let i=0,k=0;i<count;i++,k+=3){
   let a=p[k]-center.x,b=p[k+1]-center.y,c=p[k+2]-center.z,proj=a*cs+c*sn;
   x[i]=(c*cs-a*sn)*scale+size/2;
   y[i]=(b*r-proj*h)*scale+size/2;
   z[i]=(proj*r+b*h)*scale
  }
  for(let j=0;j<index.length;j+=3){
   let a=index[j],b=index[j+1],c=index[j+2],u=x[a],v=y[a];
   let lo=ceil(min(u,x[b],x[c])),hi=floor(max(u,x[b],x[c])),bot=ceil(min(v,y[b],y[c])),top=floor(max(v,y[b],y[c]));
   let dx=x[b]-u,dy=y[b]-v,ex=x[c]-u,ey=y[c]-v,det=dx*ey-dy*ex;
   if(abs(det)<.0001)continue;
   dx/=det;dy/=det;ex/=det;ey/=det;
   for(let row=bot;row<=top;row++)for(let col=lo;col<=hi;col++){
    let s=(col-u)*ey-(row-v)*ex,t=(row-v)*dx-(col-u)*dy;
    if(s<0||t<0||s+t>1)continue;
    let off=row*size+col;
    map[off]=max(map[off],z[a]+s*(z[b]-z[a])+t*(z[c]-z[a]))
   }
  }
  for(let i=0,k=0;i<count;i++,k+=3){
   let d=abs((n[k]*cs+n[k+2]*sn)*r+n[k+1]*h);
   // Two-sided fins and some lofts have reversed winding. Count both
   // hemispheres and compensate for the object's own back surface.
   let diff=map[Math.round(x[i])+Math.round(y[i])*size]-z[i];
   weights[i]+=d;
   if(diff>1.1/max(.2,d))shade[i]+=d*min(1,diff/3)
  }
 }
 let out=Buffer.alloc(count);
 for(let i=0;i<count;i++){
  let f=shade[i]/(weights[i]||1);
  out[i]=Math.round(255*(1-.73*max(0,2*f-1.025)));
 }
 return out.toString('base64')
}
let data={};
for(const id of Object.keys(oceanStories)) data[id]=bake(oceanSpecimen(id));
fs.writeFileSync(__dirname+'/occlusion.js','window.oceanOcclusion='+JSON.stringify(data)+';\n');
console.log('Baked',Object.keys(data).length,'meshes');
