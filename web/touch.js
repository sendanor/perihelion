// Mobile presentation of WATT's current controls. No mission decisions or
// save mutations here. Transient contacts feed the same physics as key holds.
const decode = new TextDecoder();
const node = (tag, cls, label='') => {
  const item=document.createElement(tag);
  item.className=cls;
  item.textContent=label;
  return item;
};
function caption(s) {
  return s.replace(/\s+\/?\s*(ENTER|ESC|TAB|J|E|V|B)$/,'').trim().replace(/\s+/g,' ');
}
function setText(el, value) {
  if(el.textContent!==value) el.textContent=value;
}

// The desktop aligns each reserve under its route button. In the compact
// report the buttons are separate; cite each actual WATT row by route.
export function veilMarginRuns(runs) {
  return runs.map(r=>{
    if(r.y!==210)return r;
    if(r.t.startsWith('RESERVE ')){
      if(r.x===306)return {...r,t:'DIRECT '+r.t};
      if(r.x===466)return {...r,y:217,t:'DETOUR '+r.t};
    }
    if(r.x===521)return {...r,y:217};
    return r;
  });
}

// Physical button positions in the browser's standard mapping. An
// unlabelled flight stick supplies its own explicit mapping to these roles.
const padRoles = ['Confirm', 'Back', 'Signal / Guide', 'Autopilot',
  'Roll left', 'Roll right', 'Brake', 'Thrust', 'Map', 'Pause',
  , , 'Up', 'Down', 'Left', 'Right'];
const padButtons = Object.keys(padRoles).map(Number);
const padEdges = [0,1,2,3,8,9,12,13,14,15];
const edgeMask = padEdges.reduce((mask,i)=>mask|(1<<i),0);
const stickSlot = 'sunwake.stick.v1';

function deviceKey(pad) {
  return JSON.stringify([pad.id,pad.mapping,pad.axes.length,pad.buttons.length]);
}

// Use only the exact calibrated device layout. Refuse truncated profiles,
// duplicate bindings, missing travel, or limits on the wrong side of centre.
export function validStick(pad,profile) {
  if(!profile || pad.mapping!=='' || deviceKey(pad)!==profile.device ||
      typeof profile.invert!=='boolean' || !Number.isInteger(profile.zone) ||
      profile.zone<5 || profile.zone>50 || profile.yaw?.index===profile.pitch?.index ||
      !Array.isArray(profile.buttons) || profile.buttons.length!==padRoles.length)return false;
  for(const axis of [profile.yaw,profile.pitch]){
    if(!axis || !Number.isInteger(axis.index) || axis.index<0 || axis.index>=pad.axes.length ||
        ![axis.min,axis.mid,axis.max].every(n=>Number.isFinite(n) && Math.abs(n)<=1) ||
        axis.mid-axis.min<.1 || axis.max-axis.mid<.1)return false;
  }
  const ids=padButtons.map(i=>profile.buttons[i]).filter(id=>id!==-1);
  return new Set(ids).size===ids.length &&
    ids.every(i=>Number.isInteger(i) && i>=0 && i<pad.buttons.length);
}

function sampleController(pad,profile) {
  if(!pad?.connected || !Number.isInteger(pad.index) || pad.index<0 ||
      typeof pad.id!=='string' || !pad.axes || !pad.buttons)return;
  const standard=pad.mapping==='standard';
  if(!standard && !validStick(pad,profile))return;
  const axes=standard?[0,1]:[profile.yaw.index,profile.pitch.index];
  if(!axes.every(i=>Number.isFinite(pad.axes[i])))return;
  function travel(axis) {
    const d=pad.axes[axis.index]-axis.mid;
    const value=d/(d<0?axis.mid-axis.min:axis.max-axis.mid);
    return Math.abs(value)<=profile.zone/100 ? 0 : value;
  }
  const quantize=n=>Math.round(60*Math.max(-1,Math.min(1,n)));
  const x=quantize(standard?pad.axes[0]:travel(profile.yaw));
  const y=quantize(standard?pad.axes[1]:travel(profile.pitch)*(profile.invert?-1:1));
  if(!Number.isFinite(x) || !Number.isFinite(y))return;
  let buttons=0, triggersReleased=true;
  for(const i of padButtons){
    const index=standard?i:profile.buttons[i];
    if(index===-1)continue;
    const b=pad.buttons[index];
    if(typeof b?.pressed!=='boolean' || !Number.isFinite(b.value) || b.value<0 || b.value>1)return;
    const trigger=standard && (i===6 || i===7);
    if(trigger && (b.pressed || b.value>.1))triggersReleased=false;
    if(trigger?b.value>=.5:b.pressed)buttons|=1<<i;
  }
  const neutralStick=Math.max(Math.abs(x),Math.abs(y))<=(standard?9:0);
  const neutralFlight=neutralStick && !(buttons&0xf0) && triggersReleased;
  return {device:deviceKey(pad),index:pad.index,x,y,buttons,neutralStick,neutralFlight,neutral:neutralFlight&&!buttons};
}

// One fresh edge per published menu choice. Keep steering separate from
// button navigation, including the receiver's left/right tuning commands.
export function standardPadCommand(button,scene,flying) {
  if(button===0)return 1;
  if(button===1)return 2;
  if(button===9)return [1,2,49,51,56,62,63].includes(scene)?2:0;
  if(button===8)return scene===1 || scene===8?12:0;
  if(button===3 && (flying || scene===49 || scene===51 || scene===56))return 7;
  if(scene===1){
    if(button===2)return flying?11:13;
    if(flying && button>=12)return [22,24,9,8][button-12];
    return 0;
  }
  if(button>=12){
    if([17,23,48].includes(scene))return [28,29,26,27][button-12];
    // Tab can reach the displayed actions when the arrows are helm keys.
    if([49,51,54,56].includes(scene))return 12;
    return [3,4,5,6][button-12];
  }
  return 0;
}

// Use the last WATT action table to distinguish the three helms and the
// paused picker in scene 49. The local lander has no roll buttons. A dry
// system ship retains its attitude controls but cannot engage the drive.
export function controllerHelm(game){
  const page=game.scene.value;
  const words=new Int32Array(game.memory.buffer);
  function hasAction(id){
    for(let i=0;i<game.actionCount.value;i++)if(words[(10016+20*i)>>2]===id)return true;
    return false;
  }
  if(page===49){
    if(hasAction(1213))return hasAction(934)?'system':'dry';
    return hasAction(934)?49:0;
  }
  return page===1 && (words[44>>2]&1) || page===51 || page===56 && hasAction(1030)?page:0;
}
// Shoulder left/right, trigger left/right. The system helm assigns 4/8
// to roll, where the original lane uses those bits for thrust and brake.
const laneBits=[64,128,8,4];
const helmBits={system:[4,8,64,128],dry:[4,8,0,0],49:[0,0,64,128],51:[0,0,8,4],56:[0,0,8,4]};
const roverStick=({x,y})=>(x<-15?1:x>15?2:0)|(y<-15?4:y>15?8:0);

// A pad owns only its analog contribution, held bits and one-tick pulse.
// Relinquish steering before another device writes. An unchanged displaced
// stick cannot take control back until it moves deliberately.
export function standardPadInput({read, steer, edge, lost, profile, observe}) {
  let device,index,armed=false,flightReady=false,owned=false,lastPad=false;
  let previousButtons=0,bits=0,pulse=0,lastX=0,lastY=0,anchorX=0,anchorY=0;
  function releaseStick(){if(owned)steer(0,0);owned=false}
  function stopFlight(){
    releaseStick();
    flightReady=false;
    bits=pulse=0;
  }
  function disarm(){
    stopFlight();
    device=index=undefined;
    armed=lastPad=false;
    previousButtons=lastX=lastY=anchorX=anchorY=0;
  }
  function active(){return lastPad||owned||!!(bits|pulse)}
  function interrupt(){
    const wasActive=active();
    disarm();
    if(wasActive)lost();
    return wasActive;
  }
  function relinquish(){
    releaseStick();
    anchorX=lastX;anchorY=lastY;
    lastPad=false;
  }
  function poll(helm){
    let pad,raw;
    try{
      for(const source of read()||[]){
        if(!source?.connected || !['standard',''].includes(source.mapping) ||
            !Array.isArray(source.axes) || !Array.isArray(source.buttons) ||
            !source.axes.every(n=>Number.isFinite(n) && Math.abs(n)<=1) || !source.buttons.every(b=>typeof b?.pressed==='boolean'))continue;
        if(!raw)raw=source;
        const candidate=sampleController(source,profile?.());
        if(!candidate)continue;
        if(device===undefined || index===candidate.index && device===candidate.device){
          raw=source;pad=candidate;
          break;
        }
      }
    }catch{raw=undefined;pad=undefined}
    // Reading while calibrating is observation only. Unknown devices have
    // no default buttons, even if they happen to have a standard axis count.
    if(observe?.(raw)){disarm();return}
    if(!pad){if(device!==undefined)interrupt();return}
    if(device===undefined){device=pad.device;index=pad.index}
    lastX=pad.x;lastY=pad.y;
    if(!armed){
      if(pad.neutral){armed=true;anchorX=pad.x;anchorY=pad.y;flightReady=!!helm}
      return;
    }
    const discrete=pad.buttons&~previousButtons&edgeMask;
    previousButtons=pad.buttons;
    if(discrete && !(discrete&(discrete-1))){
      lastPad=true;
      helm=edge(padEdges.find(i=>discrete===(1<<i))) ?? helm;
      if(!armed)return; // A physical frame change called release().
    }
    if(!helm){stopFlight();return}
    if(!flightReady){if(pad.neutralFlight)flightReady=true;return}
    const masks=helmBits[helm]||laneBits;
    let next=0;
    for(let i=0;i<4;i++)if(pad.buttons&(16<<i))next|=masks[i];
    if(next&~bits)lastPad=true;
    pulse|=next&~bits;bits=next;
    const moved=Math.max(Math.abs(pad.x-anchorX),Math.abs(pad.y-anchorY))>=4;
    if(pad.neutralStick){releaseStick();anchorX=pad.x;anchorY=pad.y;return}
    if(moved){owned=true;lastPad=true;anchorX=pad.x;anchorY=pad.y}
    if(owned){
      if(helm===51)bits|=roverStick(pad);
      else steer(pad.x,pad.y);
    }
  }
  return {poll,relinquish,disarm,interrupt,active,stopFlight,
    disconnected(pad){if(device!==undefined && pad?.index===index && device===deviceKey(pad))interrupt()},
    steeringHeld:()=>owned||!!(bits|pulse),
    status:()=>device===undefined?'No controller':armed?'Ready':'Centre controls to arm',
    axes(){const value=bits|pulse;pulse=0;return value}};
}

// Expose the guide in Settings only after the browser reports a device.
// Learn limits from real travel after an explicit centre sample. Button
// numbers in the form are one-based. Profiles never use the career slot.
export function controllerSettings(credits) {
  let profile,source,dialog,preview;
  try{profile=JSON.parse(localStorage.getItem(stickSlot))}catch{/* Optional local preference. */}
  const button=node('button','controller-settings','Controller');
  button.type='button';
  button.hidden=true;
  button.onclick=open;
  function open(){
    if(!source || button.hidden || dialog?.open)return;
    const standard=source.mapping==='standard';
    const modal=node('dialog','controller-options');
    if(!modal.showModal)return;
    dialog=modal;
    const close=node('button','','Close');
    close.onclick=()=>modal.close();
    const title=standard?'Standard gamepad':'Flight stick';
    modal.setAttribute('aria-label',title);
    modal.append(node('h2','',title));
    if(standard){
      modal.append(node('p','','Release all buttons and centre the stick to start.'),
        node('p','','Bottom face confirms or docks. Right goes back. Left opens the guide or signal. Top toggles autopilot.'),
        node('p','','Steer with the left stick. Roll with the shoulders. Left trigger brakes and right trigger thrusts. Centre buttons open Map and Pause.'),
        node('p','','On a system transfer, use left trigger for reverse and right for thrust. During landing use them to descend or lift.'),
        node('p','','Use the D-pad for menus and tuning. In flight, up cycles targets, down opens radio, left coasts and right matches velocity.'));
      let ready=false;
      preview=pad=>{
        const state=sampleController(pad);
        if(state?.neutral)ready=true;
        if(ready && (state?.buttons&3))modal.close();
      };
    }else preview=calibration(modal);
    modal.append(close);
    modal.onclose=()=>{modal.remove();if(dialog===modal)preview=undefined};
    document.body.append(modal);
    modal.showModal();
  }
  function calibration(modal){
    const current=validStick(source,profile)?profile:null;
    const fields=node('div','controller-fields');
    const live=node('p','controller-live');
    const report=node('p','controller-live');
    const status=node('p','','');
    status.setAttribute('role','status');
    function list(label,count,index=-1){
      const row=node('label','',label);
      const select=node('select','');
      select.append(new Option('—','-1'));
      for(let i=0;i<count;i++)select.append(new Option(String(i+1),String(i)));
      select.value=String(index);
      row.append(select);
      fields.append(row);
      return select;
    }
    const yaw=list('Yaw axis',source.axes.length,current?.yaw.index);
    const pitch=list('Pitch axis',source.axes.length,current?.pitch.index);
    function input(label,type){
      const row=node('label','',label);
      const item=node('input','');
      item.type=type;
      row.append(item);
      fields.append(row);
      return item;
    }
    const zone=input('Dead zone %','number');
    zone.min=5;zone.max=50;zone.value=current?.zone??15;
    const invert=input('Invert pitch','checkbox');
    invert.checked=current?.invert??false;
    const centre=node('button','','Set centre');
    const bindings=padRoles.map((name,i)=>list(name,source.buttons.length,current?.buttons[i]));
    const save=node('button','','Save controls');
    const reset=node('button','','Reset');
    let axes=current?[{...current.yaw},{...current.pitch}]:null;
    let recording=false;
    yaw.onchange=pitch.onchange=()=>{axes=null;recording=false};
    centre.onclick=()=>{
      if(yaw.value==='-1' || pitch.value==='-1' || yaw.value===pitch.value){
        status.textContent='Choose two different axes.';
        return;
      }
      axes=[yaw,pitch].map(select=>{
        const index=Number(select.value),mid=source.axes[index];
        return {index,mid,min:mid,max:mid};
      });
      recording=true;
      status.textContent='Move each axis to both ends, then centre it.';
    };
    reset.onclick=()=>{
      profile=axes=null;
      recording=false;
      yaw.value=pitch.value='-1';zone.value=15;invert.checked=false;
      bindings.forEach(select=>select.value='-1');
      try{localStorage.removeItem(stickSlot);status.textContent='Bindings cleared.'}
      catch{status.textContent='Cleared for this tab only.'}
    };
    save.onclick=()=>{
      const next={device:deviceKey(source),yaw:axes?.[0],pitch:axes?.[1],zone:Number(zone.value),
        invert:invert.checked,buttons:bindings.map(select=>Number(select.value))};
      if(!validStick(source,next)){
        status.textContent='Check centre, both limits, dead zone (5–50%) and unique button numbers.';
        return;
      }
      recording=false;
      profile=next;
      try{localStorage.setItem(stickSlot,JSON.stringify(next));status.textContent='Saved on this device. Release all controls.'}
      catch{status.textContent='Active in this tab only. Release all controls.'}
    };
    modal.append(node('p','','Choose axes, centre the stick, then set centre and move each axis fully both ways. Press buttons to see their numbers. Leave unused actions blank.'),
      live,report,centre,fields,status,save,reset);
    return pad=>{
      const down=[];
      pad.buttons.forEach((b,i)=>{if(b.pressed)down.push(i+1)});
      setText(live,'Axes '+Array.from(pad.axes,(n,i)=>(i+1)+' = '+n.toFixed(2)).join('  ')+' · Buttons '+(down.join(', ')||'—'));
      setText(report,axes?axes.map((axis,i)=>{
        const value=pad.axes[axis.index];
        if(recording){
          axis.min=Math.min(value,axis.min);
          axis.max=Math.max(value,axis.max);
        }
        return (i?'Pitch':'Yaw')+' min / centre / max '+[axis.min,axis.mid,axis.max].map(n=>n.toFixed(2)).join(' / ');
      }).join(' · '):'Centre not set.');
    };
  }
  function observe(pad,settings) {
    if(!settings || !pad?.axes?.length || !pad.buttons?.length)pad=undefined;
    if(dialog?.open && (!pad || pad.index!==source.index || deviceKey(pad)!==deviceKey(source)))dialog.close();
    source=pad;
    if(pad && !button.isConnected)credits.append(button);
    if(button.hidden===!!pad)button.hidden=!pad;
    if(dialog?.open){preview?.(pad);return true}
    return false;
  }
  return {observe,open,profile:()=>profile,active:()=>!!dialog?.open};
}

// Controller edges use the last presented page. On phones Confirm focuses
// a visible choice before clicking it, never a hidden canvas selection.
export function gameControllers(game,credits,unlock,outputs,refreshTitle,lost){
  const settings=controllerSettings(credits);
  const words=new Int32Array(game.memory.buffer);
  let page,epoch,address,helm=0;
  function publish(){
    page=game.scene.value;
    epoch=game.site_epoch.value;
    address=game.berth_epoch.value;
    const next=controllerHelm(game);
    if(next!==helm)input.stopFlight();
    helm=next;
  }
  function nativeChoice(button){
    if(!game.touchUI.value || helm===1 || button!==0 && button<12 ||
        page===12 && button>=14)return false;
    const choices=[...document.querySelectorAll('#shell[data-page="'+page+'"] #deck button[data-action]:enabled')]
      .filter(b=>b.getClientRects().length);
    if(choices[0]?.closest('.panel-return'))choices.push(choices.shift());
    const i=choices.indexOf(document.activeElement);
    const step=button===12 || button===14?-1:1;
    const n=choices.length;
    if(button===0 && i!==-1)choices[i].click();
    else if(n){
      const target=choices[i<0?(step<0?n-1:0):(i+step+n)%n];
      target.classList.add('pad-focus');
      target.focus();
    }
    return true;
  }
  function edge(button){
    refreshTitle();
    if(page!==game.scene.value || epoch!==game.site_epoch.value || address!==game.berth_epoch.value)return helm;
    unlock();
    if(page===4 && button===2)settings.open();
    else if(!nativeChoice(button)){
      const key=standardPadCommand(button,page,!!helm);
      if(key){
        game.key(key);
        outputs();
      }
    }
    return game.scene.value===page?helm:0;
  }
  const input=standardPadInput({
    read:()=>navigator.getGamepads(),profile:settings.profile,
    observe:pad=>settings.observe(pad,game.scene.value===4),
    steer:(x,y)=>game.touch_stick(x,y),edge,lost
  });
  return {...input,publish,configuring:settings.active,
    poll(){input.poll(page===game.scene.value?helm:0)},
    sync(){
      if(helm && (page!==game.scene.value || helm===1 && !(words[44>>2]&1))){
        input.stopFlight();
        helm=0;
      }
    }
  };
}

export function touchDeck(game, canvas, unlock, outputs, pixels, keyboardAxes, offers) {
  const shell=document.querySelector('#shell'), deck=document.querySelector('#deck');
  const bytes=new Uint8Array(game.memory.buffer);
  const words=new Int32Array(bytes.buffer);
  const word=p=>words[p>>2];
  const screen=()=>game.scene.value;
  const flying=()=>screen()===1 && (word(44)&1);
  const contacts=new Map(), lensPoints=new Map();
  const desktopLabel=canvas.getAttribute('aria-label');
  const worksTitle=node('span','works-title');
  canvas.parentElement.append(worksTitle);
  let drawnAt=-Infinity, stick=null, mask=0, pulse=0, last='', readAt=0, mode='', active=false;
  let aidImage, iceMap, note, controls, telemetry, gauges, info, task, pad, thumb, destination, lock, advice, radio;
  let shownSite, shownEpoch, traffic, life, air, loop, drives;
  let cursorIndex=-1;
  const actions=new Map();
  // The target selector survives drive exhaustion. Keep steering and the
  // live call on screen when WATT withdraws powered guidance.
  const systemHelm=()=>screen()===49 && actions.has(1213);
  const piloting=()=>screen()===49 && (actions.has(934) || systemHelm());
  // The last two consent stops have Cancel but no Resume. Classify them
  // from the live WATT menu, never from a cached flight stage.
  const rescueBar=()=>screen()===49 && actions.has(1240) && !piloting();
  const towPanel=s=>s===49 && (actions.has(1247) || actions.has(1243));
  const flightDialog=s=>towPanel(s) || s===49 && actions.has(1218);
  const driving=()=>screen()===51;
  const surfaceHelm=()=>screen()===49 || driving();
  const surfaceMap=()=>screen()===50 || screen()===52 || screen()===60;
  const dueling=()=>screen()===56 && actions.has(1030);
  const steering=()=>flying() || piloting() || driving() || dueling();
  let lateral=0;
  const labels=new Map();
  const textAt=p=>{
    if(!labels.has(p)) labels.set(p,decode.decode(bytes.subarray(p,bytes.indexOf(0,p))));
    return labels.get(p);
  };
  function button(label, fn, cls='') {
    const b=node('button',cls,label);
    b.type='button';
    b.onclick=e=>{unlock();fn(e);outputs();drawnAt=-Infinity};
    return b;
  }
  const sitePage=s=>s===50 || s===60 || s===62;
  // Freight, return, rover and work-review transitions can replace a control under a thumb.
  // Ignore a second tap on the replaced control, never a keyboard action.
  const replacement=new Map([[1236,1160],[1237,1235],[971,970],[970,971],[960,950]]);
  // A return button can move outside the list. Keep the pending gesture
  // on the actual element and let retired panels be collected.
  const pendingChoices=new WeakMap();
  let lastRelease;
  const nearbyPress=(e,prior)=>prior && e.timeStamp-prior.at<350 &&
    Math.hypot(e.clientX-prior.x,e.clientY-prior.y)<16;
  const nearbyRepeat=(e,prior)=>e.detail && nearbyPress(e,prior);
  // Only guard a quote when a different action has replaced it.
  // Radio Back and a rejected order remain available immediately.
  const lumenAction=id=>id>=400 && id<=411;
  function replacedOrder(id,target) {
    if(!id || actions.has(id))return false;
    // Consecutive build steps and days can share a button. A changed
    // offer, including the tanker on day five, needs its own press.
    if(lumenAction(id))return screen()===29 && lumenAction(target);
    if(id===1128)return screen()===64 && target===1130;
    if(id===1136)return screen()===65 && target===1137;
    if(id===1018)return screen()===57 && target>=1020 && target<=1024;
    return screen()===59;
  }
  // An undock or a report exit can put a live control under the finger.
  // Stop a repeat at the press, even if its click arrives after 350 ms.
  let transitionTap, choiceRepeat;
  shell.addEventListener('pointerdown',e=>{
    if(transitionTap===e.pointerId)transitionTap=undefined;
    if(!active || !nearbyPress(e,lastRelease))return;
    // Freight reveals Undock. Share replaces its own upper edge with
    // Return. Neither second choice should inherit a burst of taps.
    // New Flight, confirmation and a pilot portrait can share one point.
    // Keep Cancel, Export and Back available even during a repeated press.
    const action=e.target.closest('button')?.dataset.action;
    const restart=lastRelease.restart && (screen()===6 && action==='13' ||
      screen()===9 && (action==='50' || action==='51'));
    // At the district clock a wait can put Confirm where +2 Y just was.
    // Pinning the skyline can expose a sequence of two purchases there.
    const calendar=lastRelease.calendar && screen()===20;
    // At the first two berths a new control can appear under a lifted
    // finger. Only protect the actual change of phase, including takeoff.
    const cargo=lastRelease.cargo && screen()===1 && word(40)===lastRelease.cargo;
    const orderChanged=replacedOrder(lastRelease.order,Number(action));
    const replaced=restart || calendar || cargo || lastRelease.panelExit ||
      orderChanged ||
      lastRelease.freight && screen()===10 || lastRelease.shared && screen()===7;
    if(!replaced && !(flying() && (lastRelease.freight || lastRelease.flightExit)))return;
    transitionTap=e.pointerId;
    choiceRepeat=orderChanged && (lastRelease.order===1128 || lastRelease.order===1136 ||
      lastRelease.order===1018) ? lastRelease : undefined;
    lastRelease.at=e.timeStamp;
    e.preventDefault();
    e.stopPropagation();
  },true);
  // A suppressed press can outlast the burst interval. Measure the next
  // protected tap from lift-off, including a cancelled hold.
  function finishTransition(e){
    if(transitionTap!==e.pointerId)return;
    // Measure radio confirmations and contract choices from the most recent lift.
    // A held press cannot move a newer warning or supply a point on cancel.
    if(choiceRepeat){
      if(choiceRepeat===lastRelease){
        choiceRepeat.at=e.timeStamp;
        if(e.type==='pointerup'){
          choiceRepeat.x=e.clientX;
          choiceRepeat.y=e.clientY;
        }
      }
      choiceRepeat=undefined;
    }else if(lastRelease?.restart || lastRelease?.calendar || lastRelease?.cargo ||
      lastRelease?.panelExit || lastRelease?.order)lastRelease.at=e.timeStamp;
    if(e.type==='pointercancel')transitionTap=undefined;
  }
  shell.addEventListener('pointerup',finishTransition,true);
  shell.addEventListener('pointercancel',finishTransition,true);
  shell.addEventListener('click',e=>{
    if(!e.detail || transitionTap===undefined || (e.pointerId!=null && e.pointerId!==transitionTap))return;
    transitionTap=undefined;
    e.preventDefault();
    e.stopPropagation();
  },true);
  function command(id,label,cls='') {
    const s=screen();
    const order=(s===22 && id===1050 || s===29 && lumenAction(id) || s===59 && id>=1051 && id<=1055 ||
      s===55 && id===1018 || s===64 && id===1128 || s===65 && id===1136) ? id : 0;
    // A held tap may outlive two course changes and see the same port
    // again. Check the original frame, even when the element is reused.
    const addressed=s===64 || s===65 || s===66 || s===49 &&
      (id>=1240 && id<=1251 || [934,935,936,1131,1180,1181,1213,1214,1215,1216,1217,1218].includes(id)) ||
      s===1 && [15,16,1121,1124].includes(id);
    // Commands share one press contract. The original element owns the
    // pointer, and the original frame owns the quote. Flight controls also
    // track a radio address that can change between commands.
    const revision=()=>({menu:shownSite,address:shownEpoch});
    let pressed, space;
    const b=button(label,e=>{
      // A replacement button can inherit click but never pointerdown.
      // Keyboard and assistive activation have zero click detail.
      const source=e.detail ? pressed && (e.pointerId==null || pressed.id===e.pointerId) && pressed
        : space??revision();
      pendingChoices.delete(b);
      pressed=space=undefined;
      if(!source || (addressed && source.address!==game.berth_epoch.value))return;
      if(source.movedTo){
        // A compatibility click can refocus the released button.
        // Respect the newer choice without activating either control.
        if(document.activeElement===b && source.movedTo.isConnected)source.movedTo.focus();
        return;
      }
      const prior=lastRelease;
      const panelExit=!!b.closest('.panel-return');
      const rover=s===51 && id===971;
      const unload=rover && b.textContent==='UNLOAD';
      if(nearbyRepeat(e,prior)){
        // A pinned return can reflow directly onto a different command
        // on the parent screen, even Free flight on a narrow berth.
        // Another touch at the retired return position is not consent.
        if(prior.panelExit){prior.at=e.timeStamp;return;}
        if(prior.next===id){
          // Keep Building returns to the editor, with Add occupying the
          // old slot. A rapid burst must not place an unintended module.
          if(s===50 && id===950)prior.at=e.timeStamp;
          return;
        }
        // The rover keeps one action ID when WATT relabels Unload to
        // Board. A burst at the old label must not board the ship.
        // The label only guards repeats; WATT authorizes the operation.
        if(prior.unload && rover && b.textContent==='BOARD'){
          prior.at=e.timeStamp;
          return;
        }
      }
      const freight=s===10 && [53,54,60,68,84].includes(id);
      // WATT owns the phase change. Accept, Undock and Transfer all use
      // 15, with the flight deck, Pause or Export replacing the old button.
      const cargo=s===1 && id===15 && word(40)<3 && !game.system_id()?word(40)+1:0;
      // Next Ship (1141) stays in the report and may be pressed again.
      const flightExit=cargo===2 || s===66 && [1140,1142,1143,1144,1145].includes(id) ||
        s===7 && [1,23,25].includes(id);
      const shared=s===7 && id===24;
      const restart=(s===0 || s===2) && id===2 || s===6 && id===13;
      const calendar=s===20 && id>=210 && id<=222;
      // Chrome can snap a tap in the gap to a button's edge. Compare
      // the next physical press with the actual lift, not that click.
      const point=(cargo || order || panelExit || freight) && source.lift || e;
      lastRelease=e.detail && (replacement.has(id) || unload || freight || flightExit || cargo || shared || restart || calendar || order || panelExit)
        ? {next:replacement.get(id),unload,freight,flightExit,cargo,shared,restart,calendar,order,panelExit,at:e.timeStamp,x:point.clientX,y:point.clientY}
        : undefined;
      if(e.detail && source.offer){
        offers.click(b,id,e);
        return;
      }
      game.site_touch(s,id,source.menu);
    },cls);
    // Every menu with a native decision shares the same focus lifetime.
    // In particular, selecting Cancel must retire a held Undock.
    const guardChoice=decision();
    b.onpointerdown=e=>{
      pressed={id:e.pointerId,...revision(),offer:offers.down(b,id,e)};
      if(guardChoice)pendingChoices.set(b,pressed);
    };
    b.onpointerup=e=>{
      if(pressed?.offer)offers.up(b,id,e);
      if(pressed?.id===e.pointerId)pressed.lift={clientX:e.clientX,clientY:e.clientY};
    };
    b.onpointercancel=e=>{
      if(pressed?.offer)offers.up(b,id,e);
      pendingChoices.delete(b);
      pressed=undefined;
    };
    // Choosing another control retires the held quote or clearance
    // even if the first keystroke only moved focus to Cancel or Back.
    if(guardChoice){
      // Focusing the new choice can scroll an unrelated part under
      // the finger. Suppress the compatibility click at its source.
      b.addEventListener('touchend',e=>{
        if(pressed?.movedTo){
          e.preventDefault();
          pendingChoices.delete(b);
          pressed=undefined;
        }
      },{passive:false});
    }
    b.onkeydown=e=>{
      if(e.code==='Space'){
        // A held key can repeat on the button that just received focus.
        // Only a new press on that button may arm a native release.
        if(e.repeat || s===63 || s===66)e.preventDefault();
        if(!e.repeat)space=revision();
      }
      if(e.code==='Enter' && e.repeat)e.preventDefault();
    };
    // On hybrid displays Chromium can omit the native Space click.
    // Deliver it once on release only to the same focused live button.
    if(s===63 || s===66)b.onkeyup=e=>{
      if(e.code!=='Space')return;
      e.preventDefault();
      if(space && document.activeElement===b)b.click();
    };
    b.onblur=()=>{space=undefined};
    b.dataset.action=String(id);
    return b;
  }
  function shortcut(id,label,cls='') {
    let lift;
    const b=button(label,e=>{
      // Shortcuts can receive a compatibility click without a new press.
      if((lastRelease?.panelExit || lastRelease?.flightExit && flying() && (id===18 || id===20)) && nearbyRepeat(e,lastRelease)){
        lastRelease.at=e.timeStamp;
        return;
      }
      if(e.detail && b.closest('.panel-return')){
        const point=lift || e;
        lastRelease={panelExit:true,at:e.timeStamp,x:point.clientX,y:point.clientY};
      }
      lift=undefined;
      game.key(id);
    },cls);
    b.onpointerup=e=>{if(b.closest('.panel-return'))lift={clientX:e.clientX,clientY:e.clientY};};
    b.onpointercancel=()=>{lift=undefined};
    return b;
  }
  function neutral() {
    stick=null;
    lateral=0;
    game.touch_stick(0,0);
    if(thumb) thumb.style.transform='';
    pad?.classList.remove('held');
  }
  function release() {
    for(const {el} of contacts.values()) el.classList.remove('held');
    contacts.clear();
    if(lensPoints.size)endLens();
    mask=pulse=0;
    neutral();
  }
  function hold(label, bits, style) {
    const b=node('button','axis '+style,label);
    b.type='button';
    b.onpointerdown=e=>{
      if(b.disabled || !steering() || e.button!==0) return;
      e.preventDefault();
      unlock();
      b.setPointerCapture(e.pointerId);
      contacts.set(e.pointerId,{bits,el:b});
      mask|=bits;
      pulse|=bits;
      b.classList.add('held');
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
      if(!contacts.delete(e.pointerId)) return;
      mask=0;
      for(const c of contacts.values()) mask|=c.bits;
      if(e.type==='pointercancel' || (screen()===56 && e.type==='lostpointercapture')) pulse&=~bits;
      if(!(mask&bits)) b.classList.remove('held');
    };
    return b;
  }
  // A second finger can still steer or thrust but cancels acquisition.
  shell.addEventListener('pointerdown',()=>{if(stick)stick.tap=false},true);
  function shipPoint(e){
    const rect=canvas.getBoundingClientRect();
    return [Math.floor(640*(e.clientX-rect.left)/rect.width),
      Math.floor(360*(e.clientY-rect.top)/rect.height)];
  }
  // Keep the old horizontal field (a 78vw portrait window, or the full
  // width in landscape) when a taller aperture exposes more terrain.
  function fitLens(now) {
    const view=canvas.parentElement.getBoundingClientRect();
    const rect=canvas.getBoundingClientRect();
    if(!view.width || !rect.width)return;
    const field=innerHeight>innerWidth ? Math.min(640,286*view.width/Math.min(.78*innerWidth,.45*innerHeight)) : 640;
    const scale=Math.fround(Math.max(.2,Math.min(1,640*view.width/rect.width/field,360*view.height/rect.height/286)));
    if(game.lens_scale.value!==scale){
      game.lens_scale.value=scale;
      // The first WATT frame supplies the button list for this layout.
      // Reproject it before presenting the newly measured aperture.
      game.frame(now);
    }
  }
  let lensStart;
  function endLens(){
    lensPoints.clear();
    game.pointer(0,0,3);
  }
  function lensGesture(e) {
    const id=e.pointerId;
    if(e.type==='pointerdown'){
      if(e.button!==0 || lensPoints.size===2)return;
      unlock();
      canvas.setPointerCapture(id);
    }else if(!lensPoints.has(id))return;
    if(e.type==='pointercancel' || e.type==='lostpointercapture')return endLens();
    if(e.type==='pointerup'){
      lensPoints.delete(id);
      if(!lensPoints.size)return endLens();
    }else lensPoints.set(id,[e.clientX,e.clientY]);
    const [[x,y],other]=lensPoints.values();
    // Two fingers feed only zoom. Re-anchor the WATT drag when fingers
    // change so lifting either one never swings the camera around.
    const point=other?[0,-2*Math.hypot(x-other[0],y-other[1])]:[x,y];
    if(e.type!=='pointermove'){
      game.pointer(0,0,3);
      game.pointer(320,180,1);
      lensStart=point;
    }else{
      game.pointer(320+Math.round(point[0]-lensStart[0]),180+Math.round(point[1]-lensStart[1]),0);
      drawnAt=-Infinity;
    }
  }
  canvas.addEventListener('lostpointercapture',e=>{if(lensPoints.has(e.pointerId))endLens()});
  function steer(e) {
    if(active && screen()===54){lensGesture(e);return true}
    if(!active || (screen()!==1 && screen()!==56 && !surfaceHelm())) return false;
    if(!steering()) return true;
    if(e.type==='pointerdown' && !stick && e.button===0) {
      unlock();
      const el=e.currentTarget, r=el.getBoundingClientRect();
      stick={id:e.pointerId,x:el===pad?r.left+r.width/2:e.clientX,
        y:el===pad?r.top+r.height/2:e.clientY,radius:el===pad?r.width*.38:60,
        tap:el===canvas && flying() && actions.has(1190) && !contacts.size && e.isPrimary && game.ship_at(...shipPoint(e)),
        start:e.timeStamp,epoch:game.berth_epoch.value};
      el.setPointerCapture(e.pointerId);
      pad.classList.add('held');
    }
    if(stick?.id!==e.pointerId) return true;
    // Only a short stationary sky tap can pick traffic. Once a drag
    // starts, returning to the origin never turns it back into a tap.
    if(stick.tap && Math.hypot(e.clientX-stick.x,e.clientY-stick.y)>5)stick.tap=false;
    if(e.type!=='pointerdown' && e.type!=='pointermove') {
      const touch=stick;
      neutral();
      if(touch.tap && e.type==='pointerup' && canvas.hasPointerCapture(touch.id) &&
         e.timeStamp-touch.start<400 && flying() &&
         touch.epoch===game.berth_epoch.value && actions.has(1190)){
        const [x,y]=shipPoint(e);
        if(game.ship_at(x,y)===touch.tap && game.pick_ship(x,y)){
          outputs();
          drawnAt=readAt=-Infinity;
        }
      }
      return true;
    }
    if(stick.tap)return true;
    let dx=(e.clientX-stick.x)/stick.radius, dy=(e.clientY-stick.y)/stick.radius;
    const length=Math.max(1,Math.hypot(dx,dy));
    dx/=length;dy/=length;
    if(driving()) {
      // The rover uses wheel directions. The lander and ship pass the
      // full stick travel to WATT for fine thrust near contact.
      lateral=(dx<-.25?1:dx>.25?2:0) | (dy<-.25?4:dy>.25?8:0);
    } else game.touch_stick(Math.round(60*dx),Math.round(60*dy));
    thumb.style.transform='translate('+dx*96+'%,'+dy*96+'%)';
    return true;
  }
  canvas.addEventListener('lostpointercapture',e=>{if(stick?.id===e.pointerId)neutral()});
  let immersive=false;
  function layout() {
    const enabled=!immersive && (navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches)
      && (Math.min(innerWidth,innerHeight)<=600 || Math.max(innerWidth,innerHeight)<=1100);
    release();
    game.pointer(0,0,3);
    game.touchUI.value=Number(enabled);
    game.tall_landing.value=0;
    game.lens_scale.value=1;
    active=enabled;
    if(!enabled){
      game.pad_left.value=game.pad_top.value=0;
      game.pad_right.value=639;
      game.pad_bottom.value=359;
      game.rover_half.value=320;
      game.rover_top.value=0;
    }
    document.body.classList.toggle('phone',enabled);
    deck.hidden=!enabled;
    if(!enabled)canvas.setAttribute('aria-label',desktopLabel);
    else canvas.removeAttribute('aria-description');
    last='';
    if(!active) {if(deck.querySelector(".feedback"))shell.append(feedback);deck.replaceChildren();delete shell.dataset.mode}
  }
  window.addEventListener('resize',layout);
  window.addEventListener('orientationchange',layout);
  layout();

  // Read only the glyphs WATT authorized for this frame. There is no
  // hidden briefing data in the DOM. Omit labels already on native buttons.
  // Reserve one live region across page changes, rotation and re-renders.
  // The desktop canvas carries the same WATT notice visually. On phones it
  // belongs outside the scrolling deck and any collapsed report.
  const feedback=node('div','feedback');
  feedback.setAttribute('role','status');
  feedback.setAttribute('aria-atomic','true');
  shell.append(feedback);
  const kinds=['','Info','Success','Blocked','Danger','Caution'];
  function panelFeedback(){
    let kind=0, message='';
    for(let i=0;i<game.runsDrawn.value;i++){
      const p=5308416+i*128;
      if(!bytes[p+15])continue;
      kind=bytes[p+15];
      message=decode.decode(bytes.subarray(p+16,p+16+bytes[p+14])).trim();
      break;
    }
    const label=kinds[kind];
    if(feedback.dataset.kind===label && feedback.lastChild?.textContent===message)return;
    if(!kind && !feedback.hasChildNodes())return;
    feedback.dataset.kind=label;
    if(kind)feedback.replaceChildren(node('strong','',label),node('span','',message));
    else feedback.replaceChildren();
    return true;
  }
  function lines() {
    const runs=[];
    for(let i=0;i<game.runsDrawn.value;i++){
      const p=5308416+i*128;
      if(bytes[p+15])continue;
      const t=decode.decode(bytes.subarray(p+16,p+16+bytes[p+14])).trim();
      if(t)runs.push({x:word(p),y:word(p+4),size:bytes[p+12],color:word(p+8),t});
    }
    return runs;
  }
  // Both passages publish one heading followed by label/value pairs.
  // Read the displayed row on every paint, even with reduced motion.
  // Keep the text accessible without declaring a ticking live region.
  const crossing=node('div','passage-readout');
  function passageStatus(){
    const row=lines().filter(r=>r.y===13);
    if(row.length!==3 && row.length!==5){
      crossing.remove();
      return;
    }
    const count=(row.length-1)/2;
    if(crossing.childElementCount!==count+1){
      crossing.replaceChildren(node('strong',''));
      for(let i=0;i<count;i++){
        const pair=node('span','');
        pair.append(node('span',''),node('b',''));
        crossing.append(pair);
      }
    }
    setText(crossing.firstChild,row[0].t);
    for(let i=1;i<=count;i++){
      const pair=crossing.children[i];
      setText(pair.firstChild,row[i*2-1].t);
      setText(pair.lastChild,row[i*2].t);
    }
    if(!crossing.isConnected)canvas.parentElement.append(crossing);
  }
  function scanActions(){
    actions.clear();
    for(let i=0;i<game.actionCount.value;i++){
      const p=10000+i*20;
      actions.set(word(p+16),textAt(word(10640+i*4)));
    }
  }
  function briefing(s,runs) {
    // The persistent browser alert stays visible even when the report scrolls.
    if(s===2 && game.storageError.value){
      const notice=textAt(game.save_notice(game.storageError.value,s));
      runs=runs.filter(r=>r.t!==notice);
    }
    if(s===3) return 'Tap a job to accept it, then undock. Autopilot holds without clearance. Tap Radio to request a berth after changing course. Drag the sky or the stick to steer. Hold Thrust or Brake with another thumb. Tap the signal to investigate. For manual docking, slow to 2 m/s within 12 m. Level pitch and roll. Aim for 0° outbound or 180° back.';
    if(s===5) return 'Drag the moon across the sun.';
    if(s===47) return 'Drag to frame your shot. Time is paused.';
    // Keep the actual date, available credits and all three consequences
    // from the WATT proposal together with its buttons, outside the report.
    if(calendarReview(s))runs=runs.filter(r=>
      r.y===17 && (r.x<411 || r.x>=493) ||
      r.x>=338 && [187,207,227].includes(r.y));
    // Short landscape decks need room for both choices without scrolling.
    // Keep the offer and its instructions. The canvas still shows the
    // portrait, journal header and desktop shortcuts.
    if(s===10 && actions.has(84) && window.innerHeight<400)
      runs=runs.filter(r=>(r.y>=68 && r.y<=154) || r.t.includes('SAVE FAILED'));
    if(s===1){
      // $berth_receipt draws two panels on one row. Keep the total
      // with CITATIONS when the phone wraps the fine onto a second line.
      const receipt=runs.filter(r=>r.y===60).sort((a,b)=>a.x-b.x);
      const citation=receipt.filter(r=>r.x<370).map(r=>r.t).join('\u00a0');
      const impact=receipt.filter(r=>r.x>=370).map(r=>r.t).join(' ');
      const report=runs.filter(r=>r.x<354 && r.y>=90 && r.y<=205 && r.x!==236)
        .map(r=>r.t.replace('AFTER LAUNCH USE F TO FLY AND DOCK FOR YOU.','TAP AUTOPILOT AFTER LAUNCH TO FLY AND DOCK.')).join('\n');
      return [citation,impact,report].filter(Boolean).join('\n');
    }
    // Keep the selected tool's name even when it also labels a button.
    if(s===59)runs=runs.map(r=>r.y===121 && r.x>=329?{...r,y:136}:r);
    if([55,57,59].includes(s))runs=runs.map(r=>r.y===17?{...r,y:28}:r);
    if(s===55){
      // Repeat the displayed WATT quote on Build so it stays visible
      // when the workshop header scrolls out of reach on short screens.
      const amount=x=>runs.find(r=>r.y===277 && r.x===x)?.t;
      const cr=amount(108),ore=amount(220);
      const build=controls.querySelector('[data-action="1016"]');
      build.disabled=!cr || !ore;
      setText(build,build.disabled?'Build unavailable':'Build\n'+cr+' CR + '+ore+' ore');
      runs=runs.map(r=>r.y===277 && r.x>=335?{...r,y:292}:r);
    }
    if(s===57)runs=runs.filter(r=>r.y!==177).map(r=>r.x<335?r:
      r.y===93?{...r,y:107}:r.y===269?{...r,y:282}:r);
    if(s===54)runs=runs.map(r=>r.x===435?{...r,y:30,t:'Drag to orbit · Pinch to zoom'}:r);
    if(s===17 || s===23)runs=runs.filter(r=>r.x>=305 || r.y<36 || r.y>=304)
      .map(r=>r.y<36 && r.x>=305?{...r,y:28}:r);
    // The survey title can also label the shortcut below the chart.
    if(s===23 && actions.has(288) && actions.has(289))runs=veilMarginRuns(runs);
    if(s===48)runs=runs.filter(r=>r.x>=305 || r.y<36).concat({x:220,y:14,t:'· DRAG TO SPIN'})
      .map(r=>r.y<36 && r.x>=305?{...r,y:28,heading:true}:(r.y===185 && r.x>=466 || r.y===177 && actions.has(1204))?{...r,y:34}:r.y===262?{...r,y:40}:r);
    // Put WATT's departure budget and leak reading first in the scrolling
    // chart. A held orbit has no departure-time button. A refusal already
    // uses the fixed live region, independent of this report's scroll.
    if(s===48 && actions.has(1182) && game.timeline_active()){
      const first=actions.has(1204)?153:104;
      runs=runs.map(r=>r.y===first || r.y===first+14?{...r,y:r.y-first-24}:r);
    }
    // The report is typeset below the miniature. Keep stock counts and
    // names grouped with their labels when a narrow display wraps them.
    if(s===62){
      // Native text retains the location and objective on a small screen.
      runs=runs.filter(r=>r.y===14 || r.y===305).map(r=>{
        if(r.y===14 && r.x>=236)return {...r,y:28};
        if(r.y===305 && r.x>=144)return {...r,y:320};
        return r;
      });
    }
    if(s===61){
      const level=runs.find(r=>r.x===221 && r.y===14);
      for(const b of controls.querySelectorAll('.level')){
        b.setAttribute('aria-pressed',String(actions.get(Number(b.dataset.action)).trim()===level?.t));
      }
      runs=runs.filter(r=>r.x>=380 || r.y<36 || r.y===330)
        .map(r=>r===level?{...r,t:'LEVEL '+r.t}:r);
    }
    if(s===53)runs=runs.map(r=>{
      if(r.y===288 && r.x>=336)return {...r,y:305};
      if(r.y<32 && r.x>=403)return {...r,y:32};
      if(r.y===84 && r.x>=505)return {...r,y:100};
      if(r.y===255 && r.x>=545)return {...r,y:270};
      return r;
    });
    const map=surfaceMap();
    const used=new Set([...actions.values()].map(t=>t.trim()));
    if(s===60){
      // Keep WATT's selected tool name even though it also labels a button.
      const tool=runs.find(r=>r.x===394 && r.y===140);
      for(const b of controls.querySelectorAll('.tool')){
        b.setAttribute('aria-pressed',String(actions.get(Number(b.dataset.action)).trim()===tool?.t));
      }
      runs=runs.filter(r=>r===tool || (r.x===514 && r.y===179) || ((r.x>=380 || r.y<38 || r.y>=304) && !used.has(r.t)));
    } else if(map) runs=runs.filter(r=>r.y===16 || (r.x>=410 && r.y>=242 && r.y<=290));
    const rows=[];
    for(const r of runs.filter(r=>map || r.heading || !used.has(r.t)).sort((a,b)=>a.y-b.y||a.x-b.x)){
      const prev=rows.at(-1);
      if(prev && r.y-prev.y<5)prev.t+=((towPanel(s) && (r.x===328 || r.x===438)) || (s===53 && [280,444,512].includes(r.x)) || (s===48 && r.x===520) ||
        (s===59 && r.x===485) || (s===55 && [210,465,170,485].includes(r.x)) || (s===57 && [180,460,163,465,485].includes(r.x))?' · ':'   ')+r.t;
      else rows.push({...r});
    }
    return rows.map(r=>r.t).join('\n').replace(/ WITH E AT /g,' IN FLIGHT AT ').replace('WITH E AS','IN FLIGHT AS');
  }
  // Keep the plotted course in the canvas. Reflow the WATT header and
  // coloured readings in place, excluding the desktop buttons at y=284.
  function orbitStatus(runs){
    let i=0, row;
    for(const r of runs){
      if(r.y<36)r.y=0;
    }
    for(const {x,y,t,color} of runs.sort((a,b)=>a.y-b.y||a.x-b.x)){
      if(y>=284 || (y && x<324))continue;
      let part=note.children[i++];
      if(!part){
        part=node('span','');
        note.append(part);
      }
      if(part.dataset.color!==String(color)){
        part.style.color='rgb('+(color&255)+','+((color>>8)&255)+','+((color>>16)&255)+')';
        part.dataset.color=String(color);
      }
      setText(part,(i===1?'':row===y?' ':'\n')+t.replace(/\s+/g,' '));
      row=y;
    }
    while(note.childElementCount>i)note.lastChild.remove();
  }
  // Keep the tower conversation separate from overheard traffic.
  // Read only the paused frame. WATT controls permissions and timing.
  function radioReport(runs){
    const row=y=>runs.filter(r=>r.y===y).sort((a,b)=>a.x-b.x).map(r=>r.t).join(y===35||screen()===66&&y===69?' · ':' ').replace(/\s+/g,' ');
    const rows=[35,69,85,116,133,151,170,187,197,207];
    const parts=rows.map(row);
    // Keep WATT's conditional countdown as one readable number. No
    // change to the actual in-flight alarm or the cancellation action.
    const tow=screen()===66 && game.aid_stage()===4 && game.aid_ship()===1;
    if(tow)parts[rows.indexOf(170)]=row(170).replace(/(\d) +\. +(\d)/,'$1.$2');
    if(screen()===66)parts[1]=parts[1].replace(/WAIT SEC · (\d+)/,'WAIT SEC $1');
    const key=parts.join('|');
    if(note.dataset.record===key)return;
    note.dataset.record=key;
    note.replaceChildren();
    for(const [i,t] of parts.entries())if(t){
      const line=node('div','line-'+rows[i],t);
      if(tow && rows[i]===170)line.classList.add('risk');
      if(rows[i]===197 && screen()===66 && game.life_fault())line.classList.add('fault');
      note.append(line);
    }
  }
  // Pair the two WATT log columns at phone width.
  function registerReport(runs) {
    const key=runs.map(r=>r.t).join('|');
    if(note.dataset.record===key)return;
    note.dataset.record=key;
    const field=(y,min=0,max=640)=>runs.filter(r=>r.y===y && r.x>=min && r.x<max)
      .sort((a,b)=>a.x-b.x).map(r=>r.t).join(' ').replace(/\s+/g,' ');
    const row=(cls,left,right='')=>{
      const line=node('div',cls);
      line.append(node('span','',left),node('span','',right));
      note.append(line);
    };
    note.replaceChildren();
    row('funds',field(14),field(17,0,485)+' · '+field(17,485));
    row('keel',field(50),field(56,230));
    row('owner',field(56,0,230),field(76));
    row('equipment',field(96),field(274,0,335));
    row('equipment',field(114),field(274,335));
    for(const y of [145,153,164,180,183,202,205,221,243]){
      if(field(y))row('history',field(y,0,485),field(y,485));
    }
  }
  const globe=s=>s===17||s===23||s===48;
  const charterMenu=s=>(s>=16 && s<=20) || (s>=22 && s<=26) || (s>=28 && s<=46);
  // The phone crops or hides the canvas in these menus. Its cursor must
  // never select a different action from the visible native buttons.
  const calendarReview=s=>s===20 && actions.has(216);
  // The journal list, its route confirmation and the Lark editor all
  // use the same cursor. Globe directions still rotate the surface.
  const cursorMenu=s=>flightDialog(s) || s===10 || (charterMenu(s) && !globe(s)) || s===55 || s===58;
  // Move only the cursor. WATT still authorizes each activation.
  function alignCursor(){
    if(cursorIndex<0 || game.actionCount.value!==actions.size)return;
    for(let n=0;n<actions.size && cursorIndex!==game.actionFocus.value;n++)game.key(12);
  }
  const clearance=s=>s===64 || s===65;
  const dialog=s=>[2,3,4,6,7,15].includes(s) || calendarReview(s);
  function decision(){
    const s=screen();
    // Keep arrows and WASD available to the plot editor outside review.
    return s===0 || s===9 || cursorMenu(s) || s===57 || s===59 || clearance(s) || dialog(s) ||
      (s===50 && actions.has(960));
  }
  function pinReturn(back,label){
    if(label)setText(back,label);
    back.classList.remove('primary');
    const exit=node('div','panel-return');
    exit.append(back);
    deck.prepend(exit);
    return exit;
  }
  function buildPanel(s) {
    note=node('div','brief');
    controls=node('div','choices');
    // The first freight contract has no free-flight row yet. Keep its
    // Guide alongside Map and Pause before the player leaves the berth.
    if(s===1 && word(40)<4 && !game.system_id())controls.classList.add('first-contract');
    if(s===0){
      const brand=node('h1','brand','SUNWAKE ');
      brand.append(node('em','','QUEST'));
      brand.append(node('span','','Echoes of the Ring'));
      deck.append(brand,controls,note);
    } else {
      if(s===9)note.textContent='Choose your pilot';
      deck.append(note,controls);
    }
    if(s===66){
      const rescue=node('canvas','responder');
      rescue.width=248;
      rescue.height=146;
      rescue.setAttribute('aria-hidden','true');
      aidImage=rescue.getContext('2d',{alpha:false});
      deck.append(rescue);
    }
    for(const [id,title] of actions){
      if(s===54){
        const label=id===1003?'Next':id===1005?'Wide':caption(title);
        const b=command(id,label);
        b.setAttribute('aria-label',id===1002?'Previous module':caption(title));
        controls.append(b);
        continue;
      }
      // The trailing B in a survey name is part of the name.
      const label=id===1206||id===1207?title:id===1067?caption(title).replace(/ m$/i,'\u00a0m'):id===1068?'Build':id===1182?caption(title).replace(/ T$/,''):id===1120?'Free flight':id===20?'Map':id===1190?'Contacts':
        s===1 && id===15 && actions.has(1120)?'Flight journal':caption(title);
      const primary=s===66?id===1142:s===65?id===1134:s===64?id===1126:sitePage(s)||s===61?false:s===58?[1041,1042,1045].includes(id):s===55?id===1016:s===57?id===1020:s===1?[15,99].includes(id):s===47?id===1:s===17?[930,110+game.site()].includes(id):s===48||s===23?false:
        s!==9 && !controls.childElementCount && ![2,6,15].includes(s);
      const b=command(id,label,primary?'primary':'');
      if(s===1 && id===15 && word(44)===0 && word(40)<2){
        const loaded=word(40)===1;
        b.classList.add(loaded?'depart':'accept');
        controls.append(node('span','moored',loaded?'Docked at Haven':'Docked'));
      }
      if(s===23 && (id===299 || id===625)){
        b.style.whiteSpace='pre-line';
        setText(b,title);
      }
      if(s===63){
        // Use the Wasm action rectangle so radio targets never jump on touch.
        const p=10000+20*controls.childElementCount;
        b.style.gridColumn=String(1+(word(p)-324)/102);
        b.style.gridRow=word(p+4)===284?'1':'2';
      }
      if(s===61 && id>=1081 && id<=1083)b.classList.add('level');
      if(s===60){
        if(id>=1061 && id<=1065)b.classList.add('tool');
        if(id>=1070 && id<=1073)b.classList.add('step');
      }
      if(s===9){
        b.prepend(node('span','portrait'));
        b.append(node('small','',id===50?'Freight guild · Frequency':'Shoal navigators · Phase'));
      }
      controls.append(b);
    }
    if(s===9)controls.append(shortcut(2,'Back','back'));
    if(decision()){
      controls.classList.add('decision');
      const buttons=[...controls.children];
      const select=target=>{
        const index=buttons.indexOf(target);
        if(index<0)return;
        for(const b of buttons){
          const press=pendingChoices.get(b);
          if(press && b!==target)press.movedTo=target;
          b.classList.toggle('primary',b===target);
        }
        if(cursorMenu(s) && screen()===s && actions.size===buttons.length){
          cursorIndex=index;
          alignCursor();
        }
      };
      // Neither pilot is selected until the player focuses a portrait.
      // Keep Request prominent during ordinary radio traffic. A
      // warning starts on Back, never the irreversible confirmation.
      if(s!==9 && (!clearance(s) || actions.has(1130) || actions.has(1137)))select(buttons[0]);
      // Capture WATT's original order before pinReturn moves Back.
      // Focus on the pinned button retires a held purchase as well.
      for(const b of buttons)b.addEventListener('focus',()=>select(b));
      // A replacement decision starts on WATT's first non-accepting
      // choice even when the previous page was scrolled.
      if(flightDialog(s) || s===2 && actions.has(1211)){
        note.id=towPanel(s)?'tow-terms':flightDialog(s)?'route-terms':'copy-terms';
        for(const b of buttons)b.setAttribute('aria-describedby',note.id);
        deck.scrollTop=0;
        buttons[0].focus({preventScroll:true});
      }
    }
    if(s===62){
      // Both orientations crop the sides of the scene. Preserve the actual
      // WATT map, including the heading pip, at a readable scale below it.
      const survey=node('div','survey');
      const map=node('canvas','locator');
      map.width=map.height=108;
      map.setAttribute('aria-hidden','true');
      iceMap=map.getContext('2d',{alpha:false});
      const legend=node('div','legend');
      legend.append(node('strong','','Icefall  /  −16 m'));
      for(const name of ['You','Exit','Store','Passage'])legend.append(node('span','',name));
      survey.append(map,legend);
      deck.prepend(survey);
    }
    if(sitePage(s))note.after(feedback);
    if(s===53 && actions.has(1060)){
      // Local facilities open directly below or beside the model, even
      // when a long radio report pushes project actions below the fold.
      const facilities=node('div','facilities');
      for(const id of [1060,1080])facilities.append(controls.querySelector('[data-action="'+id+'"]'));
      deck.prepend(facilities);
    }
    if(s===58 || s===61)deck.prepend(controls);
    if(s===48){
      // Keep every launch slot in place when a pin has no safe approach.
      if(actions.has(1204) && !actions.has(1201)){
        controls.querySelector('[data-action="1202"]').before(node('span','behind'));
      }
      if(actions.has(930)){
        for(const id of [931,932,933,1138,940]){
          const entry=controls.querySelector('[data-action="'+id+'"]');
          if(entry)controls.append(entry);
        }
      }
      const paths=controls.querySelector('[data-action="1100"]');
      if(paths){
        controls.querySelector('[data-action="1200"]').after(paths);
        // Keep launch modes together. The optional links share the Back row.
        for(const id of [1138,1182,992,993,940]){
          const action=controls.querySelector('[data-action="'+id+'"]');
          if(action)controls.append(action);
        }
      }
      for(const id of [994,995])controls.querySelector('[data-action="'+id+'"]')?.setAttribute('aria-pressed',String(actions.get(933).includes(id===994?'COAST':'CAPE')));
    }
    if(globe(s)){
      if(s===17){
        // Keep purchases and travel in place when sites rotate out of view.
        for(let id=110;id<=113;id++){
          if(!actions.has(id))controls.insertBefore(node('span','behind'),controls.children[id-110]);
        }
      }
      if(s===48)controls.append(shortcut(17,'Centre','centre-globe'));
    }
    if(s===47)controls.append(shortcut(16,'Roll left'),shortcut(17,'Roll right'));
    if(s===1){
      // Keep both ways to leave a berth on the first row.
      if(actions.has(1120)){
        const launch=controls.querySelector('[data-action="1120"]');
        controls.querySelector('[data-action="15"]').after(launch);
      }
      if(!actions.has(80))controls.append(shortcut(18,'Ship record'));
      controls.append(shortcut(20,'Photo mode'));
    }
    if(calendarReview(s) && !actions.has(100))controls.append(shortcut(2,'Back'));
    if(charterMenu(s) && !calendarReview(s)){
      // Keep the existing return action outside the scrolling action
      // list and report. On a short phone, even a closed charter report
      // can otherwise put the last button below the fold.
      const back=controls.querySelector('[data-action="100"]')||shortcut(2,'Back');
      const exit=pinReturn(back,s===16?'Back to ship':null);
      // Long reports remain available at phone text size without displacing actions.
      const detail=node('details','report');
      detail.append(node('summary','',globe(s)?'Drag globe · Report':'Read full report'),note);
      if(globe(s)){
        const bar=node('div','globe-bar');
        bar.append(detail,shortcut(17,'Centre','centre-globe'));
        exit.after(bar);
      }else exit.after(detail);
    }
    // Long loadout and contract lists also hid their existing return
    // controls on short screens. Keep the actual WATT action, not an
    // unconditional escape or a second button.
    if(s===55 || s===57){
      const back=controls.querySelector('[data-action="'+(s===55?1019:1029)+'"]');
      if(back)pinReturn(back,s===55?'Back to shipyard':'Back to ship design');
    }
  }
  function buildRoll(left,right){
    const roll=node('div','roll');
    roll.append(hold('↶ Roll',left,'roll-l'),hold('Roll ↷',right,'roll-r'));
    return roll;
  }
  function buildPad(){
    pad=node('div','pad');
    thumb=node('div','thumb');
    pad.setAttribute('aria-label','Drag to steer');
    pad.append(thumb);
    pad.onpointerdown=pad.onpointermove=pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=steer;
  }
  // Keep the return button in the same corner. Never collapse a held
  // control or move a live pointer target under a second finger.
  const tools=node('div','viewtools');
  shell.append(tools);
  // Inspect the last presented frame. Use a modal scroll area so a pan
  // cannot steer, spend ore or touch any of the live buttons underneath.
  let panorama,landingTime,rangeBadge,weatherBadge;
  // The scene is centred, but portrait layouts crop the sides of the
  // 640-unit projection. Measure only when layout changes, never per frame.
  const portrait=matchMedia('(orientation:portrait)');
  let visibleHalf=320;
  function compassCrop(){
    const c=canvas.getBoundingClientRect(),v=canvas.parentElement.getBoundingClientRect();
    if(c.width && c.height){
      game.rover_half.value=Math.floor(320*v.width/c.width);
      game.rover_top.value=Math.ceil(360*(v.top-c.top)/c.height);
    }
  }
  // Reserve whole rows for tools and weather, and the space between the
  // two helm controls when they overlay the landscape view.
  function landingCrop(){
    const c=canvas.getBoundingClientRect(),v=canvas.parentElement.getBoundingClientRect();
    if(!c.width || !c.height)return;
    const wind=weatherBadge.getBoundingClientRect();
    const top=Math.max(v.top,tools.getBoundingClientRect().bottom,wind.bottom);
    let left=v.left,right=v.right,bottom=v.bottom;
    for(const el of deck.querySelectorAll('.helm .pad,.helm .roll,.helm .engines')){
      const r=el.getBoundingClientRect();
      if(!r.width || r.top>=bottom || r.bottom<=top)continue;
      if(portrait.matches)bottom=Math.min(bottom,r.top);
      else if(el.classList.contains('pad'))left=Math.max(left,r.right+4);
      else right=Math.min(right,r.left);
    }
    game.pad_left.value=Math.ceil(640*(left+2-c.left)/c.width);
    game.pad_right.value=Math.floor(640*(right-2-c.left)/c.width)-1;
    game.pad_top.value=Math.ceil(360*(top+2-c.top)/c.height);
    game.pad_bottom.value=Math.floor(360*(bottom-2-c.top)/c.height)-1;
  }
  const cropObserver=new ResizeObserver(()=>{
    if(canvas.clientWidth)visibleHalf=320*Math.min(1,canvas.parentElement.clientWidth/canvas.clientWidth);
    if(!active)return;
    if(driving() || mode==='flight')compassCrop();
    if(mode==='landing' && rangeBadge)landingCrop();
    if(mode!=='flight')return;
    // Keep the entire upper edge of a cropped reticle clear of live buttons.
    // The optional signal can appear or disappear without a viewport resize.
    const rect=canvas.getBoundingClientRect();
    if(!rect.width || !rect.height)return;
    const bar=tools.getBoundingClientRect(),event=task.getBoundingClientRect();
    game.toolbar_right.value=Math.ceil(640*(bar.right-rect.left)/rect.width);
    game.toolbar_bottom.value=Math.ceil(360*(bar.bottom-rect.top)/rect.height);
    game.task_left.value=event.width?Math.floor(640*(event.left-rect.left)/rect.width):640;
    game.task_bottom.value=event.height?Math.ceil(360*(event.bottom-rect.top)/rect.height):0;
  });
  cropObserver.observe(tools);
  cropObserver.observe(canvas);
  cropObserver.observe(canvas.parentElement);
  function rangeStatus(){
    const x=game.padX.value;
    rangeBadge.hidden=!x;
    if(!x)return;
    const metres=game.padMetres.value;
    const offset=x-320;
    const side=Math.abs(offset)+18<=visibleHalf?'':offset<0?'left':'right';
    if(rangeBadge.dataset.side!==side)rangeBadge.dataset.side=side;
    setText(rangeBadge,(side==='left'?'◀ ':side===''?'Range ':'')+metres+' m'+(side==='right'?' ▶':''));
    rangeBadge.setAttribute('aria-label','Landing site '+side+', '+metres+' metres');
  }
  const steeringHeld=()=>!!stick || contacts.size>0 || (keyboardAxes()&255)!==0;
  function inspect(s){
    if(steeringHeld() || panorama?.open || s!==screen())return;
    release();
    game.land_realtime();
    const modal=node('dialog','panorama');
    modal.dataset.scene=String(s);
    modal.setAttribute('aria-label','Paused. Swipe to explore the scene.');
    const strip=node('div','strip');
    const still=node('canvas','still');
    const [x,y,w,h]=s===53?[0,44,316,208]:s===62?[119,35,402,260]:
      s===1?[0,42,640,232]:[0,46,640,254];
    const scale=canvas.width/640;
    still.width=w*scale;
    still.height=h*scale;
    still.getContext('2d').drawImage(canvas,x*scale,y*scale,still.width,still.height,0,0,still.width,still.height);
    strip.append(still);
    if(s===53)strip.addEventListener('scroll',syncSurvey);
    const resume=button('Resume',()=>modal.close(),'resume-view');
    modal.append(strip,resume);
    modal.onclose=()=>modal.remove();
    document.body.append(modal);
    panorama=modal;
    modal.showModal();
    centreView();
  }
  // Base Ops paints the west pressure gate and all 64 plots together at
  // x=17..69 in the 316 px model column. Keep their original hit-free
  // canvas position. Reveal the inset only when the whole grid fits.
  function showSurvey(view){
    const scale=view.firstElementChild.getBoundingClientRect().width/316;
    const clipped=view.scrollLeft>16*scale || view.scrollLeft+view.clientWidth<71*scale;
    view.classList.toggle('crop-survey',clipped);
    if(view===canvas.parentElement){
      const grid=tools.querySelector('.survey-toggle');
      if(grid){
        grid.hidden=getComputedStyle(view).overflowX!=='auto' || (view.scrollWidth-view.clientWidth)/2<=16*scale;
        setText(grid,clipped?'Show grid':'Centre');
      }
    }
  }
  function syncSurvey(event){showSurvey(event.currentTarget)}
  canvas.parentElement.addEventListener('scroll',event=>{
    if(screen()===53)syncSurvey(event);
  });
  function centreView(){
    if(!panorama?.open)return;
    const strip=panorama.firstChild;
    strip.scrollLeft=(strip.scrollWidth-strip.clientWidth)/2;
    if(panorama.dataset.scene==='53')showSurvey(strip);
  }
  window.addEventListener('resize',centreView);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && panorama?.open)panorama.close();
  });
  function viewTools(s,reset){
    if(weatherBadge)cropObserver.unobserve(weatherBadge);
    tools.replaceChildren();
    weatherBadge=landingTime=rangeBadge=null;
    if(reset)shell.classList.remove('scenic','wide');
    if(!['flight','landing'].includes(mode) && ![53,62].includes(s))return;
    const sync=()=>{
      const scenic=shell.classList.contains('scenic');
      if(s===53){
        const view=canvas.parentElement;
        // Only the swipeable canvas contains the model alone. The fixed
        // layouts also contain the report to its right, outside the crop.
        view.scrollLeft=getComputedStyle(view).overflowX==='auto'
          ?(view.scrollWidth-view.clientWidth)/2:0;
        showSurvey(view);
      }
      focus.textContent=scenic?'Controls':'View';
      look.hidden=!scenic;
      wide.hidden=scenic;
      focus.setAttribute('aria-pressed',String(scenic));
      wide.textContent=shell.classList.contains('wide')?'Close up':'Wide';
      // Showing the stick can move the safe edges without resizing any
      // observed element, especially after rotating in a wide landing view.
      if(s===49 && rangeBadge)landingCrop();
    };
    const focus=button('',()=>{
      if(steeringHeld())return;
      // A landing pilot can keep both neighbouring sites in view while hiding controls.
      if(s!==49)shell.classList.remove('wide');
      shell.classList.toggle('scenic');
      deck.scrollTop=0;
      sync();
    },'focus-view');
    const wide=button('',()=>{
      if(steeringHeld())return;
      shell.classList.remove('scenic');
      shell.classList.toggle('wide');
      sync();
    },'lens');
    const look=button('Look',()=>inspect(s),'inspect-view');
    if(s===53)tools.append(button('Show grid',()=>{
      const view=canvas.parentElement;
      view.scrollLeft=view.classList.contains('crop-survey')?0:(view.scrollWidth-view.clientWidth)/2;
      showSurvey(view);
    },'survey-toggle'));
    tools.append(focus,look);
    if(mode==='flight' || mode==='landing')tools.append(wide);
    if(mode==='landing'){
      weatherBadge=node('span','ground-wind');
      tools.append(weatherBadge);
      cropObserver.observe(weatherBadge);
    }
    if(s===49 && (piloting() || rescueBar())){
      landingTime=command(1180,'','landing-time');
      rangeBadge=node('span','pad-range');
      rangeBadge.hidden=true;
      tools.append(rangeBadge,landingTime);
    }
    sync();
  }
  function landingMeter(){
    const field=node('div','');
    field.append(node('span',''),node('b',''));
    return field;
  }
  function buildLanding(){
    telemetry=node('div','landing-data');
    for(let i=0;i<5;i++)telemetry.append(landingMeter());
    note=node('div','notice');
    controls=node('div','switches');
    const helm=node('div','helm');
    if(piloting() || driving()){
      buildPad();
      const engines=node('div','engines');
      if(driving()) engines.append(hold('Drive',4,'thrust'),hold('Reverse',8,'brake'));
      else if(systemHelm()) engines.append(hold('Thrust',128,'thrust'),hold('Reverse',64,'brake'));
      else engines.append(hold('Lift',128,'thrust'),hold('Descend',64,'brake'));
      helm.append(pad);
      if(systemHelm())helm.append(buildRoll(4,8));
      helm.append(engines);
    } else helm.hidden=true;
    deck.append(telemetry,note,helm,controls);
    if(driving())note.after(feedback);
  }
  // The AGL label at (66,10) appears only over raised ground. Check its
  // leading and trailing edges even between normal instrument refreshes.
  function hasClearance(){
    for(let i=0;i<game.runsDrawn.value;i++){
      const p=5308416+i*128;
      if(word(p)===66 && word(p+4)===10 && !bytes[p+15])return true;
    }
    return false;
  }
  function landingStatus(runs,gap){
    if(rangeBadge)rangeStatus();
    if(systemHelm()){
      const dry=!actions.has(934);
      for(const b of deck.querySelectorAll('.engines .axis'))b.disabled=dry;
      canvas.setAttribute('aria-label',dry?'Coasting. Drag to turn or hold Roll.':
        'Drag the sky or stick to turn. Hold Roll, Thrust or Reverse.');
    }
    const weather=systemHelm() || rescueBar()?0:game.wx_kind();
    weatherBadge.hidden=!weather;
    if(weather){
      const name=['','Mist','Snow','Rain','⚡ Lightning','Dust'][weather];
      weatherBadge.classList.toggle('storm',weather===4);
      setText(weatherBadge,name+' · '+Math.round(game.wx_ground())+' m/s');
    }
    // All displayed values come from the current cockpit. Refresh labels
    // in place so taking manual control never drops a held stick.
    // WATT inserts a separate height above terrain only over a raised
    // footprint. Never concatenate its label or value with datum altitude.
    const fields=gap?[16,66,130,252,380,500,640]:[16,130,252,380,500,640];
    if(gap && telemetry.childElementCount===5)telemetry.firstElementChild.after(landingMeter());
    if(!gap && telemetry.childElementCount===6)telemetry.children[1].remove();
    for(let i=0;i<fields.length-1;i++){
      const column=runs.filter(r=>r.x>=fields[i] && r.x<fields[i+1]);
      const row=(min,max)=>column.filter(r=>r.y>=min && r.y<max).map(r=>r.t).join(' ');
      setText(telemetry.children[i].firstChild,row(0,22));
      setText(telemetry.children[i].lastChild,row(22,46));
    }
    const tip=piloting() && runs.find(r=>r.y===285);
    const work=runs.filter(r=>r.y===315&&r.x<=86);
    const title=runs.find(r=>r.x===16&&r.y===304);
    const site=[title?.t,work.map(r=>r.t).join(' ')].filter(Boolean).join(' · ');
    const lift=screen()===49 && runs.find(r=>r.x===108 && r.y===315 && actions.has(998));
    const liftRuns=lift?runs.filter(r=>r.y===315 && r.x>=108):[];
    const liftReport=liftRuns.map(r=>r.t).join(' ');
    const status=runs.filter(r=>r.y>=300 && r.y<324 && !liftRuns.includes(r)).map(r=>
      r===title&&work.length?site+' ·':work.includes(r)?'':r.t).filter(Boolean).join(' ');
    const manual=piloting() && actions.get(934)?.includes('AUTOPILOT');
    const cue=tip && !game.pass_left() && !/UNSAFE|HOLD LIFT/.test(status);
    const guidance=systemHelm()?runs.filter(r=>r.y===304).map(r=>r.t).join(' · '):
      game.pass_left() ?
      [site,'Ignition in '+game.nav_seconds(game.pass_left())+' s'].join(' · ') :
      cue?[site,manual?'Manual':'Auto',tip.t].join(' · '):status;
    const warning=screen()===49 && runs.filter(r=>r.y===56).map(r=>r.t).join(systemHelm()?' · ':' ').replace(/\s+/g,' ');
    note.classList.toggle('tower-alert',!!warning || (lift?.color>>>0)===0xff398bff);
    // Keep the receipt on its own line even in the short landscape layout.
    const summary=lift && warning ? site+' · '+liftReport : guidance;
    setText(note,[summary,warning||liftReport].filter(Boolean).join('\n'));
    let i=0;
    for(const [id,title] of actions){
      if(id===1180)continue;
      // The sixth thumb target, if present, is the separate rescue call.
      const label=id===1205||id===1208?title:id===1131?caption(title).replace('RADIO L / ','Radio\n'):
        id===934?(manual?'Auto':'Manual'):id===936&&piloting()&&!systemHelm()?'Abort':caption(title);
      let b=controls.children[i++];
      if(b?.dataset.action===String(id)) setText(b,label);
      else {
        const next=command(id,label,id===934 || id===971?'primary':'');
        if(id===1208)next.disabled=true;
        if(b)b.replaceWith(next);else controls.append(next);
        b=next;
      }
      if(id===1131)b.classList.toggle('clear',!warning && !!game.tower_permit() && !game.tower_wait());
    }
    while(controls.childElementCount>i)controls.lastChild.remove();
    // Keep the call/latch slot open when WATT has neither action.
    const slots=actions.has(1240)?6:5;
    controls.style.setProperty('--count',String(rescueBar()?4:systemHelm()?slots:Math.max(i,1)));
  }
  function buildDuel(){
    telemetry=node('div','duel-data');
    for(let i=0;i<7;i++){
      const field=node('div','');
      field.append(node('span',''),node('b',''));
      telemetry.append(field);
    }
    note=node('div','notice');
    controls=node('div','switches');
    deck.append(telemetry,note);
    if(dueling()){
      const helm=node('div','helm');
      buildPad();
      const engines=node('div','engines');
      engines.append(hold('Thrust',4,'thrust'),hold('Brake',8,'brake'));
      helm.append(pad,engines);
      // Thrust and sustained fire share a mask. Steering stays analog.
      // WATT removes the trigger when unarmed or guiding. Changes to
      // the action list release every contact before replacing the deck.
      if(actions.has(1031)){
        const fire=hold('Fire',256,'fire');
        fire.dataset.action='1031';
        helm.append(fire);
      }
      deck.append(helm);
    }
    for(const [id,title] of actions){
      if(id===1031)continue;
      const label=id===1039?(word(44)&1?'Resume flight':'Back to shipyard'):caption(title).replace(/ ?\/ F$/,'');
      const b=command(id,label,id===1039?'primary':'');
      if(id===1030)b.setAttribute('aria-pressed',String(label==='AIM ON'));
      controls.append(b);
    }
    deck.append(controls);
  }
  function duelStatus(runs){
    // WATT changes the sixth field from weapon readiness to radio progress.
    for(let i=0;i<7;i++){
      const x=12+90*i;
      const field=telemetry.children[i];
      setText(field.firstChild,runs.find(r=>r.x===x && r.y===9)?.t||'');
      setText(field.lastChild,runs.find(r=>r.x===x && r.y===23)?.t||'');
    }
    setText(note,runs.find(r=>r.y===285)?.t||'');
  }
  // Range rate is positive for a receding contact, in both displays.
  function laneRate(i){
    const value=game.lane_rate(i);
    return (value>0?'+':'')+value.toFixed(1);
  }
  // A paused list uses the same fixed lane IDs as picking a rendered hull.
  function buildContacts(){
    const pell=game.system_id()===1;
    const heading=node('h2','',pell?'Pell contacts':'Ship contacts');
    heading.append(node('span','','Paused'));
    const blocked=!!game.drive_warning();
    const help=node('p','',blocked?'Track only. + means moving away.':
      pell?'Tap to track. Use Match for speed. + means moving away.':
      'Tap to lock. Autopilot follows a reachable ship. + means moving away.');
    const list=node('div','lane-list'), footer=node('div','lane-tools');
    const current=game.lock_lane();
    for(const id of actions.keys()){
      if(id===1 || id===1197){
        footer.append(command(id,id===1?'Back':'Clear lock'));
        continue;
      }
      const i=id-1191;
      if(i<0 || i>=6)continue;
      const b=command(id,'','lane');
      b.setAttribute('aria-pressed',String(i===current));
      const ready=!!game.lane_ready(i);
      b.classList.toggle('reachable',ready);
      b.append(node('strong','',textAt(game.lane_name(i))),
        node('span','',Math.round(game.lane_range(i))+' m · '+game.lane_bearing(i)+'°'),
        node('small','',(i===current?'Locked · ':'')+(ready?'Reachable':pell || blocked?'Track only':'Out of reach')),
        node('span','',laneRate(i)+' m/s'));
      list.append(b);
    }
    deck.append(heading,help,list,footer);
  }
  function buildFlight(){
    telemetry=node('div','readings');
    for(const label of ['Range m','Speed m/s','Margin m','Heading']){
      const field=node('div','',label);
      field.append(node('b',''));
      telemetry.append(field);
    }
    telemetry.append(command(1139,'Mayday','sos'),shortcut(2,'Pause'));
    note=node('div','notice');
    destination=command(1121,'','target');
    lock=node('span','route-lock');
    advice=node('span','');
    advice.id='patrol';
    advice.setAttribute('role','status');
    radio=command(1124,'','berth-radio');
    traffic=command(1190,'Contacts','berth-radio ships');
    note.append(destination,lock,advice,radio,traffic);
    if(task)cropObserver.unobserve(task);
    task=node('div','task');
    cropObserver.observe(task);
    const instruments=node('div','instruments');
    gauges=node('div','gauges');
    info=node('div','angles');
    life=node('div','life-support');
    air=node('span','air');
    loop=node('span','');
    loop.setAttribute('role','status');
    life.append(air,loop);
    instruments.append(gauges,info,life);
    controls=node('div','switches');
    controls.append(command(16,'Autopilot'),command(17,'Match'),command(18,'Coast'),
      command(19,'Time ×1'),command(20,'Map'),command(15,'Dock'),shortcut(18,'Log'),shortcut(20,'Photo'));
    const helm=node('div','helm');
    buildPad();
    const roll=buildRoll(64,128);
    const engines=node('div','engines');
    engines.append(hold('Thrust',4,'thrust'),hold('Brake',8,'brake'));
    drives=engines.children;
    helm.append(pad,roll,engines);
    deck.append(telemetry,note,instruments,task,helm,controls);
  }
  // WATT owns the reserve and crew demand. Announce fault transitions,
  // leaving the per-second countdown outside the live region.
  const airLabels=['Air loop OK','Power loss','Hull leak','No power + leak','Suit only'];
  const airAdvice=['Release thrust','Mayday for repair','Coast + Mayday','Pause for rescue'];
  function lifeStatus(mayday){
    const fault=game.life_fault();
    life.classList.toggle('fault',!!fault);
    setText(air,fault?'Air '+game.life_seconds()+'s':'');
    const message=fault?airLabels[fault]+' · '+airAdvice[game.cabin_advice(fault,game.life_cause(),Number(mayday))]:
      'Air loop OK · Crew '+game.life_crew();
    setText(loop,message);
  }
  // The actual marker can fall outside a zoomed phone view. Mirror its
  // cockpit-relative direction without using world yaw or moving a hit area.
  const targetDirection=['↖ Up left','↑ Up','↗ Up right','← Left','Ahead','Right →',
    '↙ Down left','↓ Down','↘ Down right','← Aft left','Aft right →'];
  function flightStatus(runs) {
    const level=game.dispatch_level();
    const idle=game.course_idle();
    const lane=game.lock_lane(), tracking=lane>=0;
    // Avoid re-running the active formation forecast in the browser.
    const reachable=tracking && actions.has(16);
    const port=runs.find(r=>r.x===14&&r.y===9)?.t||'';
    const permit=game.berth_status();
    const sos=telemetry.children[4];
    sos.hidden=!actions.has(1139);
    lifeStatus(!sos.hidden);
    sos.classList.toggle('calling',game.aid_stage()!==0);
    const hideRadio=!actions.has(1124);
    if(radio.hidden!==hideRadio)radio.hidden=hideRadio;
    traffic.hidden=!hideRadio || !actions.has(1190);
    if(!radio.hidden){
      const label=['No permit','Waiting','Clear','Expired','Booked'][permit];
      setText(radio,'Radio\n'+label);
      if(radio.dataset.permit!==String(permit))radio.dataset.permit=String(permit);
    }
    const auto=word(48)===2, match=word(48)===1, fast=game.warp.value>1;
    const fixed=!actions.has(1121);
    if(destination.hidden!==fixed)destination.hidden=fixed;
    // WATT owns the list of switchable flights. A fixed contract provides
    // context in the same slot without suggesting a disabled command.
    if(lock.hidden===fixed)lock.hidden=!fixed;
    if(fixed){
      setText(lock,tracking?port+'\n'+(match?'Matching':'Track only')+'\nContacts to clear':port+'\nTarget locked\n'+(word(40)===4?'Until home lane':'Until first delivery'));
    }else{
      const action=tracking?'Select port':idle?'Choose target':'Change target';
      setText(destination,port+'\n'+action);
    }
    telemetry.children[3].firstChild.nodeValue=level?'Patrol m':'Heading';
    telemetry.children[3].classList.toggle('warn',!!level);
    const ready=!idle && runs.some(r=>r.t==='READY');
    // Keep the live countdown outside the screen reader's status region.
    const tenths=game.alarm_time.value,impact=tenths>=0;
    const danger=impact ? [game.alarm_name,game.alarm_bearing,game.alarm_action]
      .map(label=>textAt(label.value)).join('\n') : '';
    telemetry.children[2].firstChild.nodeValue=impact?'Impact':tracking?'Rate m/s':'Margin m';
    const values=[tracking?Math.round(game.lane_range(lane)):idle?'—':Math.trunc(game.range()),Math.trunc(game.speed()),
      impact?(tenths/10).toFixed(1)+'s':tracking?laneRate(lane):idle?'—':ready?'Ready':Math.trunc(game.margin()),level?game.dispatch_range():word(96)+'°'];
    for(let i=0;i<4;i++)setText(telemetry.children[i].lastChild,String(values[i]));
    telemetry.children[2].classList.toggle('warn',impact || (!tracking && values[2]<0));
    const isolated=!actions.has(17);
    const airAlarm=game.life_fault()!==0;
    if(controls.children[3].disabled!==airAlarm)controls.children[3].disabled=airAlarm;
    if(drives[0].disabled!==isolated){
      if(isolated)release();
      drives[0].disabled=drives[1].disabled=controls.children[1].disabled=isolated;
    }
    const noPilot=isolated || (tracking?!auto && !reachable:!!idle);
    if(controls.children[0].disabled!==noPilot)controls.children[0].disabled=noPilot;
    if(controls.children[5].disabled!==!!idle)controls.children[5].disabled=!!idle;
    for(const [i,on] of [[0,auto],[1,match],[3,fast],[5,ready]])
      controls.children[i].setAttribute('aria-pressed',String(on));
    setText(controls.children[3],'Time ×'+game.warp.value);
    setText(gauges,'Fuel '+Math.floor(word(100)/100)+'%   Heat '+Math.floor(word(104)/100)+'%   Power '+Math.floor(word(108)/100)+'%');
    const bearing=tracking?'   Bearing '+game.lane_bearing(lane)+'°':'';
    const coast=tracking || idle?'':'   Coast miss '+game.coast_miss()+' m';
    setText(info,'Pitch '+word(164)+'°   Roll '+word(168)+'°'+bearing+coast);
    const status=runs.find(r=>r.x===158 && r.y===280)?.t;
    const compact=shell.classList.contains('scenic');
    const help=isolated?'Drive off · Pause for rescue':auto?'Autopilot on · Steer to take over':match?'Matching speed · Tap Match to cancel':compact?'Drag to steer · Look pauses':'Drag to steer · Hold thrust or brake';
    const extra=runs.filter(r=>r.y===61 || (r.x===417&&r.y===59)).map(r=>r.t).join(' ');
    const msg=extra || (status && !/AUTOPILOT ACTIVE|MATCHING PORT|W THRUST|PRESS ENTER/.test(status)?status:ready?'Aligned · Tap Dock':help);
    advice.classList.toggle('alert',level>0 || impact);
    const origin=['','COAST ','CAPE '][word(7103952)];
    // The WATT patrol strip owns both the stand-off distance and any
    // drive restriction. Never add a thrust command to a suit warning.
    const alert=level?origin+(level===2?'NAVY · ':'POLICE · ')+
      (status||'').split(/ +\/ +/).reverse().join(' · '):'';
    // Translate only the desktop shortcut, never replace refusal messages.
    const tip=extra?msg:idle && status?.startsWith('TUG RELEASED')?'Tug released · Tap target arrow':
      idle && status?.startsWith('FREE FLIGHT')?'Tap the arrow to pick a target':
      game.course_hold() && /^(HAVEN|KESTREL) /.test(msg)?msg+' · '+(ready?'Tap Dock':'Dock manually'):msg;
    const approach=ready && !radio.hidden && !extra;
    const hint=!level && game.aid_stage() && status?status.replace('MAYDAY Y','MAYDAY').replace('Y TO CANCEL','MAYDAY TO CANCEL'):approach && permit===1?'Aligned · Awaiting clearance':
      approach && [0,3].includes(permit)?'Aligned · Request berth on Radio':tip;
    const trackingHint=tracking && !game.aid_stage() && !extra?
      targetDirection[game.lock_turn.value]+'\n'+
        (game.follow_matched()?'Speed matched':auto?'Following':match?'Matching speed':reachable?'Tap Autopilot':
          game.drive_warning()?'Track only':game.system_id()===1?'Use Match':'Out of reach'):hint;
    // Replace only the generic steering prompt. Leave radio, emergency,
    // refusal and hazard messages in control of their existing strip.
    const turn=game.lock_turn.value;
    const portHint=!idle && !auto && !match && !isolated && !airAlarm &&
      !game.aid_stage() && turn!==4 && hint===help;
    setText(advice,danger || (level?alert:portHint?'Port · '+targetDirection[turn]+'\nDrag to steer':trackingHint));
    const event=[585,77,21].find(id=>actions.has(id));
    if(String(event)!==task.dataset.event){
      task.replaceChildren();
      task.dataset.event=String(event);
      if(event)task.append(command(event,'','primary'));
    }
    if(event)setText(task.firstChild,caption(actions.get(event)));
  }
  // A rebound can replace a countdown or remove it between ordinary
  // telemetry samples. Present all four WATT fields from the same frame.
  let alarmTime=-1,alarmName,alarmBearing,alarmAction;
  function alarmChanged(){
    const t=game.alarm_time.value;
    if(t<0 && alarmTime<0)return false;
    const name=game.alarm_name.value,bearing=game.alarm_bearing.value,action=game.alarm_action.value;
    const changed=t!==alarmTime || name!==alarmName || bearing!==alarmBearing || action!==alarmAction;
    alarmTime=t;
    alarmName=name;
    alarmBearing=bearing;
    alarmAction=action;
    return changed;
  }
  function render(){
    const feedbackChanged=panelFeedback();
    if(!active){
      // The HD desktop has no DOM controls. Expose the WATT flight report
      // and its current actions without announcing every altitude change.
      const scene=screen();
      // Next Target, Plan Home and End Scan identify stationary reports.
      // Exclude the running orbital clock and ordinary flight telemetry.
      const menuExit=charterMenu(scene)?100:scene===55?1019:scene===57?1029:0;
      if(scene===63 || scene===48 || scene===49 || scene===66 || menuExit)scanActions();
      const iceLog=scene===23 && actions.has(299);
      const orbitReport=scene===63 && (actions.has(1235) || actions.has(1236) || actions.has(1101) || actions.has(1110) || actions.has(1221));
      const fullReport=flightDialog(scene) || scene===48 || scene===12 || scene===65 || scene===66 || orbitReport || iceLog;
      if(scene===49 || scene===51 || scene===63 || fullReport){
        // Keep the rover status and pad name, but omit changing speed.
        // On the tether expose cabin alerts, the stop reason and actions
        // without repeating the clock, range or orbital velocity.
        const tether=scene===63 && actions.has(1227);
        // Trim commands exist only while stopped. Include the signed
        // correction then, but never announce each moving centimetre.
        const trim=tether && (actions.has(1223) || actions.has(1224));
        let report=lines().filter(r=>{
          if(fullReport)return true;
          if(scene===51)return r.y>=300 || (r.x===500 && r.y===14);
          if(scene===63)return r.y===39 || (tether && (
            r.y===52 || r.y===78 || r.y===100 || (r.y===166 && (trim || actions.has(1228) ||
              actions.has(1229) || actions.has(1230))) || r.y>=284));
          return r.y===56 || r.y>=300 || scene===49 && actions.has(1240) && r.y===282;
        }).map(r=>r.t).join(' ');
        if(tether || orbitReport || iceLog || flightDialog(scene) || scene===48 || scene===66){
          const selected=[...actions.values()][game.actionFocus.value];
          if(selected)report+=' · Selected '+selected;
        }
        if(!report)canvas.removeAttribute('aria-description');
        else if(canvas.getAttribute('aria-description')!==report)canvas.setAttribute('aria-description',report);
      }else if(menuExit && actions.has(menuExit)){
        // The desktop control is drawn by WATT. Expose its actual label
        // and the verified keyboard route without inventing another action.
        const title=lines().find(r=>r.y===13)?.t;
        const report=(title?title+' · ':'')+caption(actions.get(menuExit))+' · Press Escape to return.';
        if(canvas.getAttribute('aria-description')!==report)canvas.setAttribute('aria-description',report);
      }else if(canvas.hasAttribute('aria-description'))canvas.removeAttribute('aria-description');
      return;
    }
    const s=screen();
    scanActions();
    mode=s===69?'contacts':flying()?'flight':flightDialog(s)?'dialog':surfaceHelm()?'landing':surfaceMap()?'map':
      s===64||s===65||s===66?'radio':s===56?'duel':s===1?'berth':s===0?'home':s===9?'pilots':s===47?'photo':
      s===11||s===27?'passage':dialog(s)?'dialog':'panel';
    const key=mode==='flight'?mode:mode==='landing'?s+'|'+piloting()+'|'+systemHelm()+'|'+rescueBar():s+'|'+[...actions].join('|');
    const changed=key!==last;
    const now=performance.now();
    let reading;
    if(changed){
      const prev=shell.dataset.page;
      // Settings and workshop parts replace their own labels. Keep
      // keyboard focus on the same option, never on a purchase or on
      // a replacement panel after navigation or rotation.
      const option=last && (s===4 || s===55) && prev===String(s) &&
        deck.querySelector('button[data-action]:focus-visible')?.dataset.action;
      // A phone resize invalidates the layout even on the same paused
      // page. Restore a deliberately opened report only in that case.
      // Actual scene changes must start with a fresh, closed report.
      const report=!last && prev===String(s) && deck.querySelector('details.report[open]');
      if(report)reading={top:deck.scrollTop,focused:report.firstChild===document.activeElement};
      release();
      cursorIndex=-1;
      if(deck.contains(feedback) && !sitePage(s))shell.append(feedback);
      deck.replaceChildren();
      shell.dataset.mode=mode;
      shell.dataset.page=String(s);
      canvas.setAttribute('aria-label',globe(s)?'Drag to spin the globe. Use Centre to reset.'+
        (s===48 && game.system_id()===3?' Wisp ice. Tap the surface or mark the centre. No permit needed.':s===48?' Preview Coast or Cape, or use Free pin to mark any point on the globe.':s===17?' Tap a visible site to select it.':''):
        towPanel(s)?'Mayday. Flight paused. Review the call and choose an action.':
        flightDialog(s)?'Choose a destination. Cancel keeps the current course.':
        systemHelm()?'Drag the sky or stick to turn. Hold Roll, Thrust or Reverse.':
        piloting()?'Drag for lateral thrust. Hold Lift or Descend for vertical thrust.':driving()?'Drag to steer the rover. Hold Drive or Reverse with your other thumb.':
        mode==='passage'?'Sunwake Quest.':
        s===56?(dueling()?'Drag the sky or stick to steer. Hold the engine controls to change speed.':'Encounter result.'):
        s===63?'Orbital flight. Projected path and moving targets. Flight data and actions follow.':
        s===62?'Icefall gallery. Orange marks your position, white the exit and mint a store.':
        s===61?'Flare detector, local shielding and Rook orbital observations.':
        s===60?'Tap the cutaway or plan to select a cell. Choose a tool and check the ore cost before building.':
        s===58?'Drag to turn the registered ship. Switch records to compare.':
        s===22?'Installed fairing and hull. See the report for the service history.':
        s===55?'Drag to turn your design. Tap a part to cycle options.':
        s===54?'Drag horizontally to orbit the module. Pinch or drag vertically to zoom.':
        s===53?'Live model of completed buildings and stored ore.':
        s===52?'Tap the map to set a waypoint.':s===50?'Tap the terrain or plan to select a plot.':
        'Sunwake Quest. Drag the sky to steer in flight.');
      if(mode!=='passage')crossing.remove();
      if(mode==='contacts')buildContacts();
      else if(mode==='flight')buildFlight();
      else if(mode==='landing')buildLanding();
      else if(mode==='duel')buildDuel();
      else buildPanel(s);
      if(option && (s===4 || option>=1011 && option<=1015))
        controls.querySelector('button[data-action="'+option+'"]')?.focus();
      viewTools(s,prev!==String(s) || mode==='berth' || flightDialog(s));
      if(driving() || mode==='flight')compassCrop();
      if(prev!==String(s)||mode==='berth'||calendarReview(s))deck.scrollTop=0;
      last=key;
    }else if(shownSite!==game.site_epoch.value){
      // A refused purchase can reset the canvas cursor without changing
      // a single label. The same focused button still owns the selection.
      alignCursor();
    }
    if(landingTime){
      const title=actions.get(1180);
      landingTime.hidden=!title;
      if(title){
        const label=title.replace('TIME X','Time ×').replace(' T','');
        setText(landingTime,label);
        landingTime.disabled=!title.endsWith(' T');
        landingTime.classList.toggle('fast',!label.endsWith('1'));
      }
    }
    // A changed helm command must be relabelled in the same render that
    // publishes the revision to pointerdown. Never expose an old Brake
    // with the new Sample or Unload revision during telemetry throttling.
    // A wall or survey edge stops the rover without changing Brake.
    // Show the stopped speed with the first warning in that case too.
    const helmChanged=mode==='landing' &&
      (systemHelm() || rescueBar() || shownSite!==game.site_epoch.value || (driving() && feedbackChanged));
    shownSite=game.site_epoch.value;
    // Boarding can change the destination without changing action IDs.
    // Read the live WATT slot even when the deck was reused.
    if(s===58 && actions.has(1042)){
      const i=[...actions.keys()].indexOf(1042);
      controls.querySelector('[data-action="1042"]').classList.toggle('return-bridge',word(10000+i*20)===365);
    }
    if(s===50)controls.querySelector('[data-action="950"]')?.classList.toggle('primary',!!game.works_ready.value);
    if(s===60)controls.querySelector('[data-action="1068"]')?.classList.toggle('primary',!!game.deep_ready.value);
    if(s===62)controls.querySelector('[data-action="1092"]').classList.toggle('primary',!!game.ice_open.value);
    if(s===69)return;
    if(s===66)aidImage.putImageData(pixels,-350,-95,350,95,248,146);
    // The WATT site name changes when the pad finishes, without a new
    // action list. Read it even between slower telemetry refreshes.
    const worksLines=s===50?lines():null;
    if(worksLines)setText(worksTitle,worksLines.find(r=>r.x===16&&r.y===12)?.t||'');
    if(mode==='passage')passageStatus();
    const newAlarm=mode==='flight' && alarmChanged();
    const gap=mode==='landing' && s===49 && hasClearance();
    const gapChanged=mode==='landing' && gap!==(telemetry.childElementCount===6);
    if(!changed && !helmChanged && !newAlarm && !gapChanged && now<readAt)return;
    shownEpoch=game.berth_epoch.value;
    readAt=now+(s===63||flying()?32:80);
    if(s===62)iceMap.putImageData(pixels,-522,-44,522,44,108,108);
    if(mode==='home') setText(note,game.cacheReady.value?'Offline ready':'Online only');
    else if(mode==='flight')flightStatus(lines());
    else if(mode==='landing')landingStatus(lines(),gap);
    else if(mode==='duel')duelStatus(lines());
    else if(mode==='radio')radioReport(lines());
    else if(s===63)orbitStatus(lines());
    else if(s===58)registerReport(lines());
    else if(mode!=='pilots' && mode!=='passage')setText(note,briefing(s,worksLines||lines()));
    // Restore after WATT's report text is in the new deck. Restoring
    // before that would clamp the scroll position to its collapsed height.
    if(reading){
      const report=deck.querySelector('details.report');
      if(report){
        report.open=true;
        if(reading.focused)report.firstChild.focus({preventScroll:true});
        deck.scrollTop=reading.top;
      }
    }
    if(changed && s===54)fitLens(now);
  }
  // Throttle idle raster work independently of fixed-rate simulation and sound.
  function due(now) {
    if(!active)return true;
    const s=screen();
    game.tall_landing.value=Number(s===49 && shell.dataset.page==='49' &&
      shell.classList.contains('wide') && portrait.matches);
    const interval=globe(s)?32:s===63||s===62||flying()||s===5||s===11||s===27||s===47||s===56||surfaceHelm()?16:s===1||surfaceMap()?32:80;
    if(last && String(s)===shell.dataset.page && now-drawnAt<interval)return false;
    drawnAt=now;
    return true;
  }
  return {render,release,steer,due,decision,
    immersive(on){immersive=on;layout()},
    flightTools:()=>active && (mode==='flight' || mode==='landing')?tools:null,
    steeringHeld,
    paused:()=>!!panorama?.open,
    hidden:()=>active && ['home','pilots','dialog','radio','contacts'].includes(mode),
    berth:()=>active && screen()===1 && !flying(),
    axes(){const value=mask|pulse|lateral;pulse=0;return value}};
}

// Pointer capture and one-use publication receipts from the input authority
// experiment. Both native buttons and canvas use the same physical sequence.
// The keyboard already has a separate focus lifetime in command().
export function offerInput(game) {
  const pointers=new Map();
  const rows=new DataView(game.memory.buffer);
  let pending, lastRelease;
  const point=e=>({x:e.clientX,y:e.clientY,at:e.timeStamp});
  const near=(a,b)=>a && b.at>=a.at && b.at-a.at<350 && Math.hypot(b.x-a.x,b.y-a.y)<16;
  function reset(){
    pointers.clear();
    pending=lastRelease=undefined;
  }
  // A compatibility click can be delayed or omit the pointer ID. Bound
  // completed captures independently of the shorter replacement interval.
  function prune(at){
    for(const [id,p] of pointers)if(p.lift && at-p.lift.at>1000)pointers.delete(id);
  }
  function down(element,id,e){
    pointers.delete(e.pointerId);
    const key=game.offer_key(id);
    if(!key)return false;
    if(!e.isTrusted || e.button!==0 || !Number.isInteger(e.pointerId))return true;
    prune(e.timeStamp);
    const group=key>>>16;
    const blocked=lastRelease?.group===group && lastRelease.key!==key && near(lastRelease.lift,point(e));
    pointers.set(e.pointerId,{
      element,id,key,group,scene:game.scene.value,revision:game.site_epoch.value,
      down:e.timeStamp,prior:blocked ? lastRelease : null
    });
    if(blocked)e.preventDefault();
    return true;
  }
  function matches(p,element,id){
    return p.element===element && element.isConnected && !element.disabled &&
      p.scene===game.scene.value && p.revision===game.site_epoch.value &&
      p.id===id && p.key===game.offer_key(id);
  }
  function up(element,id,e){
    const p=pointers.get(e.pointerId);
    if(!p || !e.isTrusted || p.lift || e.timeStamp<p.down)return;
    const cancelled=e.type==='pointercancel';
    const lift=point(e);
    // A held repeat can outlive the interval. Its release may extend
    // only the original guard, never a newer accepted operation.
    if(p.prior && p.prior===lastRelease)lastRelease.lift=lift;
    if(cancelled || !matches(p,element,id) ||
       !element.contains(document.elementFromPoint(lift.x,lift.y))){
      pointers.delete(e.pointerId);
      return;
    }
    p.lift=lift;
  }
  function click(element,id,e){
    if(!e.isTrusted || !(e.detail>0))return false;
    prune(e.timeStamp);
    let pointer=e.pointerId;
    if(!Number.isInteger(pointer)){
      const completed=[...pointers].filter(([,p])=>p.lift && (p.prior || p.element===element));
      if(completed.length!==1){
        for(const [key] of completed)pointers.delete(key);
        return false;
      }
      pointer=completed[0][0];
    }
    const p=pointers.get(pointer);
    pointers.delete(pointer);
    if(!p?.lift || p.prior || e.timeStamp<p.lift.at || !matches(p,element,id))return false;
    game.site_touch(p.scene,id,p.revision);
    // A stale or refused command must never arm a guard. A revision
    // change alone is insufficient. Only the accepting WATT branch sets it.
    const revision=game.site_epoch.value;
    pending=revision!==p.revision && game.acceptedChoice.value===id ? {...p,revision} : undefined;
    return true;
  }
  function publish(){
    const p=pending;
    if(!p)return;
    pending=undefined;
    if(p.revision!==game.site_epoch.value || p.scene!==game.scene.value || game.acceptedChoice.value!==p.id)return;
    // A committed action might leave no successor, for example when
    // funds are exhausted. Require a different, newly drawn meaning.
    for(let i=0;i<game.actionCount.value;i++){
      const key=game.offer_key(rows.getUint32(10016+20*i,true));
      if(key && (key>>>16)===p.group && key!==p.key){
        lastRelease={group:p.group,key:p.key,lift:p.lift};
        return;
      }
    }
  }
  return {down,up,click,publish,reset};
}

// Seated WebXR. The display is fixed to the initial viewer's reference
// frame until the pilot explicitly recentres. Both the cursor and shader
// intersect the same 640 × 440 panel, 250 logical pixels per metre.
const xrDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const xrCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function xrMatrix(m) {
  if(m?.length!==16 || !Array.from(m).every(Number.isFinite))throw Error('Missing tracked pose');
  const axes=[0,4,8].map(i=>m.slice(i,i+3));
  if(!axes.every(a=>Math.abs(xrDot(a,a)-1)<1e-4) ||
     axes.some((a,i)=>Math.abs(xrDot(a,axes[(i+1)%3]))>=1e-4) ||
     xrDot(xrCross(axes[0],axes[1]),axes[2])<.9998 ||
     m[3] || m[7] || m[11] || m[15]!==1)throw Error('Invalid tracking transform');
  return axes;
}

// Invert the rigid recenter transform, including the initial orientation.
// Matrices are column-major. Local +X is right, +Y up, −Z forward.
export function xrRelative(origin,matrix) {
  const basis=xrMatrix(origin), axes=xrMatrix(matrix);
  const local=v=>basis.map(a=>xrDot(a,v));
  const eye=local([0,1,2].map(i=>matrix[12+i]-origin[12+i]));
  if(Math.hypot(...eye)>2)throw Error('Tracking outside the seated area');
  return {eye,axes:axes.map(local)};
}
export function xrEye(pilot,{eye,axes}) {
  const world=([x,y,z])=>[0,1,2].map(i=>pilot[3+i]*x-pilot[6+i]*y-pilot[i]*z);
  const opposite=v=>world(v).map(n=>-n);
  return [...opposite(axes[2]),...world(axes[0]),...opposite(axes[1]),
    ...world(eye).map((v,i)=>pilot[i+9]+v)];
}
function xrRay({eye,axes}) {
  const [x,y,z]=axes[2];
  const d=(1.6+eye[2])/z;
  if(!(z>0 && d>0))return;
  const u=320+250*(eye[0]-x*d),v=220-250*(eye[1]-y*d);
  if(u>=0 && u<640 && v>=0 && v<440)return [u,v];
}
const xrController=s=>s.targetRayMode==='tracked-pointer' && !s.hand &&
  !s.profiles?.some(p=>p.includes('hand')) && !!s.targetRaySpace;
// The virtual screen shares the ordinary WATT masks. Negative targets
// belong only to the extra row below the desktop panel.
const xrAxes={
  1:{labels:['Pitch up','Pitch down','Roll left','Roll right'],bits:[16,32,64,128]},
  49:{labels:['','','Descend','Lift'],bits:helmBits[49]},
  system:{labels:['Roll left','Roll right','Reverse','Thrust'],bits:helmBits.system},
  dry:{labels:['Roll left','Roll right','',''],bits:helmBits.dry},
  51:{labels:['Left','Right','Reverse','Drive'],bits:[1,2,8,4]},
  56:{labels:['','','Brake','Thrust'],bits:helmBits[56]}
};
// Select events carry their own poses. An XR press belongs to its source,
// drawn command, radio address, menu revision and offer. A lost source,
// cancelled press or later frame cannot manufacture a new activation.
export function xrControls(game,outputs) {
  const ready=new Set(),pressed=new Map();
  let tracked=[],origin,space,selection,last,stereo=false,stick,pulse=0;
  const stamp=()=>[game.scene.value,game.site_epoch.value,game.berth_epoch.value,stereo].join('/');
  const helm=()=>stereo?0:controllerHelm(game);
  function reset(){
    ready.clear();
    pressed.clear();
    selection=stick=undefined;
    pulse=0;
    game.touch_stick(0,0);
  }
  function target(point){
    if(!point)return;
    const [x,y]=point,column=Math.floor(x/160);
    if(y>=400)return ['centre',stereo||game.xr_pilot()?'seat':null,game.scene.value===1?'pause':null,'exit'][column];
    if(y>=360)return xrAxes[helm()]?.bits[column]?-1-column:null;
    return stereo?null:game.action_at(x,y);
  }
  function ray(frame,source){
    const pose=frame.getPose(source.targetRaySpace,space);
    if(!pose)throw Error('Controller tracking lost');
    return xrRay(xrRelative(origin,pose.transform.matrix));
  }
  function trigger(event){
    const source=event.inputSource;
    if(!ready.has(source) || !tracked.includes(source))return;
    const press=pressed.get(source);
    if(event.type==='selectend'){
      if(press)press.ended=event.timeStamp;
      return;
    }
    const point=ray(event.frame,source),id=target(point);
    const key=Number.isInteger(id) && id>0?game.offer_key(id):0;
    if(event.type==='selectstart'){
      pressed.delete(source);
      if(!id)return;
      const domain=helm();
      const hold=id<0?xrAxes[domain].bits[-1-id]:domain===1 && id>=30 && id<=37?1<<(id-30):0;
      // Exit borders Pause. Keep it eligible for priority on release,
      // subject to the same neutral, pose and command checks as other picks.
      // TODO(H05): Verify rearm, exit and ordinary recovery on Quest 3 before enabling hand gestures.
      const repeat=id!=='exit' && last && event.timeStamp-last.at<350 &&
        Math.hypot(last.x-point[0],last.y-point[1])<16 &&
        (last.id!==id || last.key!==key || last.scene!==game.scene.value);
      pressed.set(source,{id,key,hold,domain,blocked:repeat,stamp:stamp(),scene:game.scene.value,
        revision:game.site_epoch.value});
      return;
    }
    // WebXR dispatches select either side of selectend. Only the complete
    // event can activate a menu choice. selectend alone only releases axes.
    pressed.delete(source);
    if(!press || !id || press.id!==id || press.key!==key ||
       press.stamp!==stamp() || (press.ended!=null && event.timeStamp-press.ended>100))return;
    if(press.blocked){if(last)last.at=event.timeStamp;return}
    if(press.hold){
      if(!press.consumed)pulse|=press.hold;
      return;
    }
    // A simultaneous exit from the other controller cancels any queued
    // action, including Undock. Never execute both on a single frame.
    if(!selection || id==='exit')
      selection={...press,source,x:point[0],y:point[1],at:event.timeStamp};
  }
  function sample(frame,reference,viewer){
    space=reference;
    origin??=viewer.slice();
    xrRelative(origin,viewer);
    const sources=Array.from(frame.session.inputSources).filter(xrController);
    if(tracked.some(s=>!sources.includes(s)))throw Error('Controller disconnected');
    tracked=sources;
    const dots=[];
    let next;
    for(const source of tracked){
      const point=ray(frame,source);
      if(point)dots.push({point,left:source.handedness==='left'});
      const pad=source.gamepad;
      if(pad?.connected===false)throw Error('Controller disconnected');
      const [x,y]=pad?.mapping==='xr-standard' && pad.axes.length>=4 ? pad.axes.slice(2,4):[0,0];
      if(![x,y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1))throw Error('Invalid thumbstick');
      const neutral=Math.hypot(x,y)<.12;
      if(neutral && !pad?.buttons.some(b=>b.pressed))ready.add(source);
      if(ready.has(source) && !neutral && (!next || stick?.source===source))
        next={source,x:Math.round(60*x),y:Math.round(60*y)};
    }
    stick=next;
    for(const [source,p] of pressed)if(p.ended!=null)pressed.delete(source);
    const pick=selection;
    selection=undefined;
    if(pick && ready.has(pick.source) && pick.stamp===stamp()){
      last=pick;
      reset();
      // File pickers need the ordinary page. Return without consuming
      // the browser action or opening an inaccessible native dialog.
      if(pick.id==='exit' || [8,9,1239].includes(pick.id))return;
      if(pick.id==='centre')origin=viewer.slice();
      else if(pick.id==='seat')stereo=!stereo && !!game.xr_pilot();
      else {
        stereo=false;
        if(pick.id==='pause')game.suspend();
        else {
          game.site_touch(pick.scene,pick.id,pick.revision);
          if(pick.key && game.acceptedChoice.value!==pick.id)last=undefined;
        }
        outputs();
      }
    }
    return {origin,stereo,dots,armed:ready.size>0};
  }
  function mask(){
    const domain=helm();
    if(!domain){
      pulse=0;
      game.touch_stick(0,0);
      return 0;
    }
    let bits=pulse;
    if(domain===51 && stick)bits|=roverStick(stick);
    else game.touch_stick(stick?.x??0,stick?.y??0);
    pulse=0;
    for(const p of pressed.values()){
      // A manual takeover can update the menu while the same held axis
      // remains valid. The host disarms on a physical frame or picker change.
      if(p.blocked || p.ended!=null || p.domain!==domain)continue;
      p.consumed=true;
      bits|=p.hold;
    }
    return bits;
  }
  return {trigger,sample,mask,reset};
}

// Validate the whole view pair before consuming the input edge or clock.
// A compositor can give each eye a different principal point and viewport.
export function xrViews(pose,layer,origin) {
  const viewer=pose.transform.matrix;
  const views=Array.from(pose.views,v=>{
    const transform=v.transform.matrix,p=v.projectionMatrix,r=layer.getViewport(v);
    if(p?.length!==16 || !Array.from(p).every(Number.isFinite) || p[0]<=0 || p[5]<=0 ||
        p[1] || p[3] || p[4] || p[7] || p[11]!==-1 || p[12] || p[13] || p[15])
      throw Error('Unsupported eye projection');
    if(!r || ![r.x,r.y,r.width,r.height].every(Number.isSafeInteger) ||
        r.x<0 || r.y<0 || r.width<=0 || r.height<=0)throw Error('Missing eye viewport');
    return {eye:v.eye,pose:xrRelative(origin,transform),transform,rect:r,projection:[p[0],p[5],p[8],p[9]]};
  });
  const left=views.find(v=>v.eye==='left'),right=views.find(v=>v.eye==='right');
  if(views.length!==2 || !left || !right)throw Error('Missing stereo pair');
  const span=xrDot([0,1,2].map(i=>right.transform[12+i]-left.transform[12+i]),viewer);
  if(!(span>0 && span<.25))throw Error('Invalid eye separation');
  return views;
}

// One ordinary desktop frame supplies both screens and the instrument
// strips in the stationary view. Only the stereoscopic viewport borrows
// the WATT framebuffer again, once for each tracked eye.
function xrSurface(gl,game,canvas) {
  const board=document.createElement('canvas');
  board.width=1280;
  board.height=880;
  const pen=board.getContext('2d',{alpha:false});
  pen.scale(2,2);
  pen.textAlign='center';
  pen.textBaseline='middle';
  pen.font='600 13px system-ui,sans-serif';
  const program=gl.createProgram();
  function shader(kind,code){
    const s=gl.createShader(kind);
    gl.shaderSource(s,code);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
    gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec2 position;
    varying vec2 ndc;
    void main(){ndc=position;gl_Position=vec4(position,0.,1.);}`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec2 ndc;
    uniform vec4 projection;
    uniform mat3 axes;
    uniform vec3 eye;
    uniform bool seated;
    uniform sampler2D screen,port;
    void main(){
      vec2 tangent=(ndc+projection.zw)/projection.xy;
      vec3 ray=axes*vec3(tangent,-1.);
      float d=(-1.6-eye.z)/ray.z;
      vec2 pixel=vec2(320.,220.)+(eye.xy+ray.xy*d)*vec2(250.,-250.);
      bool panel=ray.z<0. && d>0. && pixel.x>=0. && pixel.x<640. && pixel.y>=0. && pixel.y<440.;
      vec2 view=vec2(320.,118.)+tangent*vec2(320.,-320.);
      if(panel && (!seated || pixel.y<40. || pixel.y>=276.))
        gl_FragColor=texture2D(screen,pixel/vec2(640.,440.));
      else if(seated && view.x>=0. && view.x<640. && view.y>=0. && view.y<236.)
        gl_FragColor=texture2D(port,view/vec2(640.,236.));
      else gl_FragColor=vec4(.008,.015,.04,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const location=name=>gl.getUniformLocation(program,name);
  const proj=location('projection'),axes=location('axes'),eye=location('eye'),seat=location('seated');
  const textures=['screen','port'].map((name,i)=>{
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,i?640:1280,i?236:880,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.uniform1i(location(name),i);
    return texture;
  });
  function row(y,labels) {
    labels.forEach((text,i)=>{
      pen.fillStyle=text?'#14364a':'#081628';
      pen.fillRect(160*i+2,y+2,156,36);
      pen.fillStyle='#ddf9ff';
      pen.fillText(text,160*i+80,y+20);
    });
  }
  function draw(layer,views,{stereo,armed,dots}){
    const pointer=game.xr_pilot();
    if(stereo && !pointer)throw Error('Stationary view no longer available');
    const pilot=stereo && new Float64Array(game.memory.buffer,pointer,12).slice();
    pen.drawImage(canvas,0,0,640,360);
    pen.fillStyle='#040d1b';
    pen.fillRect(0,360,640,80);
    // The centre of a stereo panel is covered by the eye render. Repeat
    // WATT's warning in the visible strip below the instruments.
    const notice=game.save_notice(game.storageError.value,game.scene.value);
    const mem=notice && new Uint8Array(game.memory.buffer);
    const warning=notice && decode.decode(mem.subarray(notice,mem.indexOf(0,notice)));
    const controls=armed && !stereo && xrAxes[controllerHelm(game)];
    if(controls)row(360,controls.labels);
    else {
      pen.fillStyle='#ffc882';
      pen.fillText(warning || (!armed?'Release controls or connect a tracked controller':
        stereo?'Seated view   ·   Select Screen for flight controls':
        'Aim with either controller   ·   Trigger to select   ·   Use the screen for files'),320,380,624);
    }
    row(400,['Recenter',stereo?'Screen':pointer?'Seated view':'',game.scene.value===1?'Pause':'','Exit VR']);
    if(controls && warning && game.scene.value!==1){
      pen.fillStyle='#ffc882';
      pen.fillText(warning,320,420,310);
    }
    for(const {point:[x,y],left} of dots){
      pen.beginPath();
      pen.arc(x,y,5,0,2*Math.PI);
      pen.lineWidth=3;
      pen.strokeStyle='#030619';
      pen.stroke();
      pen.lineWidth=1.5;
      pen.strokeStyle=left?'#64fffc':'#ffb55d';
      pen.stroke();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,board);
    gl.uniform1i(seat,stereo?1:0);
    for(const view of views){
      const {x,y,width,height}=view.rect;
      gl.viewport(x,y,width,height);
      gl.uniform4fv(proj,view.projection);
      gl.uniformMatrix3fv(axes,false,view.pose.axes.flat());
      gl.uniform3fv(eye,view.pose.eye);
      if(stereo){
        const address=game.xr_eye(...xrEye(pilot,view.pose));
        if(!address)throw Error('Invalid seated view');
        gl.activeTexture(gl.TEXTURE1);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,640,236,gl.RGBA,gl.UNSIGNED_BYTE,
          new Uint8Array(game.memory.buffer,address,640*236*4));
      }
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
  }
  return {draw,dispose(){
    for(const t of textures)gl.deleteTexture(t);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  }};
}

// One callback ticket owns the application's 60 Hz accumulator. Retiring a
// ticket also protects against a cancelled callback already in dispatch.
// The injectable room boundary exercises the same lifecycle without a device.
export function headsetClock({xr,game,canvas,outputs,ordinary,advance,paint,change,reset,suspend,
  visible=()=>!document.hidden,request=cb=>requestAnimationFrame(cb),cancel=id=>cancelAnimationFrame(id),
  clock=()=>performance.now(),room}) {
  let owner,ticket,gl;
  function queue(){
    if(owner || ticket)return;
    const token=ticket={};
    token.id=request(function draw(now){
      if(ticket!==token || owner)return;
      ticket=undefined;
      ordinary(now);
      queue();
    });
  }
  function finish(s,reason,ended=false){
    if(owner!==s)return;
    owner=undefined;
    clearTimeout(s.timer);
    s.listeners.abort();
    try {s.surface?.dispose()}catch { /* The graphics context may already be gone. */ }
    if(s.session && !ended){
      try {s.session.end().catch(()=>{})}catch { /* The device can end first. */ }
    }
    reset();
    try {
      if(s.active)suspend();
    } finally {
      queue();
      change('ordinary',reason);
    }
  }
  function leave(reason='Exit VR'){
    if(!owner)return false;
    finish(owner,reason);
    return true;
  }
  function watch(s){
    clearTimeout(s.timer);
    s.timer=setTimeout(()=>finish(s,'No tracked frame'),3000);
  }
  function frame(s,now,f){
    if(s!==owner)return;
    try {
      if(!visible() || s.session.visibilityState!=='visible' || f.session!==s.session)
        throw Error('Headset hidden');
      const start=clock(),gap=now-(s.last??now);
      if(!Number.isFinite(now) || gap<0 || gap>100)throw Error('Stale headset frame');
      const pose=f.getViewerPose(s.space);
      if(!pose)throw Error('Head tracking lost');
      const viewer=pose.transform.matrix,origin=s.origin??viewer;
      const views=xrViews(pose,s.layer,origin);
      const input=s.controls.sample(f,s.space,viewer);
      if(!input)return finish(s,'Exit VR');
      // Recenter moves both the panel and stereo origin in this very frame.
      if(input.origin!==s.origin){
        s.origin=input.origin;
        for(const view of views)view.pose=xrRelative(s.origin,view.transform);
      }
      s.last=now;
      watch(s);
      advance(now,s.controls.mask);
      paint(now,true);
      s.surface.draw(s.layer,views,input);
      // A seated frame over budget for three consecutive callbacks exits.
      // CPU time and spacing cannot certify device compositor performance.
      const cost=clock()-start;
      s.misses=input.stereo && (cost>s.budget || gap>s.budget*1.35)?s.misses+1:0;
      if(cost>100 || s.misses>=3)throw Error('Headset frame too slow');
      if(owner===s)s.session.requestAnimationFrame((t,next)=>frame(s,t,next));
    } catch(error){finish(s,error.message)}
  }
  async function enter(){
    if(owner || !visible())return false;
    const s=owner={listeners:new AbortController(),misses:0};
    const listen=(target,name,fn)=>target.addEventListener(name,fn,{signal:s.listeners.signal});
    if(ticket)cancel(ticket.id);
    ticket=undefined;
    reset();
    change('pending','Waiting for headset');
    try {
      // Preserve user activation. Never open a second game, prompt for
      // hand data or infer movement from a head / controller pose.
      const session=await xr.requestSession('immersive-vr');
      if(owner!==s){await session.end();return false}
      s.session=session;
      s.controls=xrControls(game,outputs);
      s.budget=1000/(session.frameRate>=60?session.frameRate:72);
      watch(s);
      listen(session,'end',()=>finish(s,'Headset session ended',true));
      listen(session,'visibilitychange',()=>{
        if(session.visibilityState!=='visible')finish(s,'Headset hidden');
      });
      listen(session,'inputsourceschange',e=>{
        if(Array.from(e.removed).some(xrController))finish(s,'Controller disconnected');
      });
      if(room){
        Object.assign(s,room(session));
      }else {
        if(!gl || gl.isContextLost())
          gl=document.createElement('canvas').getContext('webgl',{alpha:false,xrCompatible:true});
        if(!gl)throw Error('WebGL unavailable');
        listen(gl.canvas,'webglcontextlost',()=>finish(s,'Headset graphics lost'));
        await gl.makeXRCompatible();
        if(owner!==s)return false;
        s.layer=new XRWebGLLayer(session,gl,{alpha:false,antialias:false});
        session.updateRenderState({baseLayer:s.layer});
        s.surface=xrSurface(gl,game,canvas);
      }
      s.space=await session.requestReferenceSpace('local');
      if(owner!==s)return false;
      listen(s.space,'reset',()=>finish(s,'Tracking origin changed'));
      for(const name of ['selectstart','select','selectend'])listen(session,name,event=>{
        if(s!==owner || !visible() || session.visibilityState!=='visible')return;
        try {s.controls.trigger(event)}catch(error){finish(s,error.message)}
      });
      if(!visible())throw Error('Document hidden');
      s.active=true;
      change('active','Seated virtual screen');
      session.requestAnimationFrame((t,f)=>frame(s,t,f));
      return true;
    } catch(error){finish(s,error.message);return false}
  }
  return {queue,enter,leave,disarm:()=>owner?.controls?.reset(),get busy(){return !!owner}};
}
