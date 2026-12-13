"use strict";
const get = id => document.getElementById(id);
const serviceId = "be050d00-4682-4e38-b11a-d913c0599272";
const writeId = "be050d01-4682-4e38-b11a-d913c0599272";
const readId = "be050d02-4682-4e38-b11a-d913c0599272";
const labels = ["経堂","豪徳寺","梅ヶ丘","世田谷代田","下北沢","東北沢","代々木上原","代々木公園","明治神宮前","表参道","乃木坂","赤坂","国会議事堂前"];
const periods = [2600,3900,5200];
let selected=0, sequence=0, device, write, read, demo=false, busy=false;
const stationDots = labels.map((label,index)=>{
  const dot=document.createElement("span");
  dot.className="station";
  get("stations").append(dot);
  const option=document.createElement("option");
  option.value=String(index+1);
  option.textContent=label;
  get("station-picker").append(option);
  return dot;
});
let savedSettings="";
function currentSettings(){
  return [get("mode").value,selected,get("brightness").value,get("speed").value].join(",");
}
function updateSaveNote(){
  get("save-note").textContent=!write?"未接続でもプレビューできます。":
    currentSettings()===savedSettings?"基板に保存済み":"保存すると基板に反映されます。";
}
function choose(value){
  selected=value;
  get("station-picker").value=String(value);
  get("station-label").textContent=labels[value-1]||"全駅";
  stationDots.forEach((dot,i)=>dot.dataset.selected=String(i+1===value));
  updateSaveNote();
}
choose(0);
get("station-picker").onchange=event=>choose(+event.target.value);
function brightnessLabel(){ get("brightness-value").textContent=get("brightness").value+"%"; }
get("brightness").oninput=()=>{brightnessLabel();updateSaveNote();};
get("mode").onchange=updateSaveNote;
get("speed").onchange=updateSaveNote;
function status(message){get("status").textContent=message;}
function active(connected){
  for(const id of ["apply","clock","demo"]) get(id).disabled=!connected||busy;
  get("connection").textContent=connected?"接続中":busy?"接続処理中":"未接続";
  get("connection").dataset.connected=String(connected);
  get("connect").disabled=busy;
  updateSaveNote();
  get("connect").textContent=connected?"接続を解除":"Bluetoothで接続";
}
function disconnected(){write=undefined;read=undefined;active(false);status("接続が切れました。プレビュー表示中");}
function updateDemo(value){
  demo=value;
  get("demo").textContent=demo?"デモを終了":"デモを開始";
}
get("connect").onclick=async()=>{
  if(write){device.gatt.disconnect();return;}
  if(!navigator.bluetooth){status("Bluetoothが使えるAndroidのChromeで、HTTPSのページを直接開いてください。");return;}
  busy=true;active(false);
  try{
    device=await navigator.bluetooth.requestDevice({filters:[{services:[serviceId]}]});
    device.addEventListener("gattserverdisconnected",disconnected,{once:true});
    const server=await device.gatt.connect();
    const service=await server.getPrimaryService(serviceId);
    write=await service.getCharacteristic(writeId);
    read=await service.getCharacteristic(readId);
    const state=await read.readValue();
    if(state.byteLength<11 || state.getUint8(0)!==1) throw Error("対応するスケッチを書き込んでください。");
    sequence=state.getUint8(1);
    get("mode").value=state.getUint8(3);
    choose(state.getUint8(4));
    get("brightness").value=state.getUint8(5);
    brightnessLabel();
    get("speed").value=state.getUint8(6);
    savedSettings=currentSettings();
    updateDemo(Boolean(state.getUint8(8)));
    status(state.getUint8(9)?"接続しました":"SW2を3秒押して操作を再開してください。");
  }catch(error){
    device?.gatt?.disconnect();write=undefined;read=undefined;
    status(error.name==="NotFoundError"?"基板が見つかりません。SW2を3秒押してから接続してください。":error.message);
  }finally{busy=false;active(Boolean(write));}
};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function send(packet){
  if(!write || busy) return;
  busy=true;active(true);
  try{
    sequence=(sequence+1)%256;
    packet[1]=sequence;
    await write.writeValueWithResponse(packet);
    for(let retry=0;retry<12;retry++){
      await sleep(100);
      const state=await read.readValue();
      if(state.getUint8(1)!==sequence) continue;
      const result=state.getUint8(2);
      if(result===2){status("操作時間が終了しました。SW2を3秒押して再開してください。");return;}
      if(result===3){status(packet[0]===2?"時刻を反映しましたが、RTCへの保存は確認できません。":"設定を反映しましたが、基板への保存に失敗しました。");return;}
      if(result!==1) throw Error("設定を確認してください。");
      updateDemo(Boolean(state.getUint8(8)));
      get("mode").value=state.getUint8(3);
      if(packet[0]===1) savedSettings=[...packet.slice(2,6)].join(",");
      status(packet[0]===2?"スマホの時刻をRTCに保存しました":packet[0]===3?(demo?"デモ運転中":"時刻表運転に戻りました"):"設定を基板に保存しました");
      return;
    }
    throw Error("基板から応答がありません。");
  }catch(error){status(error.message);}
  finally{busy=false;active(Boolean(write));}
}
get("apply").onclick=()=>send(Uint8Array.of(1,0,+get("mode").value,selected,+get("brightness").value,+get("speed").value,1,0));
get("clock").onclick=()=>{
  const packet=Uint8Array.of(2,0,0,0,0,0,0,0);
  new DataView(packet.buffer).setUint32(2,Math.floor(Date.now()/1000),true);
  send(packet);
};
get("demo").onclick=()=>send(Uint8Array.of(3,0,demo?0:1,0,0,0,0,0));
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
function preview(t){
  const mode=+get("mode").value;
  const travel=Math.floor(t/1400);
  const east=mode===0 || (mode>=2 && Math.floor(t/15600)%2===0);
  const stop=east?travel%12:12-travel%12;
  const phase=t%periods[+get("speed").value];
  const light=mode===3 || reducedMotion.matches?stop:phase<420?stop:phase>=520&&phase<1360?stop+(east?1:-1):-1;
  stationDots.forEach((b,i)=>{
    const lit=i===light && (!selected || selected===i+1) && mode!==4;
    b.classList.toggle("lit",lit);
    b.style.setProperty("--lamp",i>6?"#71dfa4":"#85d9ff");
    b.style.opacity=lit?String(+get("brightness").value/120):"1";
  });
  setTimeout(()=>requestAnimationFrame(preview),80);
}
requestAnimationFrame(preview);
