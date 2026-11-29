export const GATES = Object.freeze(['AND','OR','NAND','NOR','XOR','XNOR']);
export const DIRECTIONS = Object.freeze([[1,0],[0,1],[-1,0],[0,-1]]);
export const ROUND_MS = 60000;
export const REVEAL_MS = 110;
export const PENALTY_MS = 1000;

export function gatesForLevel(level) {
  return GATES.slice(0, Math.max(2, Math.min(6, level)));
}
export function evaluate(gate, a, b) {
  if (![0,1].includes(a) || ![0,1].includes(b)) throw new TypeError('Expected binary inputs');
  switch (gate) {
    case 'AND': return a & b;
    case 'OR': return a | b;
    case 'NAND': return 1 - (a & b);
    case 'NOR': return 1 - (a | b);
    case 'XOR': return a ^ b;
    case 'XNOR': return 1 - (a ^ b);
    default: throw new RangeError('Unknown gate');
  }
}
export function randomBit(random = Math.random) {return Math.floor(random()*2);}
export function randomGate(level, random = Math.random) {
  const gates = gatesForLevel(level); return gates[Math.floor(random()*gates.length)];
}
// Clockwise: east, south, west, north, with two runs of each length.
export function spiral() {
  let x=0,y=0,direction=0,length=1,steps=0,runs=0;
  return {
    current() {return {x,y,direction};},
    next() {
      const [dx,dy]=DIRECTIONS[direction]; x+=dx; y+=dy; steps++;
      if(steps===length){steps=0;direction=(direction+1)%4;if(++runs%2===0)length++;}
      return {x,y,direction};
    }
  };
}
export function formatTime(ms) {
  const cs=Math.max(0,Math.ceil(ms/10));
  return `${String(Math.floor(cs/6000)).padStart(2,'0')}:${String(Math.floor(cs/100)%60).padStart(2,'0')}.${String(cs%100).padStart(2,'0')}`;
}
// ANSI-style symbols, pointing right by default. Rotations are applied by the caller.
export function gateMarkup(gate) {
  const and = gate==='AND'||gate==='NAND';
  const inverted = ['NAND','NOR','XNOR'].includes(gate);
  const xor = gate==='XOR'||gate==='XNOR';
  return `<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M2 14 H${xor?7:10} M2 30 H${xor?7:10}"/>${and?'<path d="M10 8 H19 A14 14 0 0 1 19 36 H10 Z"/>':'<path d="M9 8 Q19 8 25 12 Q31 16 34 22 Q31 28 25 32 Q19 36 9 36 Q19 22 9 8 Z"/>'}${xor?'<path d="M5 8 Q15 22 5 36"/>':''}${inverted?`<circle cx="${and?36:37}" cy="22" r="3"/><path d="M${and?39:40} 22 H42"/>`:`<path d="M${and?33:34} 22 H42"/>`}</svg>`;
}
