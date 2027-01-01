// The words the dashboard and the public page share. What belongs to this computer only stays in text.mjs.
export const words={
en:{
  overview:'Overview',compare:'Compare',other:'中文',coverage:'Reports by quarter',complete:n=>`All ${n} insurers are in`,some:(n,all)=>`${n} of ${all} insurers`,
  moves:q=>`Largest moves in comprehensive solvency, ${q}`,metric:'Figure',show:'Quarters',grouped:'Back to groups',all:'All',search:'Find an insurer',
  lastN:n=>`Last ${n}`,kindSolvency:'Solvency',kindResults:'Results and returns',kindBusiness:'New business and channels',
  copy:'Copy for Excel',csv:'Save as CSV',copied:'Copied. Paste it into Excel.',insurer:'Insurer',change:'vs last quarter',year:'vs a year ago',
  size:q=>`${q}, relative size`,points:'pp',unitMoney:'RMB million',unitPercent:'%',unitCount:'people',lowNote:'Red ratios are below the regulatory minimum (core 50%, comprehensive 100%).',
  state:'State-owned',large:'Large and mid-size',bank:'Bank-affiliated',foreign:'Foreign and joint venture',nothingFound:'No insurer matches.',close:'Close',
},
zh:{
  overview:'概览',compare:'对比',other:'English',coverage:'各季度报告',complete:n=>`${n} 家公司已全部录入`,some:(n,all)=>`已录入 ${n} / ${all} 家公司`,
  moves:q=>`${q} 综合偿付能力充足率变动最大的公司`,metric:'指标',show:'季度',grouped:'恢复分类',all:'全部',search:'查找公司',
  lastN:n=>`最近 ${n} 个`,kindSolvency:'偿付能力',kindResults:'业绩与收益',kindBusiness:'新业务与渠道',
  copy:'复制到 Excel',csv:'保存为 CSV',copied:'已复制，可粘贴到 Excel。',insurer:'公司',change:'较上季度',year:'较上年同期',
  size:q=>`${q} 相对大小`,points:'个百分点',unitMoney:'人民币百万元',unitPercent:'%',unitCount:'人',lowNote:'红色表示低于监管要求（核心 50%，综合 100%）。',
  state:'国有',large:'大中型',bank:'银行系',foreign:'外资及合资',nothingFound:'没有符合的公司。',close:'关闭',
}};
