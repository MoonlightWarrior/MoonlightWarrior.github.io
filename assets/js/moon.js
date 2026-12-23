/* Moon: real phase, real relief. Surface: NASA SVS CGI Moon Kit (LROC colour, LOLA elevation), public domain.
   Moon.elongation(date) -> degrees, 0 new, 90 first quarter, 180 full, 270 last quarter. _plugins/moon.rb holds the same series
   Moon.phase(e)         -> '기우는 달, 밝은 면 94%'
   Moon.load(src)        -> Promise; src is moon-map.webp: colour and the two slopes side by side
   Moon.draw(canvas,e,{tint:[r,g,b],earthshine:0..1,gain,relief}) -> paints canvas.width square, transparent outside the disc. 5 to 10 ms, so it can be animated */
const Moon=(()=>{
  const D=Math.PI/180, n=x=>((x%360)+360)%360; let M=null;
  function elongation(d){const T=(+d/864e5+2440587.5-2451545)/36525;
    const De=n(297.8501921+445267.1114034*T),Ms=n(357.5291092+35999.0502909*T),Mm=n(134.9633964+477198.8675055*T),F=n(93.272095+483202.0175233*T),s=x=>Math.sin(x*D);
    const moon=218.3164477+481267.88123421*T+6.288774*s(Mm)+1.274027*s(2*De-Mm)+.658314*s(2*De)+.213618*s(2*Mm)-.185116*s(Ms)-.114332*s(2*F)+.058793*s(2*De-2*Mm)+.057066*s(2*De-Ms-Mm)+.053322*s(2*De+Mm)+.045758*s(2*De-Ms)-.040923*s(Ms-Mm)-.03472*s(De)-.030383*s(Ms+Mm);
    const sun=280.46646+36000.76983*T+1.914602*s(Ms)+.019993*s(2*Ms)-.00569;return n(moon-sun)}
  const illuminated=e=>(1-Math.cos(e*D))/2;
  const N=['삭','초승달','상현달','차오르는 달','보름달','기우는 달','하현달','그믐달'];
  const name=e=>{e=n(e);return N[e<7||e>=353?0:e<83?1:e<97?2:e<173?3:e<187?4:e<263?5:e<277?6:7]};
  const phase=e=>{const q=Math.round(illuminated(e)*100);return`${name(e)}, 밝은 면 ${name(e)==='보름달'?q:Math.min(99,q)}%`};
  function load(src){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const S=i.height,c=document.createElement('canvas');c.width=S*3;c.height=S;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const p=x.getImageData(0,0,S*3,S).data,R=S/2-3;
      const nx=new Float32Array(S*S),ny=nx.slice(),nz=nx.slice(),al=nx.slice(),vz=nx.slice(),cv=nx.slice();
      for(let y=0;y<S;y++)for(let q=0;q<S;q++){const k=y*S+q,X=(q-(S-1)/2)/R,Y=((S-1)/2-y)/R,rr=Math.sqrt(X*X+Y*Y);cv[k]=Math.max(0,Math.min(1,(1-rr)*R+.5));if(!cv[k])continue;const sc=rr>.999?.999/rr:1,Z=Math.sqrt(1-Math.min(.998,X*X+Y*Y)*sc*sc);
        const at=o=>p[(y*S*3+q+o*S)*4],dx=(at(1)-128)/127*.35,dy=(at(2)-128)/127*.35;al[k]=at(0)/255;nx[k]=dx;ny[k]=dy;nz[k]=Z<.08?0:Math.max(-.6,Math.min(.6,-(dx*X+dy*Y)/Z));vz[k]=Z}
      M={S,R,nx,ny,nz,al,vz,cv};ok(M)};i.onerror=no;i.src=src})}
  function draw(cv,e,o={}){if(!M)return false;const {S,R}=M,{tint=[255,252,244],earthshine=.035,gain=1.75,relief=1.6}=o;const x=cv.getContext('2d');
    const t=draw.t||(draw.t=document.createElement('canvas'));if(t.width!==S){t.width=t.height=S}const tx=t.getContext('2d'),im=draw.i||(draw.i=tx.createImageData(S,S)),d=im.data;
    const sx=Math.sin(e*D),sz=-Math.cos(e*D); // sun direction in view space
    for(let y=0,k=0;y<S;y++)for(let q=0;q<S;q++,k++){const a=M.cv[k],j=k*4;if(!a){d[j+3]=0;continue}
      const X=(q-(S-1)/2)/R,Y=((S-1)/2-y)/R,Z=M.vz[k];let nx=X+M.nx[k]*relief,ny=Y+M.ny[k]*relief,nz=Z+M.nz[k]*relief;const L=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
      const geo=X*sx+Z*sz;let mu=(nx*sx+nz*sz)*L;if(geo<-.03)mu=0;else if(geo<.02)mu*=(geo+.03)/.05;if(mu<0)mu=0;const v=Math.max(.06,nz*L);
      let I=M.al[k]*(gain*2*mu/(mu+v)*.62+earthshine);I=I>1?1:I;I=Math.pow(I,1/1.12);d[j]=I*tint[0];d[j+1]=I*tint[1];d[j+2]=I*tint[2];d[j+3]=a*255}
    tx.putImageData(im,0,0);x.clearRect(0,0,cv.width,cv.height);x.imageSmoothingQuality='high';x.drawImage(t,0,0,cv.width,cv.height);return true}
  return{elongation,illuminated,phase,load,draw}})();
