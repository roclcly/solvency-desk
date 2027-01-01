// The public page: the same figures, tables and charts as the dashboard, to look at only.
// Everything it shows is in the .json files beside it (src/desk/site.mjs writes them).
import {words} from './words.mjs';
import {h,button,figureViews} from './view.mjs';
import {grid,partsOf} from './grid.mjs';

const own={
  en:{title:'Insurers in China: solvency and operating figures',source:'From the insurers\' quarterly solvency reports. Solvency ratios are worked out from the reported capital.',
    intro:(n,q)=>`${n} insurers, through ${q}.`,updated:day=>`Updated ${day}.`,
    note:'The figures are read from the reports by a program and may contain mistakes: the insurer\'s own report is what counts. This is not investment advice.',
    failed:'The figures could not be loaded. Reload the page to try again.',
    overview:'Home',compare:'Compare insurers',sheets:'Spreadsheets',lookUp:'Look up one insurer',choose:'Choose an insurer…',hint:'Its ratios, charts and recent quarters.',excel:'Get the Excel files',open:'View here',download:'Download',fileSize:n=>`Excel, ${n<1e6 ? Math.round(n/1e3)+' KB' : (n/1e6).toFixed(1)+' MB'}`,
    capital:'Risk Weights',operating:'Database Solvency Reports',aboutCapital:'Capital, minimum capital and market risk, from 4Q16.',aboutOperating:'Profitability, new business, channels and persistency, from 1Q26.',
    sheetsIntro:'The same tabs, rows and columns as the Excel files.',workbook:'Spreadsheet',tab:'Tab',summary:'Summary (all insurers)',part:'Go to',top:'Top of the sheet',older:'Show older quarters',loading:'Loading the spreadsheet…',
    inSheet:'See in spreadsheet',unit:u=>`Amounts in ${u}.`,flow:u=>`Premium and profit in ${u}.`,early:u=>`Premium and profit up to 4Q21 in ${u}.`,held:'Numbers only, without formulas. A few cells that look wrong in the source are left empty.',notHere:'This spreadsheet has no tab for that insurer.',openOther:name=>`Open it in ${name}`},
  zh:{title:'中国保险公司偿付能力与经营数据',source:'数据来自各公司季度偿付能力报告。偿付能力充足率由披露的资本数字计算得出。',
    intro:(n,q)=>`${n} 家公司，截至 ${q}。`,updated:day=>`更新于 ${day}。`,
    note:'数据由程序从报告中读取，可能有误，请以保险公司的报告为准。本页不构成投资建议。',
    failed:'数据未能加载，请刷新页面重试。',
    overview:'首页',compare:'公司对比',sheets:'电子表格',lookUp:'查看单家公司',choose:'选择公司…',hint:'查看其充足率、图表与近期数据。',excel:'获取 Excel 文件',open:'在线查看',download:'下载',fileSize:n=>`Excel，${n<1e6 ? Math.round(n/1e3)+' KB' : (n/1e6).toFixed(1)+' MB'}`,
    capital:'Risk Weights',operating:'Database Solvency Reports',aboutCapital:'资本、最低资本与市场风险，自 4Q16 起。',aboutOperating:'盈利、新业务、渠道与续保率，自 1Q26 起。',
    sheetsIntro:'工作表、行与列均与 Excel 文件一致。',workbook:'电子表格',tab:'工作表',summary:'汇总（全部公司）',part:'跳转至',top:'表格顶部',older:'显示更早季度',loading:'正在加载电子表格…',
    inSheet:'在电子表格中查看',unit:u=>`金额单位：${u}。`,flow:u=>`保费与利润单位：${u}。`,early:u=>`4Q21 及以前的保费与利润单位：${u}。`,held:'仅含数字，不含公式。少数来源存疑的单元格留空。',notHere:'该电子表格没有这家公司的工作表。',openOther:name=>`在 ${name} 中打开`},
};
const $=id=>document.getElementById(id);
// A browser that keeps nothing for a page (a private window, say) still shows it.
const kept={get() {try {return localStorage.getItem('desk-language');} catch {return null;}},set(value) {try {localStorage.setItem('desk-language',value);} catch {}}};
let language=(kept.get() ?? (/^zh\b/i.test(navigator.language) ? 'zh' : 'en'))==='zh' ? 'zh' : 'en', page='overview', data=null, failed=false;
const view={metric:'core',quarters:6,sort:null,search:''};
const t=(key,...params)=>{const entry=own[language][key] ?? words[language][key];return typeof entry==='function' ? entry(...params) : entry ?? key;};
const nameOf=id=>data.names[id]?.[language] ?? id;
let toastTimer;
function toast(message) {$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4500);}
const act=work=>async()=>{try {await work();} catch(error) {toast(error.message);}};
const {compare,movesPanel,detail}=figureViews({more:(id,close)=>button(t('inSheet'),()=>{close();Object.assign(sheetView,{tab:id,book:bookWith(id)});go('sheets');}),get state() {return data;},get figures() {return data.figures;},get language() {return language;},view,t,nameOf,toast,act,render:()=>render()});

const pick=(value,options,choose,more={})=>{const node=h('select',{onchange:event=>choose(event.target.value),...more},options.map(([key,label])=>Array.isArray(label) ? label.length>0 && h('optgroup',{label:key},label.map(([own,text])=>h('option',{value:own},text))) : h('option',{value:key},label)));node.value=value;return node;};
const inGroups=has=>data.groups.map(group=>[t(group.key),group.ids.filter(has).map(id=>[id,nameOf(id)])]);
const fileLink=(book,kind='')=>h('a',{class:`button ${kind}`,href:`${encodeURIComponent(book.file)}?v=${book.version}`,download:book.file},t('download'));
function overview() {
  return [
    h('div',{class:'head'},h('div',{},h('h1',{},t('title')),h('p',{},t('intro',Object.keys(data.names).length,data.figures.quarters.at(-1)),' ',t('updated',data.updated)))),
    h('section',{class:'panel start'},h('div',{},h('label',{for:'who'},t('lookUp')),pick('',[['',t('choose')],...inGroups(()=>true)],id=>{if(id) detail(id);document.getElementById('who').value='';},{id:'who'}),h('p',{class:'note hint'},t('hint'))),
      h('div',{},h('p',{class:'ask'},t('excel')),h('div',{class:'files'},data.books.map(book=>h('div',{class:'file'},h('h3',{},t(book.key)),h('p',{class:'note'},t(book.key==='capital' ? 'aboutCapital' : 'aboutOperating')),
        h('div',{class:'actions'},fileLink(book,'primary'),button(t('open'),()=>{Object.assign(sheetView,{book:book.key,tab:'Summary'});go('sheets');}),h('span',{class:'note'},t('fileSize',book.size)))))))),
    h('div',{class:'columns'},h('div',{},movesPanel()),h('div',{},
      h('section',{class:'panel'},h('h2',{},t('coverage')),[...data.coverage].reverse().map(({quarter,done,all})=>h('div',{class:'quarter'},h('header',{},h('h3',{},quarter),h('span',{class:'note'},done===all ? t('complete',done) : t('some',done,all))),
        h('div',{class:'meter'},h('span',{style:{width:`${100*done/all}%`}}))))),
      h('section',{class:'panel'},h('p',{class:'note'},t('source')),h('p',{class:'note'},t('note'))))),
  ];
}

const sheetView={book:'capital',tab:'Summary',older:false}, loaded={};
/** The workbook to show an insurer in: the one that is open, if it has a tab for it. */
function bookWith(id) {const has=data.books.filter(book=>book.tabs.includes(id)).map(book=>book.key);return has.includes(sheetView.book) || !has.length ? sheetView.book : has[0];}
/** The sheet on the page, to find the place again when it is drawn anew: {key, grid}. */
let open=null, wide=innerWidth;
/** A workbook's sheets are only fetched when someone looks at them. */
function load(book) {
  const own=loaded[book.key]??={};
  if(own.started) return own;
  own.started=true;
  fetch(`${book.key}.json?v=${book.version}`).then(response=>{if(!response.ok) throw new Error(String(response.status));return response.json();}).then(value=>{own.value=value;},()=>{own.failed=true;}).then(()=>{if(page==='sheets') render();});
  return own;
}
const unitName=value=>({en:{1:'RMB',10000:'RMB 10,000',1000000:'RMB million'},zh:{1:'人民币元',10000:'人民币万元',1000000:'人民币百万元'}})[language][value];
/** The headings of the Summary that are in Chinese only. */
const titles={'剩余边际':'Residual margin','新业务利润率':'New business margin','新业务价值':'New business value','签单保费':'Written premium','新单首年期交签保单费':'New regular premium','十年期及以上新单首年期交签保单费':'New regular premium, 10 years or longer','续期签单保费':'Renewal premium',
  '银保渠道':'Bank channel','个人渠道':'Agency channel','团险渠道':'Group channel','互联网渠道':'Internet channel','其他渠道':'Other channels','期末个人营销员数量':'Agents','13个月续保率':'13-month persistency','综合退保率':'Surrender rate','个人营销渠道的件均保费':'Agency channel, average premium per policy','人均保费':'Premium per agent','营销员脱落率':'Agent turnover',
  '效益类指标':'Profitability','规模类指标':'Volume','品质类指标':'Quality'};
const inEnglish=title=>{const [name,...rest]=title.split(' · ');return [titles[name.replace(/\s*（.*）$/,'').trim()] ?? name,...rest].join(' · ');};
function sheets() {
  const book=data.books.find(own=>own.key===sheetView.book) ?? data.books[0], own=load(book), show=change=>{Object.assign(sheetView,change);location.replace(`#${address()}`);render();};
  const top=[h('div',{class:'head'},h('div',{},h('h1',{},t('sheets')),h('p',{},t('sheetsIntro'),' ',t('held'))),h('div',{class:'actions'},fileLink(book,'primary'),h('span',{class:'note'},t('fileSize',book.size))))];
  const books=h('label',{},t('workbook'),h('span',{class:'choice'},data.books.map(one=>h('button',{type:'button','aria-pressed':String(one===book),onclick:()=>show({book:one.key})},t(one.key)))));
  if(!own.value?.sheets.length) return [top,h('section',{class:'panel'},h('div',{class:'controls'},books),h('p',{class:'note',role:'status'},t(own.failed || own.value ? 'failed' : 'loading')))];
  const all=own.value.sheets, asked=all.find(sheet=>(sheet.id ?? 'Summary')===sheetView.tab), sheet=asked ?? all.find(one=>!one.id) ?? all[0], parts=sheet.id ? [] : partsOf(sheet).map(([row,...names])=>[row,...names.map(name=>language==='en' ? inEnglish(name) : name)]), view=grid(sheet,own.value.looks,{older:sheetView.older,caption:`${t(book.key)}, ${sheet.tab}`});
  const key=`${book.key}/${sheet.tab}`, [row,col]=open?.key===key && open.grid.node.isConnected ? open.grid.position() : [parts[0]?.[0]], other=!asked && data.books.find(one=>one!==book && one.tabs.includes(sheetView.tab));
  // At another width, the newest quarter is what people look for.
  const at=wide===innerWidth ? col : undefined;
  open={key,grid:view};wide=innerWidth;
  queueMicrotask(()=>{if(view.node.isConnected) view.start(row,at);});
  return [top,h('section',{class:'panel'},h('div',{class:'controls'},books,
    h('label',{},t('tab'),pick(sheet.id ?? 'Summary',[['Summary',t('summary')],...inGroups(id=>all.some(one=>one.id===id))],tab=>show({tab}))),
    parts.length>1 && h('label',{},t('part'),pick(String(parts.findLast(([from])=>from<=row)?.[0] ?? 0),[['0',t('top')],...[...new Set(parts.map(part=>part[2]))].map(group=>[group || t('part'),parts.filter(part=>part[2]===group).map(([row,title])=>[String(row),title])])],row=>view.go(Number(row) || sheet.top+1),{class:'parts'})),
    sheet.cols.some(col=>col.old) && h('label',{class:'tick'},h('input',{type:'checkbox',checked:sheetView.older,onchange:event=>show({older:event.target.checked})}),t('older'))),
    (!asked || sheet.unit) && h('p',{class:'note unit'},!asked && t('notHere')+' ',other && [button(t('openOther',t(other.key)),()=>show({book:other.key})),' '],sheet.unit && t('unit',unitName(sheet.unit)),sheet.flow && ' '+t('flow',unitName(sheet.flow)),sheet.early && ' '+t('early',unitName(sheet.early))),view.node)];
}
const pages={overview,compare,sheets};
/** What stands behind the # of the address, so that a link leads back to the same sheet. */
const address=()=>page==='sheets' ? `sheets/${sheetView.book}/${sheetView.tab}` : page;
function render() {
  document.documentElement.lang=language==='zh' ? 'zh-CN' : 'en';
  document.title=t('title');
  $('language').textContent=t('other');
  if(!data) {if(failed) $('main').replaceChildren(h('div',{class:'notice bad'},t('failed')));return;}
  $('nav').replaceChildren(...Object.keys(pages).map(key=>h('button',{type:'button','aria-current':key===page ? 'page' : null,onclick:()=>go(key)},t(key))));
  // Drawing the page again must not throw the keyboard back to the top.
  const list=()=>[...$('main').querySelectorAll('button,select,input')], at=list().indexOf(document.activeElement);
  $('main').replaceChildren(...pages[page]().flat(9).filter(Boolean));
  if(at>=0) list()[at]?.focus({preventScroll:true});
}
function go(key) {page=key;location.hash=address();render();$('main').focus({preventScroll:true});scrollTo(0,0);}
$('language').addEventListener('click',()=>{language=language==='en' ? 'zh' : 'en';kept.set(language);if($('detail').open) $('detail').close();render();});
$('detail').addEventListener('click',event=>{if(event.target===$('detail')) $('detail').close();});
const read=()=>{
  const [key,book,tab]=location.hash.slice(1).split('/');
  page=Object.hasOwn(pages,key) ? key : 'overview';
  if(page==='sheets' && tab) Object.assign(sheetView,{book:book==='operating' ? book : 'capital',tab:data && !data.books.some(one=>one.tabs.includes(tab)) ? 'Summary' : tab});
};
addEventListener('hashchange',()=>{if(location.hash.slice(1)!==address()) {read();render();}});
read();
// Turning a phone, or making the window much narrower, needs other widths.
addEventListener('resize',()=>{if(page==='sheets' && data && Math.abs(innerWidth-wide)>40) render();});
$('language').textContent=t('other');
try {
  const response=await fetch('data.json',{cache:'no-cache'});
  if(!response.ok) throw new Error(String(response.status));
  data=await response.json();
} catch {failed=true;}
render();
