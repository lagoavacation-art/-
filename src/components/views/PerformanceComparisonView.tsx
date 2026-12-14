import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Printer, Info } from 'lucide-react';
import type { BIDataset, FilterState } from '../../types/bi';

type Metric = 'reservas'|'mesmoMes'|'agenda'|'valor'|'ticket'|'taxa';
type Row = { mes:string; reservas:number|null; mesmoMes:number|null; agenda:number|null; valor:number|null; normal:number|null; adicional:number|null; ticket:number|null; taxa:number|null };
const metrics: {key:Metric;label:string}[] = [
 {key:'reservas',label:'Reservas confirmadas'},
 {key:'mesmoMes',label:'Confirmação e agenda no mesmo mês'},
 {key:'agenda',label:'Datas de apresentação decorridas'},
 {key:'valor',label:'Vendas em valores'},
 {key:'ticket',label:'Ticket médio por reserva'},
 {key:'taxa',label:'Taxa de agenda no mesmo mês'}
];
const shift=(ym:string,n:number)=>{const [y,m]=ym.split('-').map(Number);return new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);};
const days=(ym:string)=>{const [y,m]=ym.split('-').map(Number);return new Date(Date.UTC(y,m,0)).getUTCDate();};
const label=(ym:string)=>new Date(ym+'-01T00:00:00Z').toLocaleDateString('pt-BR',{month:'short',year:'numeric',timeZone:'UTC'});
const fmt=(v:number|null,k:Metric)=>v===null?'—':k==='valor'||k==='ticket'?v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):v.toLocaleString('pt-BR',{maximumFractionDigits:1})+(k==='taxa'?'%':'');
const delta=(a:number|null,b:number|null,k:Metric)=>a===null||b===null||(k!=='taxa'&&b<=0)?null:k==='taxa'?a-b:(a-b)/b*100;
const dt=(v:number|null,k:Metric)=>v===null?'Sem base comparável':(v>0?'+':'')+v.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+(k==='taxa'?' p.p.':'%');
const color=(v:number|null)=>v===null||v===0?'text-slate-500':v>0?'text-emerald-700':'text-rose-700';
const mean=(xs:(number|null)[])=>{const v=xs.filter((x):x is number=>x!==null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
const panel='rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs';

export function buildPerformance(dataset:BIDataset,filters:FilterState,reference:string){
 const today=dataset.currentDate.slice(0,10), current=today.slice(0,7);
 const match=(r:{hotel:string;consultor:string;sdr:string})=>(filters.hotel==='all'||r.hotel===filters.hotel)&&(filters.consultor==='all'||r.consultor===filters.consultor)&&(filters.sdr==='all'||r.sdr===filters.sdr);
 const all=dataset.records, allFin=dataset.financialData?.records;
 const ops=all?.filter(match), fin=allFin?.filter(match);
 const earliest=(xs:(string|null)[])=>xs.filter((x):x is string=>!!x&&/^\d{4}-\d{2}/.test(x)).sort()[0]?.slice(0,7);
 const firstConf=earliest((all??[]).map(r=>r.confDateIso)),firstAgenda=earliest((all??[]).map(r=>r.apresDateIso)),firstFin=earliest((allFin??[]).map(r=>r.confDateIso));
 const row=(mes:string,day?:number):Row=>{
  const end=mes+'-'+String(Math.min(day??days(mes),days(mes))).padStart(2,'0'),cutoff=end<today?end:today;
  const known=(first:string|undefined)=>!!first&&mes>=first&&mes<=current;
  const confirmed=known(firstConf)&&ops?ops.filter(r=>r.confYM===mes&&!!r.confDateIso&&r.confDateIso<=cutoff):null;
  const reservas=confirmed?.length??null;
  const mesmoMes=confirmed?.filter(r=>r.apresYM===mes&&!!r.apresDateIso&&r.apresDateIso>=r.confDateIso!).length??null;
  const agenda=known(firstAgenda)&&ops?ops.filter(r=>r.apresYM===mes&&!!r.apresDateIso&&r.apresDateIso<=cutoff&&r.apresDateIso<today).length:null;
  const f=known(firstFin)&&fin?fin.filter(r=>r.confYM===mes&&!!r.confDateIso&&r.confDateIso<=cutoff):null;
  const sum=(tipo:'RESERVA NORMAL'|'ADICIONAL')=>f===null?null:Math.round(f.filter(r=>r.tipo===tipo).reduce((s,r)=>s+r.valor,0)*100)/100;
  const normal=sum('RESERVA NORMAL'),adicional=sum('ADICIONAL'),valor=normal===null||adicional===null?null:Math.round((normal+adicional)*100)/100;
  return {mes,reservas,mesmoMes,agenda,normal,adicional,valor,ticket:valor!==null&&reservas!==null&&reservas>0?valor/reservas:null,taxa:mesmoMes!==null&&reservas!==null&&reservas>0?mesmoMes/reservas*100:null};
 };
 const partial=reference===current,day=partial?Number(today.slice(8,10)):undefined;
 const selected=row(reference,day),history=Array.from({length:12},(_,i)=>row(shift(reference,-i-1)));
 const comparable=history.map(r=>row(r.mes,day));
 return {selected,history,comparable,partial,day,missingOps:!all,missingFin:!allFin};
}

export const PerformanceComparisonView:React.FC<{dataset:BIDataset;filters:FilterState;onMonthChange:(month:string)=>void}>=({dataset,filters,onMonthChange})=>{
 const current=dataset.currentDate.slice(0,7);
 const reference=/^\d{4}-(0[1-9]|1[0-2])$/.test(filters.mesAno)&&filters.mesAno<=current?filters.mesAno:current;
 const [metric,setMetric]=useState<Metric>('reservas');
 const {selected,history,comparable,partial,day,missingOps,missingFin}=useMemo(()=>buildPerformance(dataset,filters,reference),[dataset,filters,reference]);
 const available=Array.from(new Set([current,reference,...dataset.availableFilters.months.map(x=>x.value).filter(x=>/^\d{4}-(0[1-9]|1[0-2])$/.test(x)&&x<=current)])).sort().reverse();
 const chronological=[...history].reverse(), max=Math.max(1,...history.map(r=>Math.abs(r[metric]??0)));
 const valid=history.filter(r=>r[metric]!==null), best=[...valid].sort((a,b)=>b[metric]!-a[metric]!)[0], worst=[...valid].sort((a,b)=>a[metric]!-b[metric]!)[0];
 const average=mean(history.map(r=>r[metric])), mom=delta(selected[metric],comparable[0][metric],metric);
 const csv=()=>{
  const fields=['mes','reservas','mesmoMes','agenda','normal','adicional','valor','ticket','taxa'] as const;
  const rows=[['Mês','Reservas confirmadas','Agenda no mesmo mês','Datas decorridas','Normal (R$)','Adicional (R$)','Total (R$)','Ticket (R$)','Taxa (%)','Período'],...[selected,...history].map((r,i)=>[...fields.map(k=>typeof r[k]==='number'?String(r[k]).replace('.',','):r[k]??''),i===0&&partial?'Parcial':'Integral'])];
  const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='LAGOA_BI_Comparativo_'+reference+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return <div className="space-y-6" id="comparativo-performance">
 <style>{'@media print { body * {visibility:hidden} #comparativo-performance,#comparativo-performance * {visibility:visible} #comparativo-performance {position:absolute;top:0;left:0;width:100%} #comparativo-performance .no-print {display:none} #comparativo-performance .overflow-x-auto {overflow:visible} #comparativo-performance table {font-size:9px} }'}</style>
 <section className={panel}><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2 text-blue-800"><BarChart3 className="h-5 w-5"/><h2 className="text-xl font-bold">Comparativo de Performance</h2></div><p className="text-xs text-slate-500 mt-1">Mês de referência em destaque · 12 meses anteriores em histórico independente.</p></div><div className="flex flex-wrap gap-2 no-print"><select aria-label="Mês de referência" value={reference} onChange={e=>onMonthChange(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm">{available.map(m=><option key={m} value={m}>{label(m)}</option>)}</select><button onClick={csv} className="flex items-center gap-1.5 rounded-lg bg-blue-700 text-white px-3 py-2 text-xs font-semibold"><Download className="h-4 w-4"/> Excel (CSV)</button><button onClick={()=>window.print()} className="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold"><Printer className="h-4 w-4"/> Imprimir / PDF</button></div></div><p className="mt-3 text-xs text-slate-600">{partial?'Mês em andamento: resultados até '+dataset.currentDate.split('-').reverse().join('/')+'. Variações dos cartões comparam períodos até o mesmo dia.':'Mês encerrado: comparação de meses completos.'} Histórico abaixo sempre exibe meses completos.</p>{(missingOps||missingFin)&&<p className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-800">{missingOps?'Registros operacionais indisponíveis. ':''}{missingFin?'Registros financeiros detalhados indisponíveis.':''} Indicadores sem fonte aparecem como —.</p>}</section>
 <section className="space-y-3"><h3 className="text-base font-bold text-slate-900">1. Resultado de {label(reference)}</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{metrics.map(m=>{const v=selected[m.key],p=delta(v,comparable[0][m.key],m.key),y=delta(v,comparable[11][m.key],m.key),a=delta(v,mean(comparable.map(r=>r[m.key])),m.key);return <div key={m.key} className={panel}><p className="text-xs font-semibold text-slate-500">{m.label}</p><p className="text-2xl font-extrabold text-slate-900 mt-2 tabular-nums">{fmt(v,m.key)}</p><div className="mt-3 space-y-1 text-xs"><p className={color(p)}>{dt(p,m.key)} <span className="text-slate-500">vs. mês anterior</span></p><p className={color(y)}>{dt(y,m.key)} <span className="text-slate-500">vs. mesmo mês do ano anterior</span></p><p className={color(a)}>{dt(a,m.key)} <span className="text-slate-500">vs. média histórica disponível</span></p></div></div>})}</div></section>
 <section className={panel}><div className="flex flex-wrap justify-between items-center gap-3"><div><h3 className="text-base font-bold text-slate-900">2. Histórico dos últimos 12 meses</h3><p className="text-xs text-slate-500">{label(history[11].mes)} a {label(history[0].mes)} · mês selecionado não incluído</p></div><select aria-label="Indicador do gráfico" className="no-print border rounded-lg px-3 py-2 text-sm" value={metric} onChange={e=>setMetric(e.target.value as Metric)}>{metrics.map(m=><option key={m.key} value={m.key}>{m.label}</option>)}</select></div><div className="mt-5 overflow-x-auto"><div className="min-w-[660px] grid grid-cols-12 gap-2 items-end" aria-label="Gráfico histórico">{chronological.map(r=><div key={r.mes} className="text-center text-[10px]"><div className="font-semibold text-slate-700 truncate" title={fmt(r[metric],metric)}>{fmt(r[metric],metric)}</div><div className="h-40 flex items-end justify-center border-b border-slate-200"><div title={label(r.mes)+': '+fmt(r[metric],metric)} className={'w-3/4 rounded-t-md '+(r[metric]===null?'bg-slate-200':r[metric]!<0?'bg-rose-500':r.mes===best?.mes?'bg-emerald-600':'bg-blue-500')} style={{height:r[metric]===null?'2px':Math.max(2,Math.abs(r[metric]!)/max*100)+'%'}}/></div><div className="mt-2 text-slate-500">{label(r.mes)}</div></div>)}</div></div><div className="grid sm:grid-cols-3 gap-3 mt-5 text-sm">{[{l:'Melhor mês',v:best?label(best.mes)+' · '+fmt(best[metric],metric):'—'},{l:'Menor resultado',v:worst?label(worst.mes)+' · '+fmt(worst[metric],metric):'—'},{l:'Média · '+valid.length+'/12 meses disponíveis',v:fmt(average,metric)}].map(x=><div key={x.l} className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">{x.l}</p><strong>{x.v}</strong></div>)}</div><p className="mt-3 text-xs text-slate-600">{mom===null?'Não há base suficiente para calcular a variação.':'Variação do mês selecionado: '+dt(mom,metric)+' frente ao mês anterior'+(partial?' até o dia '+day:'')+'.'}</p></section>
 <section className={panel}><h3 className="text-base font-bold text-slate-900">3. Tabela comparativa completa</h3><div className="overflow-x-auto mt-4"><table className="w-full text-xs whitespace-nowrap text-right"><thead className="bg-slate-50 text-slate-600"><tr><th className="p-3 text-left">Mês</th>{metrics.map(m=><th key={m.key} className="p-3">{m.label}</th>)}<th className="p-3">Normal (R$)</th><th className="p-3">Adicional (R$)</th><th className="p-3">Evolução reservas</th></tr></thead><tbody>{[selected,...history].map((r,i)=>{const base=i===0?comparable[0]:history[i],d=delta(r.reservas,base?.reservas??null,'reservas');return <tr key={r.mes} className={'border-b border-slate-100 '+(i===0?'bg-blue-50 font-bold':'hover:bg-slate-50')}><td className="p-3 text-left">{label(r.mes)}{i===0&&partial?' · parcial':''}</td>{metrics.map(m=><td className="p-3" key={m.key}>{fmt(r[m.key],m.key)}</td>)}<td className="p-3">{fmt(r.normal,'valor')}</td><td className="p-3">{fmt(r.adicional,'valor')}</td><td className={'p-3 '+color(d)}>{dt(d,'reservas')}</td></tr>})}</tbody></table></div></section>
 <section className="rounded-xl border border-slate-200 p-4 text-xs text-slate-600 flex gap-2"><Info className="h-4 w-4 shrink-0"/><div><strong>Metodologia:</strong> reservas por confirmação, apenas Reserva Normal, conforme motor de BI. Financeiro por confirmação, incluindo adicionais. Ticket = total / reservas normais. Taxa = agenda prevista no mesmo mês / confirmações. Data decorrida não comprova comparecimento. Meses anteriores à cobertura detectada aparecem como —; zero indica ausência de registros no intervalo coberto. Filtros de hotel, consultor e SDR afetam toda a série; mês define apenas a referência.</div></section>
 </div>;
};
