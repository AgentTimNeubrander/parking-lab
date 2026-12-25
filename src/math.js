export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const rad = x => x * Math.PI / 180;
export const deg = x => x * 180 / Math.PI;
export const angleDiff = (a, b) => Math.atan2(Math.sin(a-b), Math.cos(a-b));
export const lerp = (a,b,t) => a+(b-a)*t;
export function localPoint(p, x, y) {
  const a = rad(p.headingDeg ?? 0), c=Math.cos(a),s=Math.sin(a);
  return {x:p.x+x*c+y*s,y:p.y-x*s+y*c};
}
export function corners(r, margin=0) {
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>localPoint(r,x*(r.width/2+margin),y*(r.length/2+margin)));
}
export function contains(r,p,margin=0) {
  const a=rad(r.headingDeg||0),dx=p.x-r.x,dy=p.y-r.y;
  return Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<=r.width/2-margin && Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<=r.length/2-margin;
}
export function overlap(a,b,margin=0) {
  const A=corners(a,margin),B=corners(b);
  for(const r of [a,b]) for(const t of [-rad(r.headingDeg||0),-rad(r.headingDeg||0)+Math.PI/2]){
    const c=Math.cos(t),s=Math.sin(t),pa=A.map(p=>p.x*c+p.y*s),pb=B.map(p=>p.x*c+p.y*s);
    if(Math.max(...pa)<=Math.min(...pb)||Math.max(...pb)<=Math.min(...pa))return false;
  }
  return true;
}
export const footprint=(state,v)=>({x:state.x,y:state.y,width:v.widthM,length:v.lengthM,headingDeg:state.headingDeg});
export function rng(seed) { let a=seed>>>0; const f=()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};f.state=()=>a>>>0;return f; }
export const clone = x => JSON.parse(JSON.stringify(x));
