import {GATES, ROUND_MS, REVEAL_MS, PENALTY_MS, evaluate, randomBit, randomGate, spiral, formatTime, gateMarkup} from './game-core.mjs';
const $=id=>document.getElementById(id);
const ui={level:$('level'),timer:$('timer'),score:$('score'),viewport:$('viewport'),board:$('board'),intro:$('intro'),live:$('live'),keys:[$('key0'),$('key1')],actions:$('round-actions'),start:$('start'),retry:$('retry'),sound:$('sound')};
let phase='idle', level=1, score=0, solved=0, deadline=0, frame=0, task=0, generation=0;
let path, a, b, gate, outputCell, lastPosition={x:0,y:0}, radius=10, cellSize=32, bounds={minX:0,maxX:0,minY:0,maxY:0};
let soundOn=true, audio;
try{soundOn=localStorage.getItem('squaral.sound')!=='off';}catch{}
function renderSound(){ui.sound.textContent=soundOn?'Sound on':'Sound off';ui.sound.setAttribute('aria-pressed',String(soundOn));}
function unlockAudio(){if(!soundOn)return;try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audio??=new Audio();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
function sound(kind){if(!soundOn||!audio||audio.state!=='running')return;try{const t=audio.currentTime;const notes={start:[523,659],correct:[660,880],wrong:[190,140],finish:[523,392,330]}[kind];notes.forEach((hz,i)=>{const o=audio.createOscillator(),g=audio.createGain(),when=t+i*.075;o.type=kind==='wrong'?'triangle':'sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(.085,when+.012);g.gain.exponentialRampToValueAtTime(.0001,when+.105);o.connect(g);g.connect(audio.destination);o.start(when);o.stop(when+.11);});}catch{}}
ui.sound.addEventListener('click',()=>{soundOn=!soundOn;try{localStorage.setItem('squaral.sound',soundOn?'on':'off');}catch{}renderSound();if(soundOn){unlockAudio();sound('start');}});renderSound();
function track(event){window.BuildifulAnalytics?.track(event);}
function announce(message=''){ui.live.textContent=message;}
function lock(locked){ui.keys.forEach(key=>{key.disabled=locked;});}
function highlightDigit(value){ui.keys.forEach((key,i)=>key.classList.toggle('last-entered',i===value));}
// Animate only accepted inputs, independently of the temporary input lock.
let keyPressAnimation;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function clearKeyPress(){keyPressAnimation?.cancel();keyPressAnimation=undefined;}
function animateKeyPress(value){
  clearKeyPress();
  const key=ui.keys[value];
  if(reducedMotion.matches||typeof key.animate!=='function')return;
  keyPressAnimation=key.animate([
    {transform:'scale(1)',offset:0},
    {transform:'scale(.95)',offset:.35},
    {transform:'scale(1)',offset:1}
  ],{duration:160,easing:'ease-out'});
}
// Reserve only the board and keypad during active play. Secondary controls
// remain accessible below the fold; on the welcome screen, allow for Start.
const layout=document.querySelector('.game-layout'), keypad=document.querySelector('.keypad'), controls=document.querySelector('.controls'), stacked=window.matchMedia('(max-width:760px)');
function fitBoard(){
  const top=layout.getBoundingClientRect().top+window.scrollY;
  const gap=parseFloat(getComputedStyle(layout).rowGap)||0;
  const reserve=stacked.matches?gap+(phase==='idle'?controls.offsetHeight:keypad.offsetHeight):0;
  const available=Math.max(120,Math.floor(window.innerHeight-top-reserve-14));
  layout.style.setProperty('--board-limit',`${available}px`);
}

function refreshScore(){ui.score.textContent=String(score);ui.board.setAttribute('aria-label',`${score} filled squares, ${solved} solved gates`);}
function refreshClock(ms){const value=formatTime(ms);if(ui.timer.textContent!==value)ui.timer.textContent=value;ui.timer.classList.toggle('urgent',ms<=5000);}
function timeLeft(){return Math.max(0,deadline-performance.now());}
function tick(){if(!['revealing','answer','penalty'].includes(phase))return;const left=timeLeft();refreshClock(left);if(left<=0){finish();return;}frame=requestAnimationFrame(tick);}
function inTime(){if(!['revealing','answer','penalty'].includes(phase))return false;if(timeLeft()<=0){finish();return false;}return true;}
function schedule(fn,delay=REVEAL_MS){clearTimeout(task);const token=generation;task=setTimeout(()=>{if(token===generation&&inTime())fn();},delay);}
function setBoardSize(){const size=(radius*2+1)*cellSize;ui.board.style.width=`${size}px`;ui.board.style.height=`${size}px`;}
function positionCell(el){el.style.left=`${(Number(el.dataset.x)+radius)*cellSize}px`;el.style.top=`${(Number(el.dataset.y)+radius)*cellSize}px`;}
function expandIfNeeded(pos){const needed=Math.max(Math.abs(pos.x),Math.abs(pos.y))+1;if(needed<=radius)return;const old=radius;radius=Math.max(radius+5,needed);const shift=(radius-old)*cellSize;const left=ui.viewport.scrollLeft,top=ui.viewport.scrollTop;setBoardSize();for(const cell of ui.board.children)positionCell(cell);ui.viewport.scrollLeft=left+shift;ui.viewport.scrollTop=top+shift;}
function centerBoard(){const v=ui.viewport;v.scrollLeft=(v.scrollWidth-v.clientWidth)/2;v.scrollTop=(v.scrollHeight-v.clientHeight)/2;}
function follow(pos){const v=ui.viewport,m=cellSize*.5, ox=ui.board.offsetLeft,oy=ui.board.offsetTop;
  function axis(min,max,active,offset,view,scroll){const start=(min+radius)*cellSize+offset,end=(max+radius+1)*cellSize+offset,x=(active+radius+.5)*cellSize+offset;
    if(end-start<=view-2*m)return (start+end-view)/2;
    if(x<scroll+cellSize*1.5||x>scroll+view-cellSize*1.5)return x-view/2;
    return scroll;}
  v.scrollLeft=axis(bounds.minX,bounds.maxX,pos.x,ox,v.clientWidth,v.scrollLeft);v.scrollTop=axis(bounds.minY,bounds.maxY,pos.y,oy,v.clientHeight,v.scrollTop);
}
function addCell(value,type,pos){expandIfNeeded(pos);const el=document.createElement('div');el.className=`cell ${type}`;el.dataset.x=pos.x;el.dataset.y=pos.y;el.dataset.direction=pos.direction;el.dataset.type=type;el.setAttribute('aria-hidden','true');if(type==='gate'){el.innerHTML=gateMarkup(value);el.firstElementChild.style.transform=`rotate(${pos.direction*90}deg)`;el.title=value;}else if(value!==null)el.textContent=value;positionCell(el);ui.board.append(el);lastPosition=pos;bounds.minX=Math.min(bounds.minX,pos.x);bounds.maxX=Math.max(bounds.maxX,pos.x);bounds.minY=Math.min(bounds.minY,pos.y);bounds.maxY=Math.max(bounds.maxY,pos.y);follow(pos);if(value!==null){score++;refreshScore();}return el;}
function nextQuestion(){if(!inTime())return;phase='revealing';lock(true);announce('');b=randomBit();gate=randomGate(level);schedule(()=>{addCell(b,'input',path.next());schedule(()=>{addCell(gate,'gate',path.next());schedule(()=>{outputCell=addCell(null,'pending',path.next());phase='answer';lock(false);announce(`${a} ${gate} ${b} — choose 0 or 1.`);});});});}
function begin(nextLevel){clearTimeout(task);cancelAnimationFrame(frame);generation++;level=nextLevel;score=0;solved=0;phase='revealing';path=spiral();outputCell=undefined;bounds={minX:0,maxX:0,minY:0,maxY:0};radius=10;cellSize=parseFloat(getComputedStyle(ui.board).getPropertyValue('--cell'))||32;ui.board.replaceChildren();ui.intro.hidden=true;setBoardSize();centerBoard();ui.level.textContent=level;refreshScore();ui.actions.hidden=true;ui.retry.hidden=true;clearKeyPress();highlightDigit(null);keypad.classList.add('round-active');fitBoard();window.scrollTo({top:0,behavior:'instant'});centerBoard();lock(true);unlockAudio();deadline=performance.now()+ROUND_MS;refreshClock(ROUND_MS);a=randomBit();addCell(a,'seed',path.current());sound('start');track('round_start');nextQuestion();frame=requestAnimationFrame(tick);}
function answer(value){if(logicDialog.open||phase!=='answer'||!inTime())return;highlightDigit(value);animateKeyPress(value);lock(true);if(value===evaluate(gate,a,b)){outputCell.textContent=value;outputCell.classList.remove('pending');outputCell.classList.add('correct');outputCell.dataset.type='output';score++;solved++;refreshScore();sound('correct');a=value;phase='revealing';schedule(nextQuestion,REVEAL_MS);}else{phase='penalty';outputCell.textContent=value;outputCell.classList.add('wrong');announce('Try again');sound('wrong');schedule(()=>{outputCell.textContent='';outputCell.classList.remove('wrong');phase='answer';lock(false);announce(`${a} ${gate} ${b} — choose 0 or 1.`);},PENALTY_MS);}}
function finish(){if(phase==='finished')return;phase='finished';generation++;clearTimeout(task);cancelAnimationFrame(frame);refreshClock(0);clearKeyPress();keypad.classList.remove('round-active');lock(true);if(outputCell?.classList.contains('wrong')){outputCell.textContent='';outputCell.classList.remove('wrong');}announce('Time’s up!');ui.start.textContent='Next level';ui.actions.hidden=false;ui.retry.hidden=false;follow(lastPosition);sound('finish');track('round_complete');}
ui.keys.forEach((key,i)=>key.addEventListener('click',()=>{unlockAudio();answer(i);}));
ui.start.addEventListener('click',()=>begin(phase==='finished'?level+1:level));ui.retry.addEventListener('click',()=>begin(level));
document.addEventListener('keydown',e=>{if(logicDialog.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!['0','1'].includes(e.key)||document.querySelector('.bf-consent-backdrop')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;if(['answer','penalty','revealing'].includes(phase)){e.preventDefault();unlockAudio();answer(Number(e.key));}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&['revealing','answer','penalty'].includes(phase)&&timeLeft()<=0)finish();});
function realignBoard(){if(phase==='idle')centerBoard();else follow(lastPosition);}
function resizeBoard(){fitBoard();realignBoard();}
window.addEventListener('resize',resizeBoard);
const layoutObserver=new ResizeObserver(resizeBoard);
layoutObserver.observe(document.querySelector('.header'));layoutObserver.observe(document.querySelector('.scorebar'));layoutObserver.observe(keypad);
const viewportObserver=new ResizeObserver(realignBoard);viewportObserver.observe(ui.viewport);
setBoardSize();resizeBoard();

// Reference only: no pause, score change or additional analytics.
const logicDialog=$('logic-dialog'), logicInfo=$('logic-info');
const logicHead=$('logic-head'), logicBody=$('logic-body');
logicHead.innerHTML='<tr><th scope="col">A B</th>'+GATES.map(name=>`<th scope="col"><span class="reference-symbol">${gateMarkup(name)}</span>${name}</th>`).join('')+'</tr>';
for(const [a,b] of [[0,0],[0,1],[1,0],[1,1]]){
  const row=document.createElement('tr');
  row.innerHTML=`<th scope="row">${a} ${b}</th>`+GATES.map(name=>`<td>${evaluate(name,a,b)}</td>`).join('');
  logicBody.append(row);
}
logicInfo.addEventListener('click',()=>{if(!logicDialog.open)logicDialog.showModal();});
$('logic-close').addEventListener('click',()=>logicDialog.close());
logicDialog.addEventListener('close',()=>logicInfo.focus({preventScroll:true}));
