// A sheet of a workbook, laid out as in Excel: the letters and row numbers, the frozen columns and rows, its
// number formats. Only the rows in view are drawn: the Summary has 1,400 of them.
import {h} from './view.mjs';

const tall=26, numbered=44;
export const format=(value,look)=>{
  if(typeof value!=='number') return value;
  if(!look) return Number.isInteger(value) ? String(value) : String(Number(value.toPrecision(Math.max(8,String(Math.trunc(Math.abs(value))).length))));
  const [percent,digits,suffix,groups,dash]=look;
  if(dash && value===0) return '-';
  return (percent ? value*100 : value).toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits,useGrouping:!!groups})+(percent ? '%' : suffix || '');
};
const quarter=/^[1-4]Q\d\d/;

/** The lists of insurers on a long sheet: [row, title, heading above it]. A name that comes back in list after list is an insurer's. */
export function partsOf(sheet) {
  const text=row=>{const value=sheet.rows[row-1]?.[0]?.[0];return typeof value==='string' ? value.trim() : '';};
  const general=title=>/^(?:weighted|qoq|bps|growth qoq$|growth yoy$)/i.test(title), times=new Map(), parts=[];
  for(let row=sheet.top+1;row<=sheet.rows.length;row++) if(text(row) && !general(text(row))) times.set(text(row),(times.get(text(row)) ?? 0)+1);
  // (A title stands there twice at most: for the growth over a year and over a quarter.)
  const isName=title=>times.get(title)>2, heading=/指标$|^growth .* of |^mix ratios|^core tier 1 capital \(/i;
  let main='', group='';
  for(let row=sheet.top+1;row<sheet.rows.length;row++) {
    const title=text(row), next=text(row+1);
    if(heading.test(title)) group=title;
    if(!title || isName(title) || !isName(next) || isName(text(row-1))) continue;
    if(!general(title)) main=title.replace(/^Market risk – (?!total)/,'').replace(/^./,first=>first.toUpperCase())+(/^growth (?:yoy|qoq)/i.exec(group)?.[0].replace(/^growth/i,', growth') ?? '');
    parts.push([row,general(title) ? `${main.replace(/, growth .*$/,'')} · ${title}` : main,group]);
  }
  return parts;
}

const wideAs=text=>[...text].reduce((sum,c)=>sum+(c>'\u2e7f' ? 14 : 7.2),16);
const place=name=>Number(name.slice(2,4))*4+Number(name[0]);

/**
 * {node, start(row, col), go(row), position()}. `older`: also the columns that are hidden in the workbook.
 * On a phone the frozen columns become one, and the letters and row numbers are left out.
 */
export function grid(sheet,looks,{older,caption}) {
  const small=innerWidth<=520, room=small ? 170 : Math.min(400,Math.round(innerWidth*.42)), heads=sheet.rows.slice(0,sheet.top), before=small ? 0 : numbered;
  const shown=sheet.cols.map((col,i)=>({...col,i})).filter(col=>older || !col.old), fixed=shown.filter(col=>col.i<sheet.left), rest=shown.filter(col=>col.i>=sheet.left);
  const valueAt=(line,col)=>line ? line[0][col.i] ?? null : null, lookAt=(line,col)=>looks[line[1][col.i]], headOf=col=>heads.map(line=>valueAt(line,col)).find(value=>quarter.test(value ?? ''));
  const textOf=(line,col)=>{const value=valueAt(line,col);return value===null ? '' : String(format(value,lookAt(line,col)[0]));};
  // A column of figures is as wide as its longest one: a figure that is cut off reads as another figure.
  const longest=col=>sheet.rows.reduce((most,line)=>{const length=textOf(line,col).length;return typeof valueAt(line,col)==='number' || length<=14 ? Math.max(most,length) : most;},0);
  for(const col of rest) col.px=Math.round(Math.max(small ? 84 : Math.min(col.w*7.6,120),84,longest(col)*7.8+20));
  let frozen=fixed;
  const named=fixed.length ? fixed.reduce((a,b)=>b.w>a.w ? b : a) : null;
  if(small && named) frozen=[{i:-1,c:'',px:room}];
  else if(named) {
    // The column of the names is as wide as they need, within reason. Longer names take a second line.
    const codes=col=>Math.max(0,...sheet.rows.map(line=>{const text=textOf(line,col);return text.length<=6 && !/[\u2e80-\uffff]/.test(text) ? wideAs(text)+2 : 0;}));
    for(const col of fixed) col.px=Math.round(Math.min(Math.max(col.w*7.6,36,col===named ? 0 : codes(col)),room));
    const others=fixed.reduce((sum,col)=>sum+(col===named ? 0 : col.px),0);
    named.px=Math.max(90,Math.round(Math.min(room-others,Math.max(named.px,...sheet.rows.map(line=>typeof valueAt(line,named)==='string' ? wideAs(valueAt(line,named)) : 0)))));
  }
  let edge=before;
  for(const col of frozen) {col.left=edge;edge+=col.px;}
  const cols=[...frozen,...rest], name=small && named ? frozen[0] : named;
  /** The cells of a row: [{col, text, value, bold, span, px}]. As in Excel, a text runs on over the empty cells to its right, but not out of the frozen columns. */
  const cellsOf=line=>{
    const out=[];
    for(let i=0;i<cols.length;i++) {
      const col=cols[i], own={col,span:1,px:col.px};
      if(col.i<0) {const filled=fixed.filter(part=>valueAt(line,part)!==null);own.value=own.text=filled.map(part=>textOf(line,part)).join(' ');own.bold=filled.some(part=>lookAt(line,part)[1]);}
      else {
        own.value=valueAt(line,col);own.text=textOf(line,col);own.bold=own.value!==null && lookAt(line,col)[1];
        if(typeof own.value==='string') for(const need=wideAs(own.text);own.px<need && cols[i+own.span] && valueAt(line,cols[i+own.span])===null && (cols[i+own.span].left===undefined)===(col.left===undefined);own.span++) own.px+=cols[i+own.span].px;
      }
      own.last=cols[i+own.span-1];out.push(own);i+=own.span-1;
    }
    return out;
  };
  // Only a name takes more lines, not the short codes before it.
  const linesOf=({col,value,text,px,span})=>col.left===undefined || typeof value!=='string' || col!==name && span===1 ? 1 : Math.max(1,Math.ceil((wideAs(text)-16)*1.12/(px-16)));
  const draw1=(own,top)=>{
    const {col,value,text,bold,span,px,last}=own, stay=col.left!==undefined, wrap=top===undefined && linesOf(own)>1, title=quarter.test(text) && top!==undefined, label=top===undefined && typeof value==='string' && text && col===name;
    const right=typeof value==='number' || quarter.test(text) || /^(?:-+|n\.?\/?a\.?|#.*)$/i.test(text);
    return h(title || label ? 'th' : 'td',{scope:title ? 'col' : label ? 'row' : null,colspan:span>1 ? span : null,class:[right && !(stay && small) && 'n',bold && 'b',wrap && 'wrap',stay && 'stay',stay && last===frozen.at(-1) && 'edge'].filter(Boolean).join(' ') || null,
      title:typeof value==='string' && !wrap && wideAs(text)>px ? text : null,style:{...(stay && {left:`${col.left}px`}),...(top!==undefined && {top:`${top}px`})}},text);
  };
  const rowNo=(n,top)=>!small && h('td',{class:'no stay',style:{left:0,...(top!==undefined && {top:`${top}px`})}},n);
  // Where each row starts: names of several lines make it higher.
  const count=sheet.rows.length-sheet.top, tops=[0];
  for(let k=0;k<count;k++) {const line=sheet.rows[sheet.top+k], lines=line && frozen.length ? Math.max(1,...cellsOf(line).map(linesOf)) : 1;tops.push(tops[k]+(lines>1 ? lines*17+10 : tall));}
  const rowAt=y=>{let low=0, high=Math.max(0,count-1);while(low<high) {const mid=(low+high+1)>>1;if(tops[mid]<=y) low=mid;else high=mid-1;}return low;};
  const gap=()=>h('tr',{class:'gap','aria-hidden':'true'},h('td',{colspan:cols.length+1})), above=gap(), below=gap(), body=h('tbody');
  // Rows that are still near the view are kept as they are: making a row anew is the slow part.
  let from=0, to=0, rows=new Map(), marked=0;
  const draw=()=>{
    const first=rowAt(box.scrollTop), last=Math.min(count,rowAt(box.scrollTop+(box.clientHeight || 700))+2);
    if(to && first>=from && last<=to) return;
    from=Math.max(0,first-14);to=Math.min(count,last+14);above.firstChild.style.height=`${tops[from]}px`;below.firstChild.style.height=`${tops[count]-tops[to]}px`;
    const before=rows;
    rows=new Map();
    for(let k=from;k<to;k++) {const n=sheet.top+k+1;rows.set(n,before.get(n) ?? h('tr',{class:n===marked && 'found','aria-rowindex':n,style:{height:`${tops[k+1]-tops[k]}px`}},rowNo(n),cellsOf(sheet.rows[n-1]).map(own=>draw1(own))));}
    for(const [n,row] of before) if(!rows.has(n)) row.remove();
    if(above.parentNode!==body) body.append(above,below);
    let next=above.nextSibling;
    for(const row of rows.values()) if(row===next) next=next.nextSibling;else body.insertBefore(row,next);
  };
  const width=before+cols.reduce((sum,col)=>sum+col.px,0);
  const box=h('div',{class:'grid',tabindex:0,role:'region','aria-label':caption,onscroll:()=>draw()},h('table',{style:{width:`${width}px`},'aria-rowcount':sheet.rows.length},
    h('colgroup',{},!small && h('col',{style:{width:`${numbered}px`}}),cols.map(col=>h('col',{style:{width:`${col.px}px`}}))),
    h('thead',{},!small && h('tr',{},h('td',{class:'no stay',style:{left:0,top:0}}),cols.map(col=>h('td',{class:`no ${col.left===undefined ? '' : 'stay'}`,style:{top:0,...(col.left!==undefined && {left:`${col.left}px`})}},col.c))),
      heads.map((line,i)=>{const top=(i+(small ? 0 : 1))*tall;return h('tr',{},rowNo(i+1,top),cellsOf(line).map(own=>draw1(own,top)));})),body));
  const dated=rest.filter(headOf), newest=dated.length ? dated.reduce((best,col)=>place(headOf(col))>place(headOf(best)) ? col : best) : null;
  const toRow=row=>{box.scrollTop=tops[Math.min(Math.max(row-sheet.top-1,0),count)];draw();}, leftOf=col=>rest.slice(0,rest.indexOf(col)).reduce((sum,own)=>sum+own.px,0);
  draw();
  if(globalThis.ResizeObserver) new ResizeObserver(()=>draw()).observe(box);
  return {node:box,
    /** Opens at a row, with the newest quarter in view, or at the column it was left at. */
    start(row=sheet.top+1,at) {
      toRow(row);
      const back=rest.find(col=>col.c===at);
      if(back) box.scrollLeft=leftOf(back);
      else if(newest) box.scrollLeft=Math.max(0,edge+leftOf(newest)+newest.px-box.clientWidth+24);
    },
    /** Brings a row to the top. */
    go(row) {rows.get(marked)?.classList.remove('found');marked=row;toRow(row);rows.get(row)?.classList.add('found');},
    /** The first row in view, and the first column unless the newest quarter is in view: [row, column]. */
    position:()=>[sheet.top+1+rowAt(box.scrollTop+1),newest && edge+leftOf(newest)+newest.px<=box.scrollLeft+box.clientWidth+1 && edge+leftOf(newest)>=box.scrollLeft+edge ? undefined : rest.find(col=>leftOf(col)+col.px/2>box.scrollLeft)?.c]};
}
