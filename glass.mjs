// The glass of the public page: panels that bend what lies behind their edges, a choice that flows from one
// button to the next, cards that lean toward the pointer. All of it is decoration: without it the page is whole.
const calm=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
const svg=(tag,attributes)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);return node;};
// Only Chromium draws an SVG filter on what is behind an element; elsewhere the style sheet's blur stays.
const bends=!!globalThis.navigator?.userAgentData?.brands?.some(({brand})=>brand==='Chromium') && !globalThis.matchMedia?.('(prefers-reduced-transparency: reduce)').matches;

/** How far each point of a rounded pane of glass shifts what is seen through it, as a picture: red is across, green is down. */
function bend(width,height,radius,edge) {
  const scale=Math.min(1,480/Math.max(width,height)), w=Math.max(2,Math.round(width*scale)), h=Math.max(2,Math.round(height*scale));
  const canvas=document.createElement('canvas'), pen=canvas.getContext('2d');
  if(!pen) return null;
  canvas.width=w;canvas.height=h;
  const picture=pen.createImageData(w,h), r=Math.min(radius,width/2,height/2);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const x=(i+.5)/scale-width/2, y=(j+.5)/scale-height/2, qx=Math.abs(x)-width/2+r, qy=Math.abs(y)-height/2+r;
    const corner=Math.hypot(Math.max(qx,0),Math.max(qy,0)), inside=r-corner-Math.min(Math.max(qx,qy),0), near=Math.min(1,Math.max(0,1-inside/edge)), pull=near*near*near;
    const [nx,ny]=qx>0 && qy>0 ? [qx/(corner || 1),qy/(corner || 1)] : qx>qy ? [1,0] : [0,1], at=(j*w+i)*4;
    picture.data[at]=128-127*nx*Math.sign(x)*pull;picture.data[at+1]=128-127*ny*Math.sign(y)*pull;picture.data[at+2]=128;picture.data[at+3]=255;
  }
  pen.putImageData(picture,0,0);
  return canvas.toDataURL();
}
let shelf, count=0;
const panes=new Map();
/** Makes an element a lens. `edge`: how wide the bent rim is; `pull`: how far it bends; `blur`: how frosted it is. */
export function lens(node,{edge=22,pull=34,blur=5}={}) {
  if(!bends || !globalThis.ResizeObserver) return node;
  let timer, size='';
  const make=()=>{
    for(const [own,filter] of panes) if(!own.isConnected) {filter.remove();panes.delete(own);}
    const width=node.offsetWidth, height=node.offsetHeight;
    if(!node.isConnected || !width || !height || size===`${width} ${height}`) return;
    size=`${width} ${height}`;
    const map=bend(width,height,parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0,edge);
    if(!map) return;
    if(!shelf) {shelf=svg('svg',{width:0,height:0,class:'shelf','aria-hidden':'true'});document.body.append(shelf);}
    const id=`lens-${++count}`, filter=svg('filter',{id,filterUnits:'userSpaceOnUse',x:0,y:0,width,height,'color-interpolation-filters':'sRGB'});
    filter.append(svg('feImage',{href:map,x:0,y:0,width,height,preserveAspectRatio:'none',result:'map'}),
      svg('feGaussianBlur',{in:'SourceGraphic',stdDeviation:blur,result:'soft'}),svg('feDisplacementMap',{in:'soft',in2:'map',scale:pull*2,xChannelSelector:'R',yChannelSelector:'G'}));
    shelf.append(filter);panes.get(node)?.remove();panes.set(node,filter);
    node.style.backdropFilter=`url(#${id}) saturate(1.5)`;
  };
  new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(make,size ? 140 : 0);}).observe(node);
  return node;
}

const places={};
/** The marked button of a row carries a drop of glass. After a change it flows there from where it was. */
export function drop(row,key) {
  const chosen=row.querySelector('[aria-current=page],[aria-pressed=true]');
  if(!chosen) return;
  const glass=document.createElement('span'), at=chosen.getBoundingClientRect(), from=row.getBoundingClientRect(), now={x:at.left-from.left,y:at.top-from.top,w:at.width,h:at.height}, was=places[key];
  glass.className='drop-glass';glass.setAttribute('aria-hidden','true');chosen.prepend(glass);places[key]=now;
  if(!was || !now.w || calm() || !glass.animate || (Math.abs(was.x-now.x)<1 && Math.abs(was.y-now.y)<1)) return;
  const dx=was.x-now.x, dy=was.y-now.y;
  glass.animate([{transform:`translate(${dx}px,${dy}px) scale(${was.w/now.w},1)`},{transform:`translate(${dx*.4}px,${dy*.4}px) scale(${Math.max(1,was.w/now.w)*1.18},.86)`,offset:.4},{transform:'translate(0,0) scale(.97,1.04)',offset:.8},{transform:'none'}],{duration:460,easing:'cubic-bezier(.3,.7,.2,1)'});
}

/** A card that leans toward the pointer, with a sheen that follows it. */
export function lean(card) {
  const set=(x,y,on)=>{card.style.setProperty('--lean-x',`${(.5-y)*5}deg`);card.style.setProperty('--lean-y',`${(x-.5)*6}deg`);card.style.setProperty('--sheen',`${x*100}%`);card.classList.toggle('lit',on);};
  card.addEventListener('pointermove',event=>{if(event.pointerType!=='mouse' || calm()) return;const box=card.getBoundingClientRect();set((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height,true);});
  card.addEventListener('pointerleave',()=>set(.5,.5,false));
  return card;
}

/** The parts of a page come up one after the other, once, when someone goes to it. */
export function arrive(parts) {
  if(calm()) return;
  parts.forEach((part,i)=>part.animate?.([{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:520,delay:i*55,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}));
}
