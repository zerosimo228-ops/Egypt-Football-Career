import * as THREE from 'three';
import './style.css';

const defaults = {name:'لاعب جديد',ovr:62,pace:68,shoot:61,pass:56,dribble:64,level:1,matches:0,goals:0,fans:120,coins:250};
let data = {...defaults,...JSON.parse(localStorage.getItem('nextLegendSave')||'{}')};
const $ = id => document.getElementById(id);
function save(){localStorage.setItem('nextLegendSave',JSON.stringify(data));render();}
function render(){
  $('playerName').textContent=data.name;$('ovr').textContent=data.ovr;$('rating').textContent=data.ovr;
  $('pace').textContent=data.pace;$('shoot').textContent=data.shoot;$('pass').textContent=data.pass;$('dribble').textContent=data.dribble;
  document.querySelectorAll('.progress-grid .track i').forEach((el,i)=>el.style.width=[data.pace,data.shoot,data.pass,data.dribble][i]+'%');
  ['level','matches','goals','fans','coins'].forEach(k=>$(k).textContent=data[k]);
}
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2100);}
$('editName').onclick=()=>{const n=prompt('اكتب اسم لاعبك',data.name);if(n?.trim()){data.name=n.trim().slice(0,22);save();toast('تم تحديث اسم اللاعب');}};
function train(){if(data.coins<40){toast('تحتاج إلى 40 نقطة تدريب');return;}data.coins-=40;const keys=['pace','shoot','pass','dribble'];const k=keys[Math.floor(Math.random()*keys.length)];data[k]=Math.min(99,data[k]+2);data.ovr=Math.min(99,Math.round((data.pace+data.shoot+data.pass+data.dribble)/4));save();toast('تدريب ناجح! تطورت مهارة '+({pace:'السرعة',shoot:'التسديد',pass:'التمرير',dribble:'المراوغة'}[k]));}
$('trainBtn').onclick=train;$('navTrain').onclick=train;
$('navCareer').onclick=()=>toast('أنت في بداية رحلتك — استمر لتحقيق الإنجازات');
let scene,camera,renderer,player,ball,clockStart=0,score=0,move={x:0,z:0},gameActive=false,raf=0;
function build3D(){
  const host=$('game3d');host.innerHTML='';
  scene=new THREE.Scene();scene.background=new THREE.Color(0x8ab6c2);scene.fog=new THREE.Fog(0x8ab6c2,28,75);
  camera=new THREE.PerspectiveCamera(55,host.clientWidth/host.clientHeight||1,.1,100);camera.position.set(0,8,12);camera.lookAt(0,0,0);
  renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff,0x42604a,2));
  const sun=new THREE.DirectionalLight(0xffffff,2.3);sun.position.set(-5,12,8);sun.castShadow=true;scene.add(sun);
  const field=new THREE.Mesh(new THREE.PlaneGeometry(24,38),new THREE.MeshStandardMaterial({color:0x267c4a,roughness:1}));field.rotation.x=-Math.PI/2;field.receiveShadow=true;scene.add(field);
  const lineMat=new THREE.MeshBasicMaterial({color:0xe5f2dc});
  function line(x,z,w,h){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lineMat);m.rotation.x=-Math.PI/2;m.position.set(x,.015,z);scene.add(m);}
  line(0,0,22,.08);line(0,-18,22,.08);line(0,18,22,.08);line(-11,0,.08,36);line(11,0,.08,36);
  const circle=new THREE.Mesh(new THREE.RingGeometry(3.8,3.9,64),lineMat);circle.rotation.x=-Math.PI/2;circle.position.y=.02;scene.add(circle);
  const box=new THREE.Mesh(new THREE.BoxGeometry(7,.08,2),new THREE.MeshStandardMaterial({color:0xdddddd}));box.position.set(0,.4,-17);scene.add(box);
  const goal=new THREE.Mesh(new THREE.BoxGeometry(6,.15,.15),new THREE.MeshStandardMaterial({color:0xffffff}));goal.position.set(0,2,-18);scene.add(goal);
  player=new THREE.Group();
  const shirt=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,1.15,12),new THREE.MeshStandardMaterial({color:0x172cdd,roughness:.65}));shirt.position.y=1.25;shirt.castShadow=true;player.add(shirt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.3,16,12),new THREE.MeshStandardMaterial({color:0xb9794f}));head.position.y=2.05;player.add(head);
  const legMat=new THREE.MeshStandardMaterial({color:0x18202a});for(let x of [-.19,.19]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.12,.13,.75,8),legMat);leg.position.set(x,.48,0);player.add(leg);}
  player.position.set(0,0,8);scene.add(player);
  ball=new THREE.Mesh(new THREE.SphereGeometry(.23,16,12),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45}));ball.position.set(.7,.23,7.7);ball.castShadow=true;scene.add(ball);
  // Opponent markers
  for(let i=0;i<4;i++){const opp=new THREE.Mesh(new THREE.CylinderGeometry(.4,.48,1.2,10),new THREE.MeshStandardMaterial({color:0xd83d45}));opp.position.set((i%2?1:-1)*3, .6,-3-i*3);scene.add(opp);}
  const resize=()=>{if(!renderer)return;camera.aspect=host.clientWidth/Math.max(1,host.clientHeight);camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};new ResizeObserver(resize).observe(host);
  clockStart=performance.now();gameActive=true;animate();
}
function animate(){
  if(!gameActive)return;raf=requestAnimationFrame(animate);
  player.position.x=THREE.MathUtils.clamp(player.position.x+move.x*.10,-10,10);
  player.position.z=THREE.MathUtils.clamp(player.position.z+move.z*.10,-16,16);
  ball.position.x+=(player.position.x+.65-ball.position.x)*.06;ball.position.z+=(player.position.z-.25-ball.position.z)*.06;
  camera.position.x+=(player.position.x*.25-camera.position.x)*.04;camera.lookAt(player.position.x*.25,0,0);
  renderer.render(scene,camera);
  const secs=Math.floor((performance.now()-clockStart)/1000);$('matchClock').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
}
function openMatch(){ $('matchScreen').classList.remove('hidden');$('scoreA').textContent=score;$('scoreB').textContent=0;setTimeout(build3D,80);}
$('playBtn').onclick=openMatch;$('matchBtn').onclick=openMatch;$('navMatch').onclick=openMatch;
$('closeMatch').onclick=()=>{gameActive=false;cancelAnimationFrame(raf);$('matchScreen').classList.add('hidden');};
document.querySelectorAll('[data-move]').forEach(btn=>{
 const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},d=dirs[btn.dataset.move];
 const on=()=>move={x:d[0],z:d[1]},off=()=>move={x:0,z:0};
 btn.addEventListener('pointerdown',e=>{e.preventDefault();on();});['pointerup','pointerleave','pointercancel'].forEach(ev=>btn.addEventListener(ev,off));
});
$('shootBtn').onclick=()=>{if(!gameActive)return;const dist=Math.hypot(player.position.x,player.position.z+18);if(dist<12&&Math.random()>.35){score++;$('scoreA').textContent=score;toast('جوووول! تسديدة رائعة');}else toast('تسديدة! اقترب أكثر من المرمى');};
$('passBtn').onclick=()=>toast('تمريرة قصيرة — تحرك لاستلام الكرة');
$('finishMatch').onclick=()=>{
 if(!gameActive)return;gameActive=false;cancelAnimationFrame(raf);data.matches++;data.goals+=score;data.fans+=score*35+15;data.coins+=50+score*15;data.level=Math.floor(data.matches/3)+1;
 if(score){data.shoot=Math.min(99,data.shoot+1);data.ovr=Math.min(99,Math.round((data.pace+data.shoot+data.pass+data.dribble)/4));}
 save();$('matchScreen').classList.add('hidden');toast(`انتهت المباراة! سجلت ${score} هدف. حصلت على نقاط تطوير.`);score=0;
};
render();