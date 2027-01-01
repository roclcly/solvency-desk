// What lies behind the glass: every insurer's comprehensive solvency ratio, a line each. On the start page the
// line nearest the pointer lights up and says whose it is. The water stands as high as the middle one of them.
const place=quarter=>Number(quarter.slice(2,4))*4+Number(quarter[0]);

/** A smooth path through the points that never swings above or below them: [[x, y]] → commands for a canvas. */
export function curve(points) {
  const n=points.length, slope=[], tangent=[];
  for(let i=0;i<n-1;i++) slope.push((points[i+1][1]-points[i][1])/(points[i+1][0]-points[i][0]));
  for(let i=0;i<n;i++) {const a=slope[i-1], b=slope[i];tangent.push(a===undefined ? b ?? 0 : b===undefined ? a : a*b<=0 ? 0 : 2*a*b/(a+b));}
  return points.slice(1).map(([x,y],i)=>{const [x0,y0]=points[i], third=(x-x0)/3;return [x0+third,y0+tangent[i]*third,x-third,y-tangent[i+1]*third,x,y];});
}

/** {show(id), near(x, y), place()}. `series`: {insurer: {quarter: ratio}}; `tip(line)` hears which line is lit, and where its point is. */
export function field(canvas,{series,quarters,tip}) {
  const pen=canvas.getContext?.('2d'), dates=quarters.filter(quarter=>Object.values(series).filter(own=>quarter in own).length>=5);
  if(!pen || dates.length<2) return {show() {},near:()=>null,place() {}};
  const first=place(dates[0]), last=place(dates.at(-1)), calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const values=Object.values(series).flatMap(own=>dates.map(quarter=>own[quarter]).filter(value=>value>0)), top=Math.log(Math.max(...values)*1.04), low=Math.log(Math.min(1,...values));
  const middle=dates.map(quarter=>{const all=Object.values(series).map(own=>own[quarter]).filter(value=>value>0).sort((a,b)=>a-b);return [quarter,(all[(all.length-1)>>1]+all[all.length>>1])/2];});
  let area={x:0,y:0,w:1,h:1}, plain=false, water=[], lines=[], lit=null, at=null, glow=0, drawn=calm ? 1 : 0, frame=0, before=0, width=0, height=0;
  const X=quarter=>area.x+(place(quarter)-first)/(last-first)*area.w, Y=value=>area.y+(top-Math.log(value))/(top-low)*area.h;
  const build=()=>{
    lines=Object.entries(series).map(([id,own])=>{
      const points=dates.filter(quarter=>own[quarter]>0).map(quarter=>({quarter,value:own[quarter],x:X(quarter),y:Y(own[quarter])})), path=new Path2D();
      // A quarter without a figure is a gap, not a line across it.
      let run=[];
      const close=()=>{if(run.length>1) {path.moveTo(run[0].x,run[0].y);for(const part of curve(run.map(({x,y})=>[x,y]))) path.bezierCurveTo(...part);}run=[];};
      for(const point of points) {if(run.length && place(point.quarter)-place(run.at(-1).quarter)>1) close();run.push(point);}
      close();
      return {id,points,path};
    }).filter(line=>line.points.length);
    // Left of the first quarter and right of the last one the water only runs out to the edges of the page.
    const level=middle.map(([quarter,value])=>[X(quarter),Y(value)]), [[x0,y0]]=level, [x1,y1]=level.at(-1), deep=area.y+area.h;
    water=[...(x0>60 ? [[-10,deep+6],[x0*.45,deep-4]] : [[-10,y0]]),...level,[Math.max(width+10,x1+20),y1+6]];
  };
  /** The surface, or the same shape further down. */
  const surface=(path,down)=>{const points=water.map(([x,y])=>[x,y+down]);path.moveTo(...points[0]);for(const part of curve(points)) path.bezierCurveTo(...part);return path;};
  const draw=()=>{
    // Nothing has its place yet.
    if(!water.length) return;
    pen.clearRect(0,0,width,height);
    const body=surface(new Path2D(),0), depth=pen.createLinearGradient(0,Math.min(...water.map(([,y])=>y)),0,height);
    body.lineTo(width+10,height);body.lineTo(-10,height);body.closePath();
    depth.addColorStop(0,'rgba(70,176,152,.20)');depth.addColorStop(.35,'rgba(28,138,122,.44)');depth.addColorStop(.75,'rgba(10,92,92,.62)');depth.addColorStop(1,'rgba(10,80,84,.5)');
    pen.fillStyle=depth;pen.fill(body);
    // Lines of depth under the surface, further apart the deeper they are.
    pen.lineWidth=1.25;
    for(let n=0;n<14;n++) {pen.strokeStyle=`rgba(255,255,255,${n ? .34-.014*n : .75})`;pen.stroke(surface(new Path2D(),n*(16+n*2.4)));}
    if(plain) return;
    pen.save();pen.beginPath();pen.rect(0,0,area.x+area.w*drawn+(drawn===1 ? 400 : 0),height);pen.clip();
    pen.lineWidth=1;pen.strokeStyle='rgba(11,52,54,.09)';pen.beginPath();
    for(const quarter of dates) {const x=Math.round(X(quarter))+.5;pen.moveTo(x,0);pen.lineTo(x,height);}
    pen.stroke();
    for(const {id,path,points} of lines) if(id!==lit) {
      const end=points.at(-1);
      pen.globalAlpha=1-.62*glow;pen.strokeStyle=points.at(-1).value>=2 ? '#0a6f5d' : '#123f47';pen.lineWidth=1.5;pen.stroke(path);
      pen.fillStyle=pen.strokeStyle;pen.beginPath();pen.arc(end.x,end.y,2.4,0,7);pen.fill();
    }
    pen.globalAlpha=1;
    const own=lines.find(line=>line.id===lit);
    if(own) {const end=own.at ?? own.points.at(-1);pen.strokeStyle=pen.fillStyle='#d4480c';pen.lineWidth=1.5+1.7*glow;pen.lineCap='round';pen.stroke(own.path);pen.beginPath();pen.arc(end.x,end.y,3+3*glow,0,7);pen.fill();}
    pen.restore();
  };
  // Runs only while something changes: a page that is left alone draws nothing.
  const step=now=>{
    const passed=Math.min(50,now-before);before=now;frame=0;
    if(drawn<1) drawn=Math.min(1,drawn+Math.max(.006,(1.02-drawn)*passed/380));
    glow=lit ? Math.min(1,glow+passed/160) : Math.max(0,glow-passed/160);
    draw();
    if(drawn<1 || (lit ? glow<1 : glow>0)) {frame=requestAnimationFrame(step);}
  };
  const wake=()=>{if(calm) {glow=lit ? 1 : 0;draw();} else if(!frame) {before=performance.now();frame=requestAnimationFrame(step);}};
  const show=(id,point)=>{
    const own=lines.find(line=>line.id===id);
    if(own) {own.at=point ?? own.points.at(-1);at=own.at.quarter;}
    if((own?.id ?? null)!==lit) {if(lit===null || !own) glow=own ? 0 : glow;lit=own?.id ?? null;}
    tip(own ? {id,...own.at} : null);wake();
  };
  return {show,
    /** Lights the line nearest to a place, if one is near: its insurer. */
    near(x,y) {
      if(x<area.x-20 || x>area.x+area.w+40) {if(lit) show(null);return null;}
      let best=null;
      for(const {id,points} of lines) {
        const at=points.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x) ? b : a), next=points[points.indexOf(at)+(x>at.x ? 1 : -1)];
        const there=next && Math.abs(x-at.x)<=Math.abs(next.x-at.x) ? at.y+(next.y-at.y)*(x-at.x)/(next.x-at.x) : at.y, far=Math.hypot(there-y,Math.max(0,Math.abs(x-at.x)-60));
        if(!best || far<best.far) best={id,at,far};
      }
      if(!best || best.far>(lit ? 46 : 30)) {if(lit) show(null);return null;}
      show(best.id,best.at);return best.id;
    },
    /** Fits the picture to the page: `box` is where the lines go. `bare`: the water alone. */
    place(box,bare=false) {
      const fine=Math.min(2,devicePixelRatio || 1);
      width=canvas.clientWidth;height=canvas.clientHeight;
      if(!width || !height) return;
      canvas.width=Math.round(width*fine);canvas.height=Math.round(height*fine);pen.setTransform(fine,0,0,fine,0,0);
      area=box;plain=bare;build();
      // A line that was lit stays lit at the same quarter.
      const was=lit && at, own=was && lines.find(line=>line.id===lit);
      if(own) show(lit,own.points.find(point=>point.quarter===was));
      draw();wake();
    }};
}
