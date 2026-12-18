function pos(rows,k){
 const n=rows.length,s=new Float64Array(n),counts=new Uint8Array(n)
 for(let j=0;j<=n-48;j++){
 let r=0,g=0,b=0
 for(let i=j;i<j+48;i++){r+=rows[i][k];g+=rows[i][k+1];b+=rows[i][k+2]}
 if(Math.min(r,g,b)<=0)continue
 let x=[],y=[],xx=0,yy=0
 for(let i=j;i<j+48;i++){
 let R=rows[i][k]/r,G=rows[i][k+1]/g,B=rows[i][k+2]/b
 let a=48*(G-B),d=48*(G+B-2*R)
 xx+=a*a;yy+=d*d;x.push(a);y.push(d)
 }
 let alpha=Math.sqrt(xx/(yy+1e-18))
 for(let i=0;i<48;i++){s[i+j]+=x[i]+alpha*y[i];counts[i+j]++}
 }
 return s.map((v,i)=>v/(counts[i]||1))
}
function filter(a,hz,high){
 const w=2*Math.PI*hz/30,c=Math.cos(w),q=Math.sin(w)/Math.SQRT2
 let b=(1+(high?c:-c))/2,x1=0,x2=0,y1=0,y2=0
 return a.map(x=>{let y=(b*(x+(high?-2:2)*x1+x2)+2*c*y1-(1-q)*y2)/(1+q)
 x2=x1;x1=x;y2=y1;y1=y;return y})
}
function peak(s){
 const a=s.slice(-600).map((v,i)=>v*(1-Math.cos(2*Math.PI*i/599)))
 let max=0,sum=0,bpm=0
 for(let f=42;f<=180;f++){
 let re=0,im=0,w=f*Math.PI/900
 for(let i=0;i<a.length;i++){re+=a[i]*Math.cos(w*i);im+=a[i]*Math.sin(w*i)}
 const power=re*re+im*im;sum+=power
 if(power>max){max=power;bpm=f}
 }
 return max>1e-8&&max/sum>.067?bpm:0
}
function analyze(data){
 const last=data.at(-1)[0],n=Math.min(900,Math.floor((last-data[0][0])*30+1e-6)+1)
 if(n<48)return null
 let j=1,rows=[]
 for(let i=0;i<n;i++){
 let t=last-(n-1-i)/30
 while(j<data.length-1&&data[j][0]<t)j++
 let a=data[j-1],b=data[j],u=(t-a[0])/(b[0]-a[0])
 rows.push(a.map((v,k)=>v+(b[k]-v)*u))
 }
 let signals=[1,4,7].map(k=>filter(filter(pos(rows,k),.7,true),3,false))
 let bpms=signals.map(s=>n>=600?peak(s):0)
 const valid=bpms.filter((f,i)=>f&&bpms.some((g,j)=>i!==j&&Math.abs(g-f)<=4))
 let bpm=valid.length?Math.round(valid.reduce((a,b)=>a+b)/valid.length):0
 let avg=signals[0].map((_,i)=>signals.reduce((a,s)=>a+s[i],0)/3)
 return {rows,signals,avg,bpm,bpms}
}
