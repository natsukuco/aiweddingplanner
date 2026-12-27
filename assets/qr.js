/* QR encoder carried over from the first planner. Byte mode, level M, versions 1 to 10. */
window.QRGEN=(function(){
  const EXP=new Array(512),LOG=new Array(256);
  (function(){let x=1;for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&0x100)x^=0x11d;}for(let i=255;i<512;i++)EXP[i]=EXP[i-255];})();
  const gmul=(a,b)=>(a===0||b===0)?0:EXP[LOG[a]+LOG[b]];
  function rsGenPoly(deg){let r=[1];for(let i=0;i<deg;i++){const n=new Array(r.length+1).fill(0);for(let j=0;j<r.length;j++){n[j]^=gmul(r[j],EXP[i]);n[j+1]^=r[j];}r=n;}return r;}
  function rsEC(data,ecLen){const gen=rsGenPoly(ecLen).slice().reverse();const res=new Array(ecLen).fill(0);for(let i=0;i<data.length;i++){const f=data[i]^res[0];res.shift();res.push(0);if(f!==0)for(let j=0;j<ecLen;j++)res[j]^=gmul(gen[j+1],f);}return res;}
  const BM={1:[10,1,16,0,0],2:[16,1,28,0,0],3:[26,1,44,0,0],4:[18,2,32,0,0],5:[24,2,43,0,0],6:[16,4,27,0,0],7:[18,4,31,0,0],8:[22,2,38,2,39],9:[22,3,36,2,37],10:[26,4,43,1,44]};
  const ALIGN={1:[],2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34],7:[6,22,38],8:[6,24,42],9:[6,26,46],10:[6,28,50]};
  const dataCw=v=>{const b=BM[v];return b[1]*b[2]+b[3]*b[4];};
  const gb=(x,i)=>(x>>>i)&1;
  function encodeBytes(text,ver){
    const bytes=Array.from(new TextEncoder().encode(text));
    const cap=dataCw(ver)*8,cci=ver<10?8:16,need=4+cci+8*bytes.length;
    if(need>cap)return null;
    const bits=[];const push=(val,len)=>{for(let i=len-1;i>=0;i--)bits.push((val>>>i)&1);};
    push(0b0100,4);push(bytes.length,cci);for(const b of bytes)push(b,8);
    push(0,Math.min(4,cap-bits.length));
    while(bits.length%8!==0)bits.push(0);
    const pads=[0xEC,0x11];let p=0;while(bits.length<cap){push(pads[p%2],8);p++;}
    const cw=[];for(let i=0;i<bits.length;i+=8){let v=0;for(let j=0;j<8;j++)v=(v<<1)|bits[i+j];cw.push(v);}
    return cw;
  }
  function interleave(cw,ver){
    const b=BM[ver],ecLen=b[0],g1n=b[1],g1d=b[2],g2n=b[3],g2d=b[4],blocks=[];let idx=0;
    for(let i=0;i<g1n;i++){const d=cw.slice(idx,idx+g1d);idx+=g1d;blocks.push({d,ec:rsEC(d,ecLen)});}
    for(let i=0;i<g2n;i++){const d=cw.slice(idx,idx+g2d);idx+=g2d;blocks.push({d,ec:rsEC(d,ecLen)});}
    const out=[],maxD=Math.max(g1d,g2d);
    for(let i=0;i<maxD;i++)for(const bl of blocks)if(i<bl.d.length)out.push(bl.d[i]);
    for(let i=0;i<ecLen;i++)for(const bl of blocks)out.push(bl.ec[i]);
    return out;
  }
  function buildMatrix(ver,codewords,mask){
    const size=ver*4+17;
    const mod=Array.from({length:size},()=>new Array(size).fill(false));
    const fn=Array.from({length:size},()=>new Array(size).fill(false));
    const set=(x,y,v)=>{mod[y][x]=v;fn[y][x]=true;};
    const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy;if(x<0||x>=size||y<0||y>=size)continue;const d=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,d!==2&&d!==4);}};
    finder(3,3);finder(size-4,3);finder(3,size-4);
    for(let i=0;i<size;i++){if(!fn[6][i])set(i,6,i%2===0);if(!fn[i][6])set(6,i,i%2===0);}
    const pos=ALIGN[ver],last=pos.length-1;
    for(let a=0;a<pos.length;a++)for(let bb=0;bb<pos.length;bb++){if((a===0&&bb===0)||(a===0&&bb===last)||(a===last&&bb===0))continue;const cx=pos[a],cy=pos[bb];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
    set(8,size-8,true);
    for(let i=0;i<=8;i++){if(!fn[i][8])set(8,i,false);if(!fn[8][i])set(i,8,false);}
    for(let i=0;i<8;i++){if(!fn[8][size-1-i])set(size-1-i,8,false);}
    for(let i=0;i<8;i++){if(!fn[size-1-i][8])set(8,size-1-i,false);}
    if(ver>=7){for(let i=0;i<18;i++){const a=size-11+i%3,bb=Math.floor(i/3);if(!fn[bb][a])set(a,bb,false);if(!fn[a][bb])set(bb,a,false);}}
    let bi=0;const totalBits=codewords.length*8;
    for(let right=size-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){const x=right-j;const up=((right+1)&2)===0;const y=up?size-1-vert:vert;if(!fn[y][x]&&bi<totalBits){mod[y][x]=gb(codewords[bi>>3],7-(bi&7))!==0;bi++;}}}
    const mfn=(m,x,y)=>{switch(m){case 0:return (x+y)%2===0;case 1:return y%2===0;case 2:return x%3===0;case 3:return (x+y)%3===0;case 4:return (Math.floor(x/3)+Math.floor(y/2))%2===0;case 5:return ((x*y)%2)+((x*y)%3)===0;case 6:return (((x*y)%2)+((x*y)%3))%2===0;default:return (((x+y)%2)+((x*y)%3))%2===0;}};
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!fn[y][x]&&mfn(mask,x,y))mod[y][x]=!mod[y][x];
    const fdata=(0<<3)|mask;let rem=fdata;for(let i=0;i<10;i++)rem=(rem<<1)^(((rem>>9)&1)*0x537);
    const fbits=(((fdata<<10)|rem)^0x5412)&0x7fff;
    for(let i=0;i<=5;i++)set(8,i,!!gb(fbits,i));
    set(8,7,!!gb(fbits,6));set(8,8,!!gb(fbits,7));set(7,8,!!gb(fbits,8));
    for(let i=9;i<15;i++)set(14-i,8,!!gb(fbits,i));
    for(let i=0;i<8;i++)set(size-1-i,8,!!gb(fbits,i));
    for(let i=8;i<15;i++)set(8,size-15+i,!!gb(fbits,i));
    set(8,size-8,true);
    if(ver>=7){let vr=ver;for(let i=0;i<12;i++)vr=(vr<<1)^(((vr>>11)&1)*0x1f25);const vbits=((ver<<12)|vr);for(let i=0;i<18;i++){const bit=!!gb(vbits,i);const a=size-11+i%3,bb=Math.floor(i/3);set(a,bb,bit);set(bb,a,bit);}}
    return {size,mod};
  }
  function penalty(size,mod){
    let p=0;
    const run=(get)=>{let s=0;for(let a=0;a<size;a++){let c=get(a,0),len=1;for(let b=1;b<size;b++){const v=get(a,b);if(v===c)len++;else{if(len>=5)s+=len-2;c=v;len=1;}}if(len>=5)s+=len-2;}return s;};
    p+=run((a,b)=>mod[a][b]);p+=run((a,b)=>mod[b][a]);
    for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const v=mod[y][x];if(v===mod[y][x+1]&&v===mod[y+1][x]&&v===mod[y+1][x+1])p+=3;}
    const pat1=[true,false,true,true,true,false,true,false,false,false,false];
    const pat2=[false,false,false,false,true,false,true,true,true,false,true];
    const chk=(get)=>{let s=0;for(let a=0;a<size;a++)for(let b=0;b<=size-11;b++){let m1=true,m2=true;for(let k=0;k<11;k++){const v=get(a,b+k);if(v!==pat1[k])m1=false;if(v!==pat2[k])m2=false;}if(m1)s+=40;if(m2)s+=40;}return s;};
    p+=chk((a,b)=>mod[a][b]);p+=chk((a,b)=>mod[b][a]);
    let dark=0;for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(mod[y][x])dark++;
    p+=Math.floor(Math.abs(dark*100/(size*size)-50)/5)*10;
    return p;
  }
  return function makeQR(text){
    let ver=0;for(let v=1;v<=10;v++){if(encodeBytes(text,v)){ver=v;break;}}
    if(!ver)throw new Error('QR: text too long');
    const codewords=interleave(encodeBytes(text,ver),ver);
    let best=null;
    for(let m=0;m<8;m++){const r=buildMatrix(ver,codewords,m);const pen=penalty(r.size,r.mod);if(!best||pen<best.pen)best={size:r.size,mod:r.mod,mask:m,pen};}
    return {size:best.size,mod:best.mod,version:ver,mask:best.mask};
  };
})();
