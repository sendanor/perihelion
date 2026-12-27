// Injected standard samples exercise the exact shipped Wasm.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {standardPadInput,standardPadCommand,validStick,controllerHelm} from '../web/touch.js'
import {snapshot,continueSave,actionIds} from './game-io.mjs'
const module=new WebAssembly.Module(readFileSync('build/game.wasm'))
const pad=()=>({index:1,id:'Synthetic Standard',connected:true,mapping:'standard',axes:[0,0,0,0],
  buttons:Array.from({length:17},()=>({pressed:false,value:0}))})
const set=(p,i,on=true,value=Number(on))=>p.buttons[i]={pressed:on,value}
const neutral=p=>{p.axes.fill(0);for(let i=0;i<p.buttons.length;i++)set(p,i,false)}
function setup(profile){
  const g=new WebAssembly.Instance(module).exports
  const v=new DataView(g.memory.buffer),word=p=>v.getUint32(p,true),signed=p=>v.getInt32(p,true)
  const flying=()=>g.scene.value===1 && !!(word(44)&1)
  let samples=[],lost=0,strokes=0,edges=[]
  g.boot(0);g.frame(100)
  const adapter=standardPadInput({read:()=>samples,profile:()=>profile,steer:(x,y)=>{strokes++;g.touch_stick(x,y)},
    edge:button=>{
      const id=standardPadCommand(button,g.scene.value,flying())
      edges.push([g.scene.value,button,id])
      if(id){g.frame(100);g.key(id)}
      return flying()
    },lost:()=>{lost++;g.suspend()}})
  const poll=(n=1,keys=0)=>{while(n-->0){adapter.poll(flying());g.update(keys|adapter.axes())}}
  const press=(p,i,n=4)=>{set(p,i);poll(n);set(p,i,false);poll()}
  const ledger=()=>[52,56,60].map(word)
  return {g,v,word,signed,flying,adapter,poll,press,ledger,
    samples:value=>{samples=value},lost:()=>lost,strokes:()=>strokes,edges}
}
{
  const denied=standardPadInput({read(){throw Error('blocked API')},steer(){assert.fail('blocked pad wrote a stick')},
    edge(){assert.fail('blocked pad activated')},lost(){assert.fail('unseen pad lost')}})
  denied.poll(true);assert.equal(denied.axes(),0);assert.equal(denied.status(),'No controller')
}
{
  const h=setup(),p=pad();h.samples([null,{...p,mapping:''}]);set(p,0);h.poll(5)
  assert.equal(h.g.scene.value,0,'unmapped device guessed a button')
  h.samples([p]);h.poll(5);assert.equal(h.g.scene.value,0,'held connect armed')
  neutral(p);h.poll();assert.equal(h.adapter.status(),'Ready')
  assert.equal(h.strokes(),0,'idle pad wrote a stick')
  // Simultaneous confirm and back is not a two-command transaction.
  set(p,0);set(p,1);h.poll(6);assert.equal(h.g.scene.value,0);neutral(p);h.poll()
  h.press(p,13);h.press(p,0,15);assert.equal(h.g.scene.value,3,'title Guide')
  h.press(p,1);assert.equal(h.g.scene.value,0,'guide Back')
  h.press(p,0,15);assert.equal(h.g.scene.value,9,'one held start, one pilot menu')
  h.press(p,13);h.press(p,0,15);assert.equal(h.g.scene.value,1)
  assert.deepEqual(h.ledger(),[0,0,0]);assert.equal(h.word(40),0)
  h.press(p,2);assert.equal(h.g.scene.value,3,'left face opens berth guide')
  h.press(p,1);assert.equal(h.g.scene.value,1)
  h.press(p,0,15);assert.equal(h.word(40),1);assert.deepEqual(h.ledger(),[5,0,0])
  set(p,7,true,.9);h.press(p,0,12);assert.equal(h.word(44),1);assert.equal(h.word(40),2)
  h.poll(30);assert.equal(h.g.speed(),0,'held trigger launched a burn')
  neutral(p);h.poll();p.axes[1]=-.7;h.poll(20)
  assert.ok(h.signed(164)<0,'isolated negative standard axis did not pitch up')
  neutral(p);h.poll();const before=h.strokes();h.poll(12,4)
  assert.ok(h.g.speed()>0,'idle pad cleared keyboard thrust');assert.equal(h.strokes(),before)
  // The idle pad must not reset a real external touch stick. Then a
  // deliberate pad displacement takes over without a new runtime.
  h.adapter.relinquish();h.g.touch_stick(55,-30);h.poll(18)
  assert.ok(h.word(96)>0 && h.signed(164)<0,'idle pad cleared external stick')
  const v=h.g.speed();p.axes[0]=-.7;p.axes[1]=.5;set(p,7,true,.8);set(p,5);h.poll(30)
  assert.ok(h.g.speed()>v && h.word(168)>0,'combined stick, trigger, roll')
  // Transfer ownership only on actual movement, not an idle signature.
  h.adapter.relinquish();h.g.touch_stick(55,0);const strokes=h.strokes();h.poll(5)
  assert.equal(h.strokes(),strokes,'stationary displaced pad stole touch back')
  p.axes[0]=-.4;h.poll(5);assert.ok(h.strokes()>strokes,'new deliberate pad movement did not take ownership')
  const pauseSpeed=h.g.speed();h.samples([]);h.poll(10)
  assert.equal(h.lost(),1);assert.equal(h.g.scene.value,2);assert.equal(h.g.speed(),pauseSpeed)
  assert.equal(h.adapter.axes(),0,'disconnect leaked held input')
  // Reconnect held confirm/thrust and verify no automatic Resume.
  h.samples([p]);set(p,0);h.poll(15);assert.equal(h.g.scene.value,2)
  neutral(p);h.poll(5);assert.equal(h.g.scene.value,2)
  h.press(p,0,12);assert.equal(h.g.scene.value,1);assert.equal(h.g.speed(),pauseSpeed)
  // Native blur callback calls interrupt, which clears pad only once and
  // delegates safe pause to the same host contract used for disconnect.
  set(p,7,true,.8);h.poll(12);assert.ok(h.adapter.interrupt());assert.equal(h.g.scene.value,2)
  assert.equal(h.lost(),2);h.poll(10);assert.equal(h.g.scene.value,2)
  neutral(p);h.poll();h.press(p,0);assert.equal(h.g.scene.value,1)
  // An idle unused pad removed while another input owns the ship does not
  // pause or clear it. A malformed/API-blocked sample remains inert.
  h.adapter.relinquish();h.g.touch_stick(50,0);const count=h.strokes();h.samples([]);h.poll(5)
  assert.equal(h.lost(),2);assert.equal(h.g.scene.value,1);assert.equal(h.strokes(),count)
  h.samples([{...p,axes:[NaN,0]}]);h.poll(5);assert.equal(h.strokes(),count)
  // An explicit disconnect event also retires the device if getGamepads
  // has not yet removed its stale sample. Unrelated events never pause.
  h.samples([p]);neutral(p);h.poll(2);set(p,7,true,.8);h.poll(5)
  h.adapter.disconnected({...p,index:2});assert.equal(h.g.scene.value,1)
  h.adapter.disconnected(p);assert.equal(h.g.scene.value,2);assert.equal(h.lost(),3)
  h.poll(5);assert.equal(h.g.scene.value,2)
  neutral(p);h.poll();h.press(p,0);assert.equal(h.g.scene.value,1)
  console.log('PASS standard pad neutral, one-edge menu, flight ownership, keyboard/touch, held-trigger guard, disconnect and explicit resume')
}
{
  const h=setup(),p=pad();h.samples([p]);h.poll()
  for(let i=0;i<4;i++)h.press(p,0,10)
  assert.equal(h.word(44),1);assert.deepEqual(h.ledger(),[5,0,0])
  h.press(p,3);assert.equal(h.word(48),2,'top face Autopilot')
  for(let i=0;i<7500 && h.word(116)===0 && h.word(44)!==2;i++)h.poll()
  assert.equal(h.word(116),1,"must reach optional pulse")
  {
    h.press(p,2,12);assert.equal(h.g.scene.value,7,'left face signal')
    // Scan once, then require a fresh confirm to keep the result private.
    h.g.frame(100);const options=actionIds(h.g);assert.ok(options.includes(22))
    const choice=options.indexOf(22),current=h.g.actionFocus.value
    for(let i=0;i<(choice-current+options.length)%options.length;i++)h.press(p,13)
    h.press(p,0,12);assert.equal(h.g.scene.value,7);assert.equal(h.word(116),3)
    h.g.frame(100);assert.ok(actionIds(h.g).includes(1))
    h.press(p,0,12);assert.equal(h.g.scene.value,1);assert.equal(h.word(116),3)
  }
  if(h.word(44)!==2 && h.word(48)!==2)h.press(p,3)
  for(let i=0;i<7500 && h.word(44)!==2;i++)h.poll()
  assert.equal(h.word(44),2,'actual dock');assert.equal(h.word(40),2)
  h.press(p,0,25);assert.equal(h.word(40),3);assert.deepEqual(h.ledger(),[0,5,0])
  h.poll(240);assert.equal(h.word(40),4);assert.deepEqual(h.ledger(),[0,0,5])
  // Save and cold Continue preserve the one cargo delivery.
  h.press(p,9);assert.equal(h.g.scene.value,2)
  const saved=snapshot(h.g),copy=new WebAssembly.Instance(module).exports
  continueSave(copy,saved);assert.equal(copy.scene.value,1)
  assert.deepEqual(snapshot(copy),saved)
  assert.deepEqual(h.ledger(),[0,0,5]);console.log('PASS genuine standard-pad first delivery, optional signal, transfer once and exact cold save')
}
{
  const p=pad(),h=setup()
  h.samples([p]);h.poll()
  for(let n=0;n<4;n++)h.press(p,0)
  assert.equal(h.flying(),true)
  const malformed=[Infinity,-Infinity,NaN,null,undefined,'0',2,-2,1+Number.EPSILON,-1-Number.EPSILON]
  for(const invalid of malformed){
    neutral(p);h.poll();set(p,7);h.poll(2)
    const speed=h.g.speed()
    p.axes[0]=invalid
    h.poll()
    assert.equal(h.g.scene.value,2,'losing a valid axis during a burn must suspend')
    assert.equal(h.g.speed(),speed)
    assert.equal(h.adapter.axes(),0)
    neutral(p);h.poll();h.press(p,0)
    assert.equal(h.g.scene.value,1)
  }
  set(p,7);h.adapter.poll(true);neutral(p);h.adapter.poll(true)
  assert.equal(h.adapter.axes(),4,'short pulse survives a frame between ticks')
  assert.equal(h.adapter.axes(),0,'no duplicate pulse')
  set(p,7);h.poll(3)
  const speed=h.g.speed()
  h.samples([{...p,id:'replacement'}]);h.poll(4)
  assert.equal(h.g.scene.value,2)
  assert.equal(h.g.speed(),speed)
  assert.equal(h.lost(),malformed.length+1)
  let denied=false,loss=0
  const access=standardPadInput({read(){
    if(denied)throw Error('policy changed')
    return [p]
  },steer(){},edge(){},lost(){loss++}})
  neutral(p);access.poll(true);set(p,7);access.poll(true);denied=true;access.poll(true)
  assert.equal(loss,1)
  assert.equal(access.axes(),0)
  access.poll(true);assert.equal(loss,1)
  console.log('PASS malformed axes, single-tick pulses, device replacement and loss of access during thrust')
}
{
  // Exercise an unmapped stick with asymmetric limits, non-zero resting
  // centre and inverted pitch. Controls 0,1 and 2 are physical buttons.
  const p={...pad(),mapping:'',id:'Stick'}
  const buttons=Array(16).fill(-1)
  buttons[0]=2;buttons[7]=0;buttons[5]=1;buttons[3]=3
  const profile={device:JSON.stringify(['Stick','',4,17]),
    yaw:{index:3,min:-.8,mid:.1,max:.7},pitch:{index:1,min:-.7,mid:-.1,max:.8},
    zone:15,invert:true,buttons}
  assert.equal(validStick(p,profile),true)
  for(const broken of [{device:''},{invert:1},{yaw:profile.pitch},{buttons:[0,1]},
      {buttons:Array(16).fill(1)},{zone:4},{zone:51},{yaw:{...profile.yaw,max:.1}},
      {pitch:{...profile.pitch,index:4}},{pitch:{...profile.pitch,min:NaN}}]){
    assert.equal(validStick(p,{...profile,...broken}),false)
  }
  const h=setup(JSON.parse(JSON.stringify(profile)))
  function centre(){neutral(p);p.axes[1]=-.1;p.axes[3]=.1}
  centre();h.samples([p]);h.poll()
  for(let i=0;i<4;i++)h.press(p,2,6)
  assert.equal(h.flying(),true)
  h.press(p,3);assert.equal(h.word(48),2)
  p.axes=[1,-.18,-1,.18];h.poll(14)
  assert.equal(h.word(48),2,'drift or unmapped throttle cancelled guidance')
  assert.equal(h.strokes(),0)
  const direct=new WebAssembly.Instance(module).exports
  continueSave(direct,snapshot(h.g))
  const prior=h.g.speed()
  p.axes[1]=-.7;p.axes[3]=.7;set(p,0);set(p,1)
  for(let n=0;n<26;n++){
    direct.touch_stick(60,60)
    direct.update(4|128)
    h.poll()
  }
  assert.deepEqual(snapshot(h.g),snapshot(direct),'mapped replay diverged from explicit WATT input')
  assert.ok(h.word(96)>0 && h.word(168)>0 && h.g.speed()>prior)
  assert.equal(h.word(48),0)
  h.samples([]);h.poll();assert.equal(h.g.scene.value,2)
  set(p,2);h.samples([p]);h.poll(8);assert.equal(h.g.scene.value,2)
  centre();h.poll();assert.equal(h.g.scene.value,2)
  h.press(p,2);assert.equal(h.g.scene.value,1)
  // Valid raw travel outside the calibrated range saturates. A sample
  // outside the physical interval interrupts thrust before calibration.
  for(const direction of [-1,1]){
    centre();h.poll()
    p.axes[3]=direction;set(p,0);h.poll(2)
    assert.equal(h.g.scene.value,1)
    const speed=h.g.speed()
    p.axes[3]=direction*(1+Number.EPSILON);h.poll()
    assert.equal(h.g.scene.value,2)
    assert.equal(h.g.speed(),speed)
    assert.equal(h.adapter.axes(),0)
    centre();h.poll();h.press(p,2)
    assert.equal(h.g.scene.value,1)
  }
  console.log('PASS custom stick mapping, centre and limits, inverted pitch, drift, byte-exact WATT replay and unplug')
}

// Compare both device layouts with the real WATT commands, including the
// same scene number on each side of the paused destination picker.
{
  function restore(b){
    const g=new WebAssembly.Instance(module).exports
    continueSave(g,b);g.frame(0)
    return g
  }
  const transfer=readFileSync('tests/fixtures/return-max.sav')
  const lift=restore(readFileSync('tests/fixtures/timeline-contact.sav'))
  lift.touch_action(49,936)
  for(let n=0;n<60;n++)lift.update(0)
  const dry=restore(transfer)
  for(let n=0;n<1600;n++)dry.update(128)
  const states=[[transfer,'system',[4,8,64,128]],[snapshot(dry),'dry',[4,8,0,0]],
    [snapshot(lift),49,[0,0,64,128]]]
  for(const custom of [false,true]){
    const p=pad()
    if(custom)p.mapping=''
    const profile={device:JSON.stringify([p.id,'',4,17]),zone:15,invert:false,
      yaw:{index:0,min:-1,mid:0,max:1},pitch:{index:1,min:-1,mid:0,max:1},
      buttons:Array.from({length:16},(_,i)=>15-i)}
    for(const [seed,expected,masks] of states)for(const [i,mask] of masks.entries()){
      const g=restore(seed),r=restore(seed)
      const helm=controllerHelm(g)
      assert.equal(helm,expected)
      const input=standardPadInput({read:()=>[p],steer:(x,y)=>g.touch_stick(x,y),
        profile:()=>profile,edge:()=>assert.fail('wrong button'),lost:()=>assert.fail('lost')})
      neutral(p);input.poll(helm)
      set(p,custom?profile.buttons[i+4]:i+4)
      for(let j=0;j<3;j++){
        input.poll(helm)
        const bits=input.axes()
        assert.equal(bits,mask)
        g.update(bits);r.update(mask)
        assert.deepEqual(snapshot(g),snapshot(r))
      }
      if(helm!=='system')continue
      g.frame(0);g.touch_action(49,1213);g.frame(0)
      assert.equal(controllerHelm(g),0)
      input.poll(0);assert.equal(input.axes(),0)
      g.touch_action(49,1218);g.frame(0)
      assert.equal(controllerHelm(g),'system')
      input.poll(controllerHelm(g));assert.equal(input.axes(),0,'held input crossed picker')
    }
  }
  console.log('PASS standard and mapped controls, 24 transfer, coast and lift masks plus target picker')
}
