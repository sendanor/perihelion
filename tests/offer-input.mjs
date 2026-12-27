// Deterministic threshold checks use an actual campaign and the host's
// pointer adapter. Real event order is checked by offer-browser.mjs.
import assert from 'node:assert/strict'
import {actionIds,importSave} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'
import {offerInput} from '../web/touch.js'
import {paths,followUps,teamPaths,beforeHandover,act,open,save,word} from './offer-paths.mjs'
const element={isConnected:true,contains:target=>target===element}
globalThis.document={elementFromPoint:()=>element}
function start(path){
  const g=open(path.seed)
  act(g,...path.menu)
  g.frame(0)
  const input=offerInput(g)
  function tap(id,at,x=100,{hold=10,cancel=false,delay=1,pointerId=7}={}){
    const event=(type,timeStamp,clientX=x)=>({type,timeStamp,clientX,clientY:120,
      isTrusted:true,button:0,pointerId,detail:1,preventDefault(){}})
    const down=event('pointerdown',at)
    assert.ok(input.down(element,id,down))
    input.up(element,id,event(cancel?'pointercancel':'pointerup',at+hold))
    // Deliberately displace the compatibility click as on a snapped edge.
    const click=event('click',at+hold+delay,x+24)
    const sent=input.click(element,id,click)
    assert.ok(!input.click(element,id,click),'one capture cannot authorize two clicks')
    g.frame(0);input.publish()
    return sent
  }
  return {g,tap,input}
}
const later=followUps()
for(const p of [...paths,...later,...teamPaths()]){
  const {name,first,next}=p
  const direct=start(p).g
  const before=save(direct)
  const old=direct.offer_key(first),epoch=direct.site_epoch.value
  assert.ok(old)
  assert.equal(old>>>16,direct.offer_family(first))
  assert.equal(direct.offer_key(0),0)
  assert.equal(direct.acceptedChoice.value,0)
  const at=10000+20*actionIds(direct).indexOf(first)
  const x=word(direct,at),y=word(direct,at+4)
  assert.equal(direct.action_at(x,y),first)
  assert.notEqual(direct.action_at(x+word(direct,at+8),y),first)
  direct.pointer(x,y,1);direct.pointer(x,y,2)
  assert.equal(direct.acceptedChoice.value,first)
  const one=save(direct)
  // Opening the handover terms is transient. Neither Nia's appointment
  // nor any other byte of the expedition can change during review.
  assert.equal(before.equals(one),first===335,name+' first decision')
  assert.equal(direct.offer_key(first),0,'retired row')
  direct.pointer(x,y,1);direct.pointer(x,y,2)
  assert.ok(one.equals(save(direct)),'second press before paint')
  direct.frame(0)
  // The actual desktop rectangles can overlap, be adjacent or be clear.
  // offer-browser checks each physical overlap on the respective device.
  if(!p.labels)assert.equal(direct.action_at(x,y),next)
  const updated=10000+20*actionIds(direct).indexOf(next)
  assert.equal(direct.action_at(word(direct,updated),word(direct,updated+4)),next)
  assert.equal(direct.offer_key(next)>>>16,old>>>16)
  assert.notEqual(direct.offer_key(next),old)
  direct.site_touch(direct.scene.value,next,epoch)
  assert.ok(one.equals(save(direct)),'stale first frame')
  assert.deepEqual([direct.funds(),direct.ore()],p.before)
  act(direct,next)
  assert.equal(direct.acceptedChoice.value,[146,147,148,149,150,632].includes(next)?next:0)
  const paid=save(direct)
  assert.ok(!one.equals(paid),name+' distinct second decision')
  assert.deepEqual([direct.funds(),direct.ore()],p.after)
  if(name==='tern')assert.equal(word(direct,7220),6)
  if(next===633)assert.equal(direct.year(),first===631?4:2)
  if(next===636)assert.equal(word(direct,7100016),1)
  if(first===148)assert.equal(word(direct,3400),next-145)
  if(first===149||first===150)assert.equal(word(direct,3416),Number(next===149))
  if(next===337){
    assert.deepEqual([word(direct,5128),word(direct,5132),word(direct,5148)],[2,0,first-332])
    assert.equal(word(open(one),5128),0,'making a record does not dismiss the team')
  }
  if(first===335){
    assert.deepEqual([word(direct,5128),word(direct,5132)],[0,22])
    const early=open(beforeHandover())
    act(early,...p.menu)
    early.frame(0)
    assert.equal(early.year(),19)
    assert.equal(early.offer_key(335),0)
    const prior=save(early)
    for(const id of [335,336])early.site_touch(early.scene.value,id,early.site_epoch.value)
    assert.equal(early.acceptedChoice.value,0)
    assert.ok(prior.equals(save(early)))
    const review=start(p)
    assert.ok(review.tap(335,0))
    assert.deepEqual(actionIds(review.g),[339,336,100])
    act(review.g,339)
    assert.ok(before.equals(save(review.g)),'keep command')

    // The same crew can leave after Keep, never after accepting command.
    act(review.g,337)
    const released=save(review.g)
    const left=open(released),led=open(paid)
    assert.deepEqual([word(left,5128),word(left,5132)],[22,0])
    assert.deepEqual([word(led,5128),word(led,5132)],[0,22])
    act(led,...p.menu)
    for(const id of [335,336,337]){
      led.frame(0)
      assert.ok(!actionIds(led).includes(id))
      led.crew_act(id)
      assert.deepEqual(save(led),paid,'retired crew command '+id)
    }
    // Combine the two genuine stamps in the v5 chart. The outer checksum
    // must be valid so the crew validator sees the contradiction.
    const both=Buffer.from(paid)
    assert.equal(both[28],5)
    const leave=both.length-4100+1024+8
    assert.deepEqual([both.readUInt32LE(leave),both.readUInt32LE(leave+4)],[0,22])
    both.writeUInt32LE(word(left,5128),leave)
    reseal(both)
    assert.equal(importSave(led,both),0,'conflicting release and command dates')
    assert.deepEqual(save(led),paid,'rejected file must preserve the command')
    console.log('PASS cold crew handover and release, retired commands and conflicting stamps')
  }
  if(name==='radius'){
    const {g,tap}=start(p)
    assert.ok(tap(630,0))
    assert.ok(!tap(636,70))
    assert.ok(tap(636,500))
    assert.ok(paid.equals(save(g)))
    assert.ok(tap(636,550),'repeat the same radius switch immediately')
    assert.ok(one.equals(save(g)))

    // Book a real team for the last two credits. Reading a valid
    // family code cannot authorize a probe missing from the menu.
    const empty=open(p.seed)
    act(empty,99,102,140,146,100,108,613,614,630)
    assert.equal(empty.funds(),0)
    empty.frame(0)
    const available=save(empty)
    for(const id of [631,632]){
      assert.equal(empty.offer_family(id),630)
      assert.equal(empty.offer_key(id),0)
      assert.ok(!offerInput(empty).down(element,id,{pointerId:5}))
      empty.site_touch(empty.scene.value,id,empty.site_epoch.value)
      assert.ok(available.equals(save(empty)))
    }
    assert.ok(available.equals(save(open(available))))
  }
  for(const [ms,dx,allowed] of [[349,15,false],[350,0,true],[1,16,true],[0,0,false]]){
    const {g,tap}=start(p)
    assert.ok(tap(first,50))
    assert.equal(tap(next,60+ms,100+dx),allowed)
    const saved=save(g)
    assert.ok(saved.equals(allowed?paid:one),name+' boundary')
    assert.ok(save(open(saved)).equals(saved),name+' cold read')
  }
  for(const cancel of [true,false]){
    const {g,tap}=start(p)
    assert.ok(tap(first,0))
    assert.ok(!tap(next,100,100,{hold:501,cancel}))
    assert.ok(!tap(next,700))
    assert.ok(one.equals(save(g)))
    assert.ok(tap(next,1060))
    assert.ok(paid.equals(save(g)))
  }
  const delayed=start(p)
  assert.ok(!delayed.tap(first,0,100,{delay:1001}))
  assert.ok(before.equals(save(delayed.g)))
  assert.ok(delayed.tap(first,1100))
  delayed.input.reset()
  assert.ok(delayed.tap(next,1200))
  assert.ok(paid.equals(save(delayed.g)))
  if(name==='tern'){
    const {g,tap}=start(p)
    assert.ok(tap(462,10))
    assert.notEqual(g.site_epoch.value,epoch,'even a refused answer retires the menu')
    assert.equal(g.acceptedChoice.value,0)
    assert.ok(before.equals(save(g)))
    assert.ok(tap(463,80))
    assert.ok(one.equals(save(g)))
  }
  console.log('PASS',name,'receipt, stale row, 349/350 ms, 15/16 px, hold, cancel, expiry, reset, cold replay')
}

// A reservation leaves a single credit. A refused two-credit booking
// has no receipt. Release the plates immediately and book a real trial.
{
  const {g,tap}=start({seed:later[0].seed,menu:[99,102,140,149]})
  const scarce=save(g)
  assert.equal(g.funds(),1)
  assert.ok(tap(146,0))
  assert.equal(g.acceptedChoice.value,0)
  assert.ok(scarce.equals(save(g)))
  assert.ok(tap(150,50))
  assert.equal(g.funds(),2)
  assert.ok(tap(147,100),'independent order at the same location')
  assert.equal(g.funds(),0)
  assert.equal(word(g,3400),2)
  assert.ok(save(g).equals(save(open(save(g)))))
  console.log('PASS no charge on refusal, independent trial after releasing parts')
}
