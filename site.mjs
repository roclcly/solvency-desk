// The public page: the same figures, tables and charts as the dashboard, to look at only.
// Everything it shows is in data.json beside it (src/desk/site.mjs writes that).
import {words} from './words.mjs';
import {h,figureViews} from './view.mjs';

const own={
  en:{title:'Insurers in China: solvency and operating figures',source:'From the insurers\' quarterly solvency reports. Solvency ratios are worked out from the reported capital.',
    intro:(n,q)=>`${n} insurers, through ${q}.`,updated:day=>`Updated ${day}.`,
    note:'The figures are read from the reports by a program and may contain mistakes: the insurer\'s own report is what counts. This is not investment advice.',
    failed:'The figures could not be loaded. Reload the page to try again.'},
  zh:{title:'中国保险公司偿付能力与经营数据',source:'数据来自各公司季度偿付能力报告。偿付能力充足率由披露的资本数字计算得出。',
    intro:(n,q)=>`${n} 家公司，截至 ${q}。`,updated:day=>`更新于 ${day}。`,
    note:'数据由程序从报告中读取，可能有误，请以保险公司的报告为准。本页不构成投资建议。',
    failed:'数据未能加载，请刷新页面重试。'},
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
const {compare,movesPanel}=figureViews({get state() {return data;},get figures() {return data.figures;},get language() {return language;},view,t,nameOf,toast,act,render:()=>render()});

function overview() {
  return [
    h('div',{class:'head'},h('div',{},h('h1',{},t('title')),h('p',{},t('intro',Object.keys(data.names).length,data.figures.quarters.at(-1)),' ',t('updated',data.updated)))),
    h('div',{class:'columns'},h('div',{},movesPanel()),h('div',{},
      h('section',{class:'panel'},h('h2',{},t('coverage')),[...data.coverage].reverse().map(({quarter,done,all})=>h('div',{class:'quarter'},h('header',{},h('h3',{},quarter),h('span',{class:'note'},done===all ? t('complete',done) : t('some',done,all))),
        h('div',{class:'meter'},h('span',{style:{width:`${100*done/all}%`}}))))),
      h('section',{class:'panel'},h('p',{class:'note'},t('source')),h('p',{class:'note'},t('note'))))),
  ];
}
const pages={overview,compare};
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
function go(key) {page=key;location.hash=key;render();$('main').focus({preventScroll:true});scrollTo(0,0);}
$('language').addEventListener('click',()=>{language=language==='en' ? 'zh' : 'en';kept.set(language);if($('detail').open) $('detail').close();render();});
$('detail').addEventListener('click',event=>{if(event.target===$('detail')) $('detail').close();});
const hash=()=>{const key=location.hash.slice(1);return Object.hasOwn(pages,key) ? key : 'overview';};
addEventListener('hashchange',()=>{if(hash()!==page) go(hash());});
page=hash();
try {
  const response=await fetch('data.json',{cache:'no-cache'});
  if(!response.ok) throw new Error(String(response.status));
  data=await response.json();
} catch {failed=true;}
render();
