const $=id=>document.getElementById(id),v=document.querySelector('video'),view=$('view'),graph=$('graph'),frame=document.createElement('canvas'),fc=frame.getContext('2d',{willReadFrequently:true})
let manual=false,spots=[],transform
const probe=document.createElement('canvas')
const gpu=!!(probe.getContext('webgl2')||probe.getContext('webgl'))
view.onclick=e=>{
 if(!active||!manual||!transform)return
 let [dx,dy,scale]=transform,b=view.getBoundingClientRect()
 let x=((url?e.clientX-b.left:b.right-e.clientX)-dx)/scale,y=(e.clientY-b.top-dy)/scale
 if(x<0||y<0||x>=frame.width||y>=frame.height)return
 if(spots.length===3){spots=[];reset();if(url)v.pause()}
 spots.push([x,y]);prev=-1
 if(spots.length===3){
 let d=Math.abs(spots[1][0]-spots[2][0])
 if(d<40||spots.some(([x,y])=>x<.3*d||y<.12*d||x>frame.width-.3*d||y>frame.height-.12*d)){
 spots=[];status('手動指定','画面の端を避けて額から指定し直してください');return}
 if(url)prev=-1
 }
}
let mesh,active=false,stream,url,run=0,rows=[],result=null,faces,prev=-1,checked=-1,miss=0,loc
function fit(canvas){
 let d=Math.min(2,devicePixelRatio),w=canvas.clientWidth,h=canvas.clientHeight
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=w*d;canvas.height=h*d}
 let ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);return [ctx,w,h]
}
function areas(p){
 let d=Math.abs(p[263][0]-p[33][0])
 return [151,50,280].map((i,j)=>[p[i][0],p[i][1],d*(j?.29:.57),d*.215])
}
function boxes(c,p){
 for(let [x,y,w,h] of areas(p)){
 c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,Math.min(6,h/3));c.fillStyle='#43ffd53d';c.strokeStyle='#65f7d8';c.lineWidth=1.5;c.fill();c.stroke()}
}
function idle(){
 let [c,w,h]=fit(view),size=h*.86
 let p=points.map(([x,y])=>[w/2+size*.335*Math.sin((x-.5)*2.84),h*.46+(y-.53)*size])
 c.lineWidth=.75
 for(let [a,b] of FACEMESH_TESSELATION){c.strokeStyle='rgba(132,212,242,'+(.12+.22*(1-2*Math.abs(points[a][0]-.5)))+')';c.beginPath();c.moveTo(...p[a]);c.lineTo(...p[b]);c.stroke()}
 for(let [x,y] of p){c.fillStyle='#afe8ffbc';c.beginPath();c.arc(x,y,size*.0036,0,7);c.fill()}
 c.strokeStyle='#90bbce';c.lineWidth=2
 for(let u of [-1,1])for(let z of [-1,1]){
 let x=w/2+u*size*.395,y=h*.46+z*size*.437;c.beginPath();c.moveTo(x-u*16,y);c.lineTo(x,y);c.lineTo(x,y-z*16);c.stroke()}
 boxes(c,p)
}
function chart(){
 let [c,w,h]=fit(graph)
 for(let i=0;i<=20;i++){c.strokeStyle=i%4?'#f0f3f6':'#dfe6ed';c.beginPath();c.moveTo(w*i/20,0);c.lineTo(w*i/20,h);c.stroke()}
 for(let i=0;i<=6;i++){c.strokeStyle='#e7edf2';c.beginPath();c.moveTo(0,h*i/6);c.lineTo(w,h*i/6);c.stroke()}
 c.beginPath();c.lineWidth=2;c.strokeStyle='#e43755'
 if(!result){c.setLineDash([5,5]);c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke();c.setLineDash([]);return}
 let a=result.avg.slice(-300),max=Math.max(.00001,...a.map(Math.abs))
 a.forEach((y,i)=>c.lineTo(w*(300-a.length+i)/299,h*(.5-.46*y/max)));c.stroke()
}
function status(s,h){$('state').textContent=s;$('hint').textContent=h}
function reset(){
 rows=[];result=null;loc=null;checked=-1;$('rate').textContent='--';$('quality').textContent='信号なし';$('progress').style.width='0';$('save').disabled=true;chart()
}
function stop(msg){
 active=false;run++;stream?.getTracks().forEach(t=>t.stop());stream=null;v.pause();v.srcObject=null;v.removeAttribute('src');v.load()
 if(url)URL.revokeObjectURL(url);url=null
 $('upload').disabled=false;$('label').textContent='測定を開始';$('state').className='';idle()
 status('停止中',msg||'測定を停止しました')
}
function rgb([x,y,w,h]){
 let data=fc.getImageData(Math.round(x-w/2),Math.round(y-h/2),Math.ceil(w),Math.ceil(h)).data,r=0,g=0,b=0
 for(let i=0;i<data.length;i+=4){r+=data[i];g+=data[i+1];b+=data[i+2]}
 return [r,g,b].map(a=>4*a/data.length)
}
function measure(t){
 let [c,w,h]=fit(view),a=frame.width,b=frame.height,scale=Math.min(w/a,h/b),dx=(w-a*scale)/2,dy=(h-b*scale)/2
 c.save();if(!url){c.translate(w,0);c.scale(-1,1)}
 c.drawImage(frame,dx,dy,a*scale,b*scale)
 let p=faces?.map(m=>[m.x*a,m.y*b])
 if(manual){
 transform=[dx,dy,scale]
 if(spots.length<3){
 if(url)v.pause()
 for(let [x,y] of spots){c.fillStyle='#65f7d8';c.beginPath();c.arc(dx+x*scale,dy+y*scale,5,0,7);c.fill()}
 c.restore();status('手動指定',['額の中央をタップ','片方の頬をタップ','反対の頬をタップ'][spots.length]);return
 }
 p=[];p[151]=spots[0];p[50]=spots[1];p[280]=spots[2];p[1]=spots[0]
 p[33]=[Math.min(spots[1][0],spots[2][0])];p[263]=[Math.max(spots[1][0],spots[2][0])]
 }
 if(p)boxes(c,p.map(([x,y])=>[dx+scale*x,dy+scale*y]))
 c.restore()
 if(!p){if(++miss>2)reset();status('顔を検出中','顔全体を画面の中央に合わせてください');return}
 miss=0
 let d=p[263][0]-p[33][0],regions=areas(p)
 if(d<40||regions.some(([x,y,l,m])=>x<l/2||y<m/2||x+l/2>a||y+m/2>b)){reset();status('調整中','顔全体をもう少し大きく映してください');return}
 let vals=regions.flatMap(rgb)
 if(vals.some(x=>x<15||x>250)){reset();status('調整中','明るさを調整してください');return}
 if(rows.length&&(t-rows.at(-1)[0]>.35||Math.hypot(p[1][0]-loc[0],p[1][1]-loc[1])>d*.13))reset()
 loc=p[1];rows.push([t,...vals]);while(rows[0][0]<t-31)rows.shift()
 let elapsed=t-rows[0][0];$('progress').style.width=Math.min(100,elapsed*5)+'%'
 if(t-checked<.24)return
 checked=t
 if(elapsed>2&&(rows.length-1)/elapsed<9){reset();status('処理速度不足','端末の負荷を下げてください');return}
 result=analyze(rows);chart();$('save').disabled=!result
 let bpm=result?.bpm
 $('rate').textContent=bpm||'--';$('quality').textContent=bpm?'信号を検出':elapsed<20?'解析中':'信号が不安定'
 status(manual?'固定枠で測定中':'測定中',elapsed<20?'そのまま静止してください　残り '+Math.ceil(20-elapsed)+' 秒':bpm?'脈拍を検出しました · 測定を継続中':'信号が不安定です。顔と照明を固定してください')
}
let pending=Promise.resolve()
async function loop(id){
 if(id!==run)return
 try{
 if(v.ended){stop(result?.bpm?'動画の解析が終了しました':'推定できませんでした。明るい場所で長めに撮影してください');return}
 let t=v.currentTime
 if(!v.seeking&&v.readyState>=2&&t>prev&&v.videoWidth){
 prev=t;let s=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight))
 let w=Math.round(v.videoWidth*s),h=Math.round(v.videoHeight*s)
 if(frame.width!==w||frame.height!==h){frame.width=w;frame.height=h}
 fc.drawImage(v,0,0,w,h);faces=null
 if(!manual){
 try{pending=mesh.send({image:frame});await pending}catch(err){console.warn(err);manual=true;mesh=null}
 }
 if(id!==run)return
 measure(t)
 if(url&&(!manual||spots.length===3)){
 if(t+1/30>=v.duration){stop(result?.bpm?'動画の解析が終了しました':'推定できませんでした。明るい場所で長めに撮影してください');return}
 v.addEventListener("seeked",()=>loop(id),{once:true});v.currentTime=t+1/30;return
 }
 }
 if(url) setTimeout(()=>loop(id),25);else requestAnimationFrame(()=>loop(id))
 }catch(e){console.error(e);if(id===run){mesh=null;stop('顔解析エラー。SafariやChromeで開き直してください')}}
}
async function begin(file){
 if(active)return stop()
 manual=!gpu||!window.FaceMesh;spots=[];transform=null;active=true;let id=++run;reset();prev=-1;miss=0;$('label').textContent='停止';$('upload').disabled=true;$('state').className='live'
 status('準備中',file?'動画を読み込んでいます':'カメラの使用を許可してください')
 try{
 if(file){url=URL.createObjectURL(file);v.src=url;v.playbackRate=.75}
 else{
 let media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false})
 if(id!==run){media.getTracks().forEach(t=>t.stop());return}stream=media;v.srcObject=stream;v.playbackRate=1
 }
 v.muted=true;await v.play();if(id!==run)return
 status('準備中','顔の追跡を準備しています')
 await pending.catch(()=>{});if(id!==run)return
 if(!manual&&!mesh){mesh=new FaceMesh({locateFile:f=>'mesh/'+f});mesh.setOptions({maxNumFaces:1,minDetectionConfidence:.55,minTrackingConfidence:.55});mesh.onResults(r=>faces=r.multiFaceLandmarks?.[0])}
 if(file){v.pause();v.currentTime=0}loop(id)
 }catch(e){console.error(e);if(id===run)stop(file?'再生できません。MP4動画をお試しください':'SafariやChromeでカメラを許可するか、動画を選択してください')}
}
$('start').onclick=()=>begin();$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>{let f=e.target.files[0];e.target.value='';if(f)begin(f)}
$('save').onclick=()=>{
 if(!result)return
 let {rows,signals,avg}=result
 let csv='time_s,forehead,cheek_50,cheek_280,mean_pos\n'+rows.map((r,i)=>[r[0].toFixed(5),...signals.map(s=>s[i]),avg[i]].join(',')).join('\n')
 let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));link.download='pulse-'+Date.now()+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop('画面が切り替わったため停止しました')})
window.onpagehide=()=>{if(active)stop()}
window.onresize=()=>{if(!active)idle();chart()};idle();chart()
