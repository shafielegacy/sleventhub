// QR Code Model 2, version 2-L, byte mode, mask 0. Tickets contain 24 ASCII hex digits.
function ticketMatrix(ticket) {
  if (!/^[0-9a-f]{24}$/.test(ticket)) throw new Error('Kod tiket tidak sah.');
  const size = 25;
  const matrix = Array.from({length:size}, () => Array(size).fill(null));
  const put = (x,y,value) => {
    if (x >= 0 && y >= 0 && x < size && y < size) matrix[y][x] = Boolean(value);
  };
  for (const [cx,cy] of [[3,3],[21,3],[3,21]]) {
    for (let dy=-4; dy<=4; dy++) for (let dx=-4; dx<=4; dx++) {
      const distance = Math.max(Math.abs(dx),Math.abs(dy));
      put(cx+dx,cy+dy,distance !== 2 && distance !== 4);
    }
  }
  for (let offset=8; offset<17; offset++) {
    put(offset,6,offset%2===0);
    put(6,offset,offset%2===0);
  }
  for (let dy=-2; dy<=2; dy++) for (let dx=-2; dx<=2; dx++) {
    put(18+dx,18+dy,Math.max(Math.abs(dx),Math.abs(dy)) !== 1);
  }
  const format = i => (0x77c4 >>> i)&1;
  for (let i=0; i<6; i++) put(8,i,format(i));
  put(8,7,format(6));
  put(8,8,format(7));
  put(7,8,format(8));
  for (let i=9; i<15; i++) put(14-i,8,format(i));
  for (let i=0; i<8; i++) put(size-1-i,8,format(i));
  for (let i=8; i<15; i++) put(8,size-15+i,format(i));
  put(8,size-8,1);
  const bits = [];
  const append = (num,count) => {
    for (let i=count-1; i>=0; i--) bits.push((num >>> i)&1);
  };
  append(4,4);
  append(ticket.length,8);
  for (const char of ticket) append(char.charCodeAt(0),8);
  append(0,4);
  const bytes = [];
  for (let i=0; i<bits.length; i+=8) bytes.push(parseInt(bits.slice(i,i+8).join(''),2));
  for (let i=0; bytes.length<34; i++) bytes.push(i%2 ? 0x11 : 0xec);
  function multiply(x,y) {
    let value=0;
    for (let i=7; i>=0; i--) {
      value = (value<<1) ^ ((value>>>7)*0x11d) ^ (((y>>>i)&1)*x);
    }
    return value;
  }
  const divisor = Array(10).fill(0);
  divisor[9] = 1;
  for (let i=0, root=1; i<10; i++,root=multiply(root,2)) {
    for (let j=0; j<10; j++) divisor[j]=multiply(divisor[j],root) ^ (divisor[j+1] || 0);
  }
  const remainder = Array(10).fill(0);
  for (const byte of bytes) {
    const factor = byte ^ remainder.shift();
    remainder.push(0);
    for (let j=0; j<10; j++) remainder[j] ^= multiply(divisor[j],factor);
  }
  bits.length = 0;
  for (const byte of bytes.concat(remainder)) append(byte,8);
  let position=0;
  for (let right=24; right>0; right-=2) {
    if (right===6) right=5;
    for (let step=0; step<size; step++) {
      const y = ((right+1)&2)===0 ? size-1-step : step;
      for (let x=right; x>right-2; x--) {
        if (matrix[y][x]===null) put(x,y,(bits[position++] || 0) ^ ((x+y)%2===0));
      }
    }
  }
  return matrix;
}
if (typeof module !== 'undefined') module.exports = ticketMatrix;
