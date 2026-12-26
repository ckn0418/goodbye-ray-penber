"use strict";
const $ = id => document.getElementById(id);
const canvas = $("page"), ctx = canvas.getContext("2d");
const base = new Image();
const frame = new Path2D("M270 0H536L478 391L182 395Z");
let portrait, x=359, y=197, drag, revision=0;
const hint = $("status").textContent;
function center(){
  x=359; y=197;
  $("zoom").value=100;
  $("angle").value=0;
}
function render(){
  $("size").value=$("zoom").value+"%";
  $("degree").value=$("angle").value+"°";
  if(!base.naturalWidth) return;
  ctx.drawImage(base,0,0);
  if(portrait){
    ctx.save();
    ctx.clip(frame);
    ctx.fillStyle="#dfded6";
    ctx.fillRect(180,0,360,396);
    const {width:w,height:h}=portrait;
    const scale=Math.max(354/w,396/h)*$("zoom").value/100;
    ctx.translate(x,y);
    ctx.rotate($("angle").value*Math.PI/180);
    ctx.scale(scale,scale);
    ctx.drawImage(portrait,-w/2,-h/2);
    ctx.restore();
    const mode=$("effect").selectedIndex;
    if(mode<2){
      // Keep grain anchored to the printed page as the photo moves.
      const patch=ctx.getImageData(180,0,360,396), data=patch.data;
      for(let i=0;i<data.length;i+=4){
        const gray=.299*data[i]+.587*data[i+1]+.114*data[i+2];
        const noise=((Math.imul(i+7,2654435761)>>>24)-128)/10;
        data[i]=data[i+1]=data[i+2]=mode ? gray : (gray-128)*1.22+125+noise;
      }
      // putImageData ignores clipping. Composite through a scratch canvas.
      const layer=document.createElement("canvas");
      layer.width=360; layer.height=396;
      layer.getContext("2d").putImageData(patch,0,0);
      ctx.save(); ctx.clip(frame); ctx.drawImage(layer,180,0); ctx.restore();
    }
  }
  if($("line").value!==$("line").defaultValue){
    ctx.save();
    ctx.fillStyle="#dfded6";
    ctx.fillRect(18,184,131,82);
    ctx.fillStyle="#121210";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    const rows=$("line").value.split("\n").slice(0,2);
    ctx.font="bold 29px Malgun Gothic, sans-serif";
    rows.forEach((row,i)=>ctx.fillText(row,81,225+(i-(rows.length-1)/2)*37,124));
    ctx.restore();
  }
}
async function load(file){
  if(!file) return;
  const id=++revision;
  try{
    if(!/^image\/(webp|png|jpeg)$/.test(file.type)) throw Error();
    const next=await createImageBitmap(file);
    if(id!==revision){next.close();return}
    portrait?.close(); portrait=next;
    center(); render();
    $("status").textContent="사진을 바꾸려면 다시 선택하세요.";
  }catch{
    if(id===revision) $("status").textContent="JPG, PNG 또는 WebP 사진을 선택하세요.";
  }
}
$("pick").onclick=()=>$("photo").click();
$("photo").onchange=e=>{load(e.target.files[0]);e.target.value=""};
document.ondragover=e=>e.preventDefault();
document.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])};
document.onpaste=e=>{if(e.clipboardData.files.length) load(e.clipboardData.files[0])};
for(const key of ["angle","zoom","effect","line"]) $(key).oninput=()=>{
  const box=$("line");
  if(box.value.split("\n").length>2) box.value=box.value.split("\n").slice(0,2).join("\n");
  render();
};
function point(e){
  const b=canvas.getBoundingClientRect();
  return [(e.clientX-b.left)*681/b.width,(e.clientY-b.top)*1102/b.height];
}
canvas.onpointerdown=e=>{
  const [a,b]=point(e);
  if(!ctx.isPointInPath(frame,a,b))return;
  if(!portrait){$("pick").click();return}
  canvas.setPointerCapture(e.pointerId);
  drag=[a-x,b-y,e.pointerId];
};
canvas.onpointermove=e=>{
  if(!drag||drag[2]!==e.pointerId)return;
  const [a,b]=point(e);
  x=a-drag[0]; y=b-drag[1]; render();
};
canvas.onlostpointercapture=()=>drag=null;
$("reset").onclick=()=>{
  revision++; portrait?.close(); portrait=null; center();
  $("effect").selectedIndex=0; $("line").value=$("line").defaultValue;
  $("status").textContent=hint; render();
};
$("save").onclick=()=>{
  const a=document.createElement("a");
  a.download="goodbye.png"; a.href=canvas.toDataURL("image/png"); a.click();
};
base.onload=()=>{render();$("save").disabled=false};
base.src=artwork;
