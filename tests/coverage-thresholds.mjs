// The success paths run in build, edges, intercept and strata. Prove a
// genuinely uncovered statement fails independently of assertion results.
import {availableParallelism} from 'node:os'
import {createBuildScratch} from '../scripts/test-scratch.mjs'
import assert from 'node:assert/strict'
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {execFileSync,spawnSync} from 'node:child_process'
const sibling='../watt/target/debug/watt'
const watt=process.env.WATT || (existsSync(sibling)?sibling:'watt')
const disk=process.argv[2]==='--wattle'?process.argv[3]:null
if(process.argv.length>2)assert.ok(disk,'Usage: node tests/coverage-thresholds.mjs [--wattle DISK]')
const scratch=createBuildScratch('thresholds')
const probes=scratch.dir+'/'
const env={...process.env,LLVM_PROFILE_FILE:probes+'compiler-%p.profraw'}
const stdio=['ignore','pipe','pipe',scratch.fd]
const timing=globalThis[Symbol.for('sunwake.timing')]
const runCLI=timing?.spawnSync ?? spawnSync
const readCLI=timing?.execFileSync ?? execFileSync
// Require an inherited lease and sufficient available memory before fan-out.
// A WATTLE disk always has a single writer, even with the native opt-in.
const paired=!disk && process.env.SUNWAKE_NATIVE_JOBS==='2' &&
  availableParallelism()>=2 && process.availableMemory?.()>=2.5*1024**3 &&
  existsSync(probes+'../.owner')
const native=paired ? await import('./coverage-native.mjs') : null
const jobs=[]
function report(...message){
  if(paired) jobs.at(-1).message=message
  else console.log(...message)
}
// TODO(095): Study. Reconcile R04 critical-line gaps with a separate S01 device presentation report.
function check(path,status,inspect){
  runCase(path,status,log=>{
    assert.ok(!log.includes('FAIL test_'),log)
    if(inspect instanceof RegExp)assert.match(log,inspect)
    else inspect(log)
  })
}
function brokenTest(path,name,total=18,second){
  runCase(path,1,log=>{
    assert.ok(log.includes('FAIL test_'+name),log)
    assert.ok(log.includes('PASS coverage '+total+'/'+total+' lines'),log)
    if(second)assert.match(log,second)
  })
}
function runCase(path,status,inspect){
  function verify(run){
    if(run.error)throw run.error
    const log=run.stdout+run.stderr
    assert.equal(run.status,status,log)
    inspect(log)
  }
  if(paired){
    // Freeze the source and imports before preparing any further mutation.
    jobs.push({input:native.stage(scratch.dir,jobs.length,path),verify})
    return
  }
  let args=['test',path,'--coverage']
  if(disk){
    const file=path.split('/').at(-1)
    readCLI(watt,['disk','put',disk,file,path],{env,stdio})
    args=['run','--shell','--disk',disk,'watt.wasm','--','--compiler','compiler.wasm','test',file,'--coverage']
  }
  verify(runCLI(watt,args,{encoding:'utf8',env,stdio}))
}
// Query the pinned compiler once per source. WATT reports byte spans,
// so non-ASCII comments must not shift a JS string index into a function.
const sources=new Map()
function sourceIndex(path){
  if(!sources.has(path)){
    const source=readFileSync(path)
    const {symbols}=JSON.parse(readCLI(watt,['query',path,'--format','json'],{env,stdio}))
    sources.set(path,{source,symbols})
  }
  return sources.get(path)
}
function pure(file,names,types=[]){
  const path='src/'+file+'.watt'
  const {source,symbols}=sourceIndex(path)
  const result=[]
  // query indexes functions only. Keep the original one-line unit declarations.
  if(types.length){
    const rows=source.toString().split(/\r?\n/).map(s=>s.trim())
    for(const type of types){
      const declarations=rows.filter(s=>s.startsWith('(distinct $'+type+' '))
      assert.equal(declarations.length,1,path+' type '+type)
      assert.ok(declarations[0].endsWith(')'))
      result.push(declarations[0])
    }
  }
  for(const name of names){
    const matches=symbols.filter(s=>s.name===name)
    assert.equal(matches.length,1,path+' function '+name)
    const {start,end}=matches[0].span
    const body=source.subarray(start,end).toString('utf8')
    assert.ok(body.startsWith('(func $'+name) && body.endsWith(')'),path+' span '+name)
    result.push(body)
  }
  return result.join('\n')+'\n'
}
function isolate(name,body){
  const header=readFileSync('src/register.watt','utf8').split('\n').slice(0,2).join('\n')
  const source=header+'\n;; @coverage lines >= 100%\n(module\n'+body+')\n'
  writeFileSync(probes+name+'-check.watt',source)
  return source
}
// Add exports and cases to the test copy only. Neither private function
// changes the game's ABI. Exercise the exact threshold as well as both sides.
function fixtureFunction(file,name,cases,type='i32'){
  const original=pure(file,[name])
  const header='(func $'+name
  const body=original.replace(header,header+' (export "'+name+'")')
  const result='(result '+type+')'
  assert.ok(body.includes(result))
  return body.replace(result,result+'\n'+cases.map(([id,args,expected])=>
    '    (test $'+id+' (args '+args+') (expect '+expected+'))').join('\n'))
}
// Two 24-byte candidate records, independent of the live lander. Reflect
// across X to make the separation exactly representable at the 16 m limit.
function surveyCheck(){
  const blank=[0,0,0],north=[0,10000,0],south=[0,-10000,0]
  const cases=[
    ['legacy',blank,blank,1],['first',north,blank,1],['gap',blank,north,0],
    ['poles',north,south,1],['duplicate',north,north,0],
    ['off_surface',[10001,0,0],blank,0],['nonfinite',north,[0,0,Infinity],0],
    ['negative_zero',north,[0,0,-0],0]
  ]
  for(const [name,x,valid] of [['inside',7.9999995,0],['exact',8,0],['outside',8.0000005,1]]){
    const y=Math.sqrt(1e8-x*x)
    cases.push([name,[x,y,0],[-x,y,0],valid])
  }
  const bytes=Buffer.alloc(48*cases.length)
  const tests=cases.map(([name,a,b,valid],i)=>{
    const start=48*i
    for(const [j,value] of [...a,...b].entries())bytes.writeDoubleLE(value,start+8*j)
    return [name,String(start),valid]
  })
  const data=bytes.toString('hex').replace(/../g,'\\$&')
  return isolate('survey','  (memory 1)\n  (data (i32.const 0) "'+data+'")\n'+
    pure('descent',['sq','descent_dot','length'])+pure('waypoint',['way_surface'])+
    pure('lander',['land_zero'])+pure('surveylog',['anchor_blank','anchor_dist2','anchor_inside','anchor_near'])+
    fixtureFunction('surveylog','anchor_closest',[
      ['near_a','1 4',1],['near_b','4 1',2],['tie','144 144',1],
      ['edge_a','256 257',1],['edge_b','257 256',2],
      ['outside_a','257 258',0],['outside_b','258 257',0]
    ])+
    fixtureFunction('surveylog','anchor_valid',tests))
}
const survey=surveyCheck()
// Check the signed thrust sum independently from the flight controller.
// The non-orthogonal triples exercise all four terms of the component sum.
const polar=isolate('polar',fixtureFunction('polar','grid_thrust',[
  ['up','1 0 0 1 0 0 0 1 0',1],
  ['forward','0 1 0 0 1 0 1 0 0',1],
  ['left','0 0 1 0 1 0 0 0 1',1],
  ['right','0 0 -1 0 3 2 0 2 4',-8],
  ['idle','0 0 0 1 0 0 0 1 0',0],
  ['combined','0.5 -1 1 2 3 2 5 2 4',4]
],'f64'))
const reticle=isolate('reticle',pure('lockglass',['lock_band'])+
  fixtureFunction('lockglass','reticle_turn',[
    ['above','320 100 0',1],['below','320 260 0',7],
    ['aft_left','62 158 1',9],['aft_right','578 158 1',10]
  ])+
  fixtureFunction('camera','eye_clipped',[
    ['eye','0',1],['just_inside','0.000999',1],['visible_boundary','0.001',0]
  ]))
// The menu uses the original five operation constants. Give each return
// its own measured row in this test copy so a skipped case loses a hit.
const controls=readFileSync('src/trail.watt','utf8').split(/\r?\n/)
  .filter(line=>/^\s*\(global \$rover_(stop|board|sample|unload|enter) /.test(line))
assert.equal(controls.length,5)
const roverLabels=isolate('rover-label',pure('trail',[],['RoverAction'])+controls.join('\n')+'\n'+
  fixtureFunction('trailhud','bug_label',[
    ['brake',0,7132020],['board',1,7132040],['sample',2,7132060],
    ['unload',3,7132080],['cave',4,7005060],['unknown',5,7132020],['negative',-1,7132020]
  ]).replaceAll(' (then (return','\n      (then (return'))
const obstacle=isolate('obstacle',pure('trail',['rover_enters'],['RoverRadius']))
const duration=isolate('duration',pure('siteworks',['works_ticks'],['ModuleOre','WorkTicks']))
const journal=isolate('journal',pure('register',['book_year_valid','book_stamp_valid'],
  ['BuildYear','SaveYear','LogYear','LogStamp']))
isolate('pass',pure('overflight',['pass_rate'])+pure('groundtrack',['track_pixel']))
// The two projections share the same world ranges. Import the original
// saturating blend, preserving the game's alias and both survey pins.
const optics=isolate('optics',
  '  (import-source "samples.watt" "unit" (func $sample_unit (param f32) (result f32)))\n'+
  pure('clearance',['pin_x','pin_y'])+
  pure('skyline',['ridge_biome','sky_terrace'])+
  pure('inspect',['lens_factor'])+
  pure('pixels',['clamp'])+
  fixtureFunction('airglass','pad_axis',[
    ['weather','85 110 275 13',123],['level','140 110 275 13',140],
    ['base','263 110 275 13',262],['left','49 205 435 18',223],
    ['right','591 205 435 18',417],['exact','70 50 86 18',68],
    ['collapsed','70 50 85 18',70]
  ])+
  fixtureFunction('landscape','polar_weight',[
    ['south_cap','-8000',1],['south_blend','-7000',0.5],['south_low','-6000',0],
    ['north_cap','8000',1],['north_blend','7000',0.5],['north_low','6000',0],
    ['pole','10000',1],['equator','0',0]
  ],'f32'))
const rocks=isolate('outcrop',
  '  (import-source "samples.watt" "noise" (func $planet_noise (param f32 f32) (result f32)))\n'+
  fixtureFunction('outcrop','rock_node',[
    ['positive','1986 13',1997],['negative','-9800 0',-9792],
    ['south','-25 28',-36],['north','30 28',28]
  ],'f32')+
  fixtureFunction('outcrop','rock_height',[
    ['origin','0 0 0',1],['east','83.333333 0 0',3]
  ])+
  fixtureFunction('outcrop','rock_inside',[
    ['west','-8',1],['outside','-8.000001',0],['inside','7.999999',1],['east','8',0]
  ]))
writeFileSync(probes+'flight.watt',readFileSync('src/flight.watt'))
writeFileSync(probes+'samples.watt',readFileSync('src/samples.watt'))
// The isolated negative transfer copy imports the same prediction source.
writeFileSync(probes+'ephemeris.watt',readFileSync('src/ephemeris.watt'))
for(const [name,count] of Object.entries({'outcrop-check':8,'survey-check':25,'rover-label-check':10,'obstacle-check':9,'polar-check':4,'reticle-check':7,'duration-check':1,'journal-check':5,'pass-check':8,'optics-check':23,controller:4,flight:17,samples:18,ephemeris:45,transfer:123,gravity:68,siteframe:48,flyby:39,traffic:48,jurisdiction:23,radiopath:35,impact:159,salvo:4,lifesupport:21,weather:27,intercept:28,'strata-check':86,'icepath-check':148,'footprint-check':83,'descent-check':180})){
  // Four shared positive inputs come from earlier suites. Only mutate private copies.
  const path=(['strata-check','icepath-check','footprint-check','descent-check'].includes(name)
    ? 'build/' : name.endsWith('-check') ? probes : 'src/')+name+'.watt'
  const source=readFileSync(path,'utf8').trimEnd()
  if(disk || ['outcrop-check','survey-check','rover-label-check','obstacle-check','polar-check','reticle-check','salvo','lifesupport','weather','duration-check','journal-check','pass-check','optics-check'].includes(name)){
    check(path,0,result=>assert.ok(result.includes('PASS coverage '+count+'/'+count+' lines, missing []'),result))
  }
  assert.match(source,/^;; @coverage lines >= 100%$/m)
  assert.ok(source.endsWith(')'))
  const file=probes+name+'-miss.watt'
  const altered=source.slice(0,-1)+'\n  (func (export "uncovered") (result i32) (i32.const 0))\n)\n'
  writeFileSync(file,altered)
  const line=altered.split('\n').findIndex(s=>s.includes('"uncovered"'))+1
  check(file,1,log=>assert.ok(log.includes('FAIL coverage '+count+'/'+(count+1)+' lines, missing ['+line+']'),log))
  report('PASS',name,'rejects uncovered statement on line',line)
}

const wrongEdge=rocks.replace('(f32.lt (local.get $d)', '(f32.le (local.get $d)')
assert.notEqual(wrongEdge,rocks)
writeFileSync(probes+'outcrop-inclusive.watt',wrongEdge)
brokenTest(probes+'outcrop-inclusive.watt','rock_inside@east',8)

const exclusive=survey.replace('(f64.le (local.get $distance2)', '(f64.lt (local.get $distance2)')
assert.notEqual(exclusive,survey)
writeFileSync(probes+'survey-exclusive.watt',exclusive)
brokenTest(probes+'survey-exclusive.watt','anchor_valid@exact',25)
const preferB=survey.replace('(f64.lt (local.get $b)', '(f64.le (local.get $b)')
assert.notEqual(preferB,survey)
writeFileSync(probes+'survey-tie.watt',preferB)
brokenTest(probes+'survey-tie.watt','anchor_closest@tie',25)
report('PASS survey rejects an exclusive boundary and a reversed tie at full coverage')

const reversedThrust=polar.replace('(expect -8)','(expect 8)')
assert.notEqual(reversedThrust,polar)
writeFileSync(probes+'polar-reversed.watt',reversedThrust)
brokenTest(probes+'polar-reversed.watt','grid_thrust@right',4)
report('PASS polar thrust rejects a reversed lateral command at full coverage')

const clipped=reticle.replace('(f64.lt (local.get $depth)', '(f64.le (local.get $depth)')
assert.notEqual(clipped,reticle)
writeFileSync(probes+'reticle-edge.watt',clipped)
brokenTest(probes+'reticle-edge.watt','eye_clipped@visible_boundary',7)
report('PASS eye-plane equality is visible even at the exact clipping threshold')

const narrow=optics.replace('(f32.max (f32.const 0.2)', '(f32.max (f32.const 0.25)')
assert.notEqual(narrow,optics)
writeFileSync(probes+'optics-narrow.watt',narrow)
brokenTest(probes+'optics-narrow.watt','lens_factor@narrow',23)
const shifted=optics.replace('(f32.const 6000)', '(f32.const 6001)')
assert.notEqual(shifted,optics)
writeFileSync(probes+'optics-shifted.watt',shifted)
brokenTest(probes+'optics-shifted.watt','polar_weight@south_blend',23)
report('PASS narrow inspection FOV detects a wrong clamp even with complete line coverage')

const missingCave=roverLabels.replace(/.*\(test \$cave .*\n/,'')
assert.notEqual(missingCave,roverLabels)
writeFileSync(probes+'rover-no-cave.watt',missingCave)
check(probes+'rover-no-cave.watt',1,/FAIL coverage 9\/10/)
const wrongCave=roverLabels.replace('(i32.const 7005060)','(i32.const 7132040)')
assert.notEqual(wrongCave,roverLabels)
writeFileSync(probes+'rover-wrong-cave.watt',wrongCave)
brokenTest(probes+'rover-wrong-cave.watt','bug_label@cave',10)
report('PASS missing cave use and incorrect boarding hint rejected')
const wrongTangent=obstacle.replace('(f64.lt ','(f64.le ')
assert.notEqual(wrongTangent,obstacle)
writeFileSync(probes+'obstacle-wrong.watt',wrongTangent)
brokenTest(probes+'obstacle-wrong.watt','rover_enters@graze',9)
const wrongRadius=obstacle.replace('(unwrap $RoverRadius (local.get $radius))','(local.get $radius)')
writeFileSync(probes+'obstacle-unit.watt',wrongRadius)
check(probes+'obstacle-unit.watt',2,/TYPE_MISMATCH/)
report('PASS rover radius unit and exact tangent reject broken controls')
const wrongDuration=duration.replace('$lab_duration (args 3) (expect 180)','$lab_duration (args 3) (expect 179)')
assert.notEqual(wrongDuration,duration)
writeFileSync(probes+'duration-wrong.watt',wrongDuration)
brokenTest(probes+'duration-wrong.watt','works_ticks@lab_duration',1)
const wrongUnit=duration.replace('(wrap $WorkTicks (i32.mul','(wrap $ModuleOre (i32.mul')
assert.notEqual(wrongUnit,duration)
writeFileSync(probes+'duration-unit.watt',wrongUnit)
check(probes+'duration-unit.watt',2,/TYPE_MISMATCH/)
report('PASS distinct construction time and ore units, wrong laboratory duration rejected')

const reversedYears=journal.replace('(local.get $built) (local.get $now)))','(local.get $now) (local.get $built)))')
assert.notEqual(reversedYears,journal)
writeFileSync(probes+'journal-reversedYears.watt',reversedYears)
check(probes+'journal-reversedYears.watt',2,/TYPE_MISMATCH/)
const wrongYear=journal.replace('$before_build (args 1 2 4) (expect 0)','$before_build (args 1 2 4) (expect 1)')
assert.notEqual(wrongYear,journal)
writeFileSync(probes+'journal-wrong.watt',wrongYear)
brokenTest(probes+'journal-wrong.watt','book_year_valid@before_build',5)
report('PASS distinct hull and save years, pre-construction event rejected')

const flyby=readFileSync('src/flyby.watt','utf8')
const laneAsTarget=flyby.replace('(call $flyby_age (local.get $id)', '(call $flyby_age (wrap $Lane (i32.const 0))')
assert.notEqual(laneAsTarget,flyby)
writeFileSync(probes+'lane-as-target.watt',laneAsTarget)
check(probes+'lane-as-target.watt',2,/TYPE_MISMATCH/)
report('PASS lane cannot replace the identity of a passing ship')

const orbit=readFileSync('src/ephemeris.watt','utf8')
const stopped=orbit.replace('(f64.const 376.99111843077515)','(f64.const 0)')
assert.notEqual(stopped,orbit)
writeFileSync(probes+'orbit-stopped.watt',stopped)
brokenTest(probes+'orbit-stopped.watt','state@eastbound',45,/FAIL test_state@southbound/)
report('PASS both nonzero velocity directions reject a stationary target')

// Keep a scalar import ABI but reject swapping two same-width arguments
// inside the typed interpolation kernel, before any pixels are produced.
const samples=readFileSync('src/samples.watt','utf8')
// All three changes still execute every instrumented line. Require the
// individual numeric assertions to fail even under full line coverage.
for(const [id,before,after,test] of [
  ['hash','0x7feb352d','0','hash@first_key'],
  ['stride','(i32.const 307)','(i32.const 1)','noise@next_row'],
  ['rounding','f32.floor','f32.trunc','noise@west_of_origin']
]){
  const altered=samples.replaceAll(before,after)
  assert.notEqual(altered,samples)
  const path=probes+'samples-'+id+'.watt'
  writeFileSync(path,altered)
  brokenTest(path,test)
  report('PASS',test,'catches',id,'mutation')
}
const wrong=samples.replace('(wrap $Weight (local.get $f))','(wrap $Sample (local.get $f))')
assert.notEqual(wrong,samples)
writeFileSync(probes+'wrong-sample.watt',wrong)
check(probes+'wrong-sample.watt',2,/TYPE_MISMATCH/)
report('PASS interpolating with a sample in place of a weight fails at compile time')

// A station ID must never become a valid hull argument by accident.
const traffic=readFileSync('src/traffic.watt','utf8')
const swapped=traffic.replace('(wrap $Approach (local.get $port)) (wrap $Hull (local.get $ship))',
  '(wrap $Hull (local.get $ship)) (wrap $Approach (local.get $port))')
assert.notEqual(swapped,traffic)
writeFileSync(probes+'wrong-address.watt',swapped)
check(probes+'wrong-address.watt',2,/TYPE_MISMATCH/)
report('PASS swapping approach and hull rejected before execution')

// Exchanging actual land and planned clearance would cite the wrong tower.
const surface=readFileSync('src/jurisdiction.watt','utf8')
const reversed=surface.replace('(wrap $District (local.get $zone)) (wrap $Grant (local.get $grant))',
  '(wrap $Grant (local.get $grant)) (wrap $District (local.get $zone))')
assert.notEqual(reversed,surface)
writeFileSync(probes+'wrong-district.watt',reversed)
check(probes+'wrong-district.watt',2,/TYPE_MISMATCH/)
report('PASS swapping actual district and granted clearance rejected before execution')

// A physical body radius and a transmitter range must not be interchanged.
const pathSource=readFileSync('src/radiopath.watt','utf8')
const mixed=pathSource.replace('(unwrap $RadioRange (local.get $reach))','(unwrap $RadioRange (local.get $radius))')
assert.notEqual(mixed,pathSource)
writeFileSync(probes+'wrong-radio-range.watt',mixed)
check(probes+'wrong-radio-range.watt',2,/TYPE_MISMATCH/)
report('PASS body radius cannot serve as radio range')


// Swap both typed arguments at the real bridge. Wasm erases the units at export.
const salvo=readFileSync('src/salvo.watt','utf8')
const exchange=salvo.replace('(wrap $Weapon (local.get $kind)) (wrap $Shield (local.get $shield))',
  '(wrap $Shield (local.get $shield)) (wrap $Weapon (local.get $kind))')
assert.notEqual(exchange,salvo)
writeFileSync(probes+'wrong-salvo.watt',exchange)
check(probes+'wrong-salvo.watt',2,/TYPE_MISMATCH/)
report('PASS swapping station weapon and shield rejected before execution')

const life=readFileSync('src/lifesupport.watt','utf8')
const swappedCrew=life.replace('(wrap $Battery (local.get $cell)) (wrap $Occupants (local.get $people))',
  '(wrap $Occupants (local.get $people)) (wrap $Battery (local.get $cell))')
assert.notEqual(swappedCrew,life)
writeFileSync(probes+'life-units.watt',swappedCrew)
check(probes+'life-units.watt',2,/TYPE_MISMATCH/)
const wrongAir=life.replace('$crew (args 0 3) (expect 60)','$crew (args 0 3) (expect 61)')
assert.notEqual(wrongAir,life)
writeFileSync(probes+'life-time.watt',wrongAir)
brokenTest(probes+'life-time.watt','endurance@crew',21)
report('PASS distinct battery and crew units, wrong emergency duration rejected')

const weather=readFileSync('src/weather.watt','utf8')
const climateAsTime=weather.replace('(wrap $WeatherTick (local.get $t))','(wrap $Climate (local.get $t))')
assert.notEqual(climateAsTime,weather)
writeFileSync(probes+'weather-clock.watt',climateAsTime)
check(probes+'weather-clock.watt',2,/TYPE_MISMATCH/)
const lateLightning=weather.replace('(i32.const 780)','(i32.const 781)')
assert.notEqual(lateLightning,weather)
writeFileSync(probes+'weather-late.watt',lateLightning)
brokenTest(probes+'weather-late.watt','kind@storm',27)
report('PASS climate cannot replace time, lightning threshold remains inclusive')

const surfaceFrame=readFileSync('src/siteframe.watt','utf8')
const swappedAxes=surfaceFrame.replace('(unwrap $SurveyLeft (local.get $left))','(unwrap $SurveyLeft (local.get $forward))')
assert.notEqual(swappedAxes,surfaceFrame)
writeFileSync(probes+'patch-swapped.watt',swappedAxes)
check(probes+'patch-swapped.watt',2,/TYPE_MISMATCH/)
const reflectedBack=surfaceFrame.replace('(expect -4)','(expect 4)')
assert.notEqual(reflectedBack,surfaceFrame)
writeFileSync(probes+'patch-reflected.watt',reflectedBack)
brokenTest(probes+'patch-reflected.watt','patch_world@back',48)
report('PASS distinct site axes and signed far hemisphere at full coverage')
if(paired)await native.runPairs(watt,scratch.fd,jobs)
scratch.close()
