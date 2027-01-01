// The figures as tables and charts, shared by the dashboard and the public page.
/** Builds an element. Text always goes in as text, never as markup. */
export function h(tag,attributes={},...children) {
  const node=['svg','path','line','circle','text'].includes(tag) ? document.createElementNS('http://www.w3.org/2000/svg',tag) : document.createElement(tag);
  for(const [key,value] of Object.entries(attributes ?? {})) {
    if(value===undefined || value===null || value===false) continue;
    if(key.startsWith('on')) node.addEventListener(key.slice(2),value);
    else if(key==='style') Object.assign(node.style,value);
    else if(key==='value' || key==='checked') node[key]=value;
    else node.setAttribute(key,value===true ? '' : value);
  }
  node.append(...children.flat(9).filter(child=>child!==null && child!==undefined && child!==false));
  return node;
}
export const button=(label,onclick,kind='',more={})=>h('button',{type:'button',class:`button ${kind}`,onclick,...more},label);

/** `env`: state {names, groups, metrics, reports}, figures, language, view, and t, nameOf, render, toast, act of the page. */
export function figureViews(env) {
const {view,t,nameOf,render,toast,act}=env;
/** What an analyst would look at first: the largest falls and rises of the solvency ratio since last quarter. */
function movesPanel() {
  const data=env.figures.series.comprehensive, last=env.figures.quarters.filter(quarter=>Object.values(data).filter(own=>quarter in own).length>=5).at(-1);
  if(!last) return null;
  const rows=Object.entries(data).map(([id,own])=>({id,now:own[last],change:change(own[last],own[back(last,1)],'percent')})).filter(row=>row.change!==null).sort((a,b)=>a.change-b.change);
  const list=rows.length>8 ? [...rows.slice(0,4),...rows.slice(-4)] : rows;
  return h('section',{class:'panel'},h('h2',{},t('moves',last)),h('table',{},h('thead',{},h('tr',{},h('th',{scope:'col'},t('insurer')),h('th',{class:'n',scope:'col'},last),h('th',{class:'n',scope:'col'},t('change')))),
    h('tbody',{},list.map(row=>h('tr',{},h('td',{},h('button',{type:'button',class:'name','data-id':row.id,onclick:()=>detail(row.id)},nameOf(row.id))),h('td',{class:`n ${row.now<1 ? 'low' : ''}`},shown(row.now,'percent')+'%'),h('td',{class:`n ${row.change<=-.05 ? 'down' : ''}`},changed(row.change,'percent')))))));
}
const metricNow=()=>env.state.metrics.find(metric=>metric.key===view.metric);
const shown=(value,kind)=>typeof value!=='number' ? '–' : kind==='percent' ? (value*100).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:Math.abs(value)<.2 ? 2 : 1}) : value.toLocaleString('en-US',{maximumFractionDigits:Math.abs(value)<100 && kind==='money' ? 1 : 0});
const unitOf=kind=>t(kind==='money' ? 'unitMoney' : kind==='percent' ? 'unitPercent' : 'unitCount');
/** Percentages change by points; amounts by percent, and not at all across a sign or from zero. */
const change=(now,then,kind)=>typeof now!=='number' || typeof then!=='number' ? null : kind==='percent' ? (now-then)*100 : then>0 && now>=0 ? (now/then-1)*100 : null;
const changed=(value,kind)=>value===null ? '–' : Math.abs(value)<.05 ? '0.0'+(kind==='percent' ? ' '+t('points') : '%') : `${value>0 ? '+' : ''}${value.toFixed(1)}${kind==='percent' ? ' '+t('points') : '%'}`;
const place=quarter=>Number(quarter.slice(2))*4+Number(quarter[0])-1;
const back=(quarter,step)=>{const n=place(quarter)-step;return `${n%4+1}Q${String(Math.floor(n/4)).padStart(2,'0')}`;};
function table() {
  const metric=metricNow(), data=env.figures.series[metric.key], every=env.figures.quarters.filter(quarter=>Object.values(data).some(own=>quarter in own));
  const quarters=view.quarters ? every.slice(-view.quarters) : every, last=quarters.at(-1), wanted=view.search.trim().toLowerCase();
  const rows=env.state.groups.flatMap(group=>group.ids.map(id=>{const own=data[id] ?? {};return {id,group:group.key,own,last:own[last],change:change(own[last],own[back(last,1)],metric.kind),year:change(own[last],own[back(last,4)],metric.kind)};}))
    .filter(row=>quarters.some(quarter=>quarter in row.own) && Object.values(env.state.names[row.id]).some(name=>name.toLowerCase().includes(wanted)));
  if(view.sort) {
    const [by,direction]=view.sort, value=row=>(by==='name' ? nameOf(row.id) : by==='change' || by==='year' ? row[by] : row.own[by]) ?? null;
    rows.sort((a,b)=>{const x=value(a), y=value(b);return x===null || y===null ? (x===null)-(y===null) : (typeof x==='string' ? x.localeCompare(y) : x-y)*direction;});
  }
  return {metric,quarters,last,rows};
}
/** What the list of figures is divided into; the last group takes the rest. */
const kinds=[['kindSolvency',['core','comprehensive','actual','coreCapital','minimum']],['kindResults',['premium','profit','assets','netAssets','roe','roa','yield','totalYield','yield3']],['kindBusiness',null]];
function compare() {
  const one=([key,label])=>h('option',{value:key},label), select=(value,options,choose)=>{const node=h('select',{onchange:event=>{choose(event.target.value);render();}},options.map(([key,label])=>Array.isArray(label) ? h('optgroup',{label:key},label.map(one)) : one([key,label])));node.value=String(value);return node;};
  const body=h('div'), fill=()=>{if(env.figures) body.replaceChildren(...compareTable());};
  fill();
  return [
    h('div',{class:'head'},h('div',{},h('h1',{},metricNow()[env.language]),h('p',{},unitOf(metricNow().kind),'. ',t('source'),['core','comprehensive'].includes(view.metric) ? ' '+t('lowNote') : '')),
      h('div',{class:'actions'},button(t('copy'),act(async()=>{await navigator.clipboard.writeText(asText('\t'));toast(t('copied'));}),'',{disabled:!env.figures}),button(t('csv'),()=>{
        const link=h('a',{href:URL.createObjectURL(new Blob(['\ufeff'+asText(',')],{type:'text/csv'})),download:`${view.metric}-${table().last}.csv`});link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1e4);},'',{disabled:!env.figures}))),
    h('section',{class:'panel'},h('div',{class:'controls'},h('label',{},t('metric'),select(view.metric,kinds.map(([name,keys])=>[t(name),env.state.metrics.filter(metric=>keys ? keys.includes(metric.key) : !kinds.some(([,own])=>own?.includes(metric.key))).map(metric=>[metric.key,metric[env.language]])]),value=>{view.metric=value;if(/^\dQ/.test(view.sort?.[0] ?? '')) view.sort=null;})),
      h('label',{},t('show'),select(view.quarters,[...[4,6,9,13].map(n=>[n,t('lastN',n)]),[0,t('all')]],value=>{view.quarters=Number(value);})),
      h('label',{},t('search'),h('input',{type:'search',value:view.search,oninput:event=>{view.search=event.target.value;fill();}})),view.sort && button(t('grouped'),()=>{view.sort=null;render();},'small')),body),
  ];
}
function compareTable() {
  const {metric,quarters,last,rows}=table();
  if(!rows.length) return [h('p',{class:'note'},t('nothingFound'))];
  const values=rows.map(row=>row.last).filter(value=>typeof value==='number'), low=Math.min(0,...values), span=(Math.max(0,...values)-low) || 1, zero=-low/span*100;
  const head=(key,label,number)=>h('th',{class:number && 'n',scope:'col','aria-sort':view.sort?.[0]===key ? view.sort[1]>0 ? 'ascending' : 'descending' : null},
    h('button',{type:'button',onclick:()=>{view.sort=view.sort?.[0]===key ? [key,-view.sort[1]] : [key,key==='name' ? 1 : -1];render();}},label,view.sort?.[0]===key ? view.sort[1]>0 ? ' ▲' : ' ▼' : ''));
  const floor={core:.5,comprehensive:1}[metric.key], body=[];
  let group=null;
  for(const row of rows) {
    if(!view.sort && row.group!==group) {group=row.group;body.push(h('tr',{class:'group'},h('th',{colspan:quarters.length+4,scope:'colgroup'},t(group))));}
    const width=typeof row.last==='number' ? Math.abs(row.last)/span*100 : 0;
    body.push(h('tr',{},h('td',{},h('button',{type:'button',class:'name',onclick:()=>detail(row.id)},nameOf(row.id))),quarters.map(quarter=>h('td',{class:`n ${row.own[quarter]<floor ? 'low' : ''}`},shown(row.own[quarter],metric.kind))),
      h('td',{class:`n ${row.change<=-.05 ? 'down' : ''}`},changed(row.change,metric.kind)),h('td',{class:`n ${row.year<=-.05 ? 'down' : ''}`},changed(row.year,metric.kind)),
      h('td',{class:'bars'},h('div',{class:'track',title:`${nameOf(row.id)} ${last}: ${shown(row.last,metric.kind)} ${unitOf(metric.kind)}`},h('i',{class:row.last<0 && 'minus',style:{left:`${row.last<0 ? zero-width : zero}%`,width:`${width}%`}}),low<0 && h('b',{style:{left:`${zero}%`}})))));
  }
  return [h('div',{class:'scroll compare'},h('table',{},h('thead',{},h('tr',{},head('name',t('insurer')),quarters.map(quarter=>head(quarter,quarter,true)),head('change',t('change'),true),head('year',t('year'),true),h('th',{scope:'col'},t('size',last)))),h('tbody',{},body)))];
}
/** The table as text: full figures, percentages as fractions, so that Excel can go on calculating. */
function asText(by) {
  const {metric,quarters,rows}=table(), quote=value=>by===',' && /[",\n]/.test(value) ? `"${String(value).replace(/"/g,'""')}"` : String(value);
  return [[`${metric[env.language]} (${metric.kind==='percent' ? '1 = 100%' : unitOf(metric.kind)})`,...quarters],...rows.map(row=>[nameOf(row.id),...quarters.map(quarter=>row.own[quarter] ?? '')])].map(row=>row.map(quote).join(by)).join('\r\n');
}
function detail(id) {
  const box=document.getElementById('detail'), own=env.state.metrics.map(metric=>({metric,data:env.figures.series[metric.key][id]})).filter(entry=>entry.data);
  const quarters=env.figures.quarters.filter(quarter=>own.some(entry=>quarter in entry.data)).slice(-6), reports=(env.state.reports ?? []).filter(name=>name.startsWith(id+'-')).map(name=>name.split('-')[1]).sort((a,b)=>place(b)-place(a));
  box.replaceChildren(h('div',{class:'sheet'},h('div',{class:'head'},h('div',{},h('h1',{id:'detail-title'},nameOf(id)),h('p',{class:'actions'},reports.map(quarter=>h('a',{href:`/report/${id}-${quarter}.pdf`,target:'_blank'},`${quarter} PDF`)))),h('div',{class:'actions'},env.more?.(id,()=>box.close()),button(t('close'),()=>box.close()))),
    h('div',{class:'charts'},own.filter(({metric})=>['premium','profit','core','comprehensive','minimum','assets'].includes(metric.key)).map(({metric,data})=>chart(metric,data))),
    h('div',{class:'scroll'},h('table',{},h('thead',{},h('tr',{},h('th',{scope:'col'},t('metric')),quarters.map(quarter=>h('th',{class:'n',scope:'col'},quarter)))),
      h('tbody',{},own.map(({metric,data})=>h('tr',{},h('td',{},metric[env.language],' ',h('span',{class:'note'},unitOf(metric.kind))),quarters.map(quarter=>h('td',{class:'n'},shown(data[quarter],metric.kind))))))))));
  box.showModal();
}
/** One figure over time: a line for up to 13 quarters, broken where a quarter has none. */
function chart(metric,data) {
  const recent=env.figures.quarters.slice(-13), quarters=recent.slice(Math.max(0,recent.findIndex(quarter=>quarter in data))), points=quarters.map((quarter,i)=>({quarter,value:data[quarter],x:8+i*(284/Math.max(1,quarters.length-1))}));
  const real=points.filter(point=>typeof point.value==='number');
  if(real.length<2) return null;
  const top=Math.max(0,...real.map(point=>point.value)), low=Math.min(0,...real.map(point=>point.value)), y=value=>8+(top-value)/((top-low) || 1)*82;
  let path='', pen=false;
  for(const point of points) {if(typeof point.value!=='number') {pen=false;continue;}path+=`${pen ? 'L' : 'M'}${point.x.toFixed(1)} ${y(point.value).toFixed(1)}`;pen=true;}
  const label=h('b'), dot=h('circle',{r:4.5}), cross=h('line',{class:'cross',y1:8,y2:90});
  const put=point=>{label.textContent=`${point.quarter}: ${shown(point.value,metric.kind)}${metric.kind==='percent' ? '%' : ''}`;dot.setAttribute('cx',point.x);dot.setAttribute('cy',y(point.value));cross.setAttribute('x1',point.x);cross.setAttribute('x2',point.x);};
  const svg=h('svg',{viewBox:'0 0 300 112',role:'img','aria-label':`${metric[env.language]}: ${real.map(point=>`${point.quarter} ${shown(point.value,metric.kind)}`).join(', ')}`,
    onpointermove:event=>{const box=svg.getBoundingClientRect(), x=(event.clientX-box.left)/box.width*300;put(real.reduce((best,point)=>Math.abs(point.x-x)<Math.abs(best.x-x) ? point : best));},onpointerleave:()=>put(real.at(-1))},
    h('line',{class:'axis',x1:4,x2:296,y1:y(0),y2:y(0)}),cross,h('path',{class:'line',d:path}),dot,h('text',{x:4,y:108},quarters[0]),h('text',{x:296,y:108,'text-anchor':'end'},quarters.at(-1)));
  put(real.at(-1));
  return h('div',{class:'chart'},h('header',{},h('span',{},metric[env.language]),label),svg);
}
return {compare,detail,movesPanel,place};
}
