import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Download } from 'lucide-react';
import { getRouteByPathname } from '../routes';
import type { BIDataset } from '../types/bi';

type Item={label:string;value:string;note:string;accent:string};
const number=(n:number|undefined|null)=>n==null?'—':n.toLocaleString('pt-BR',{maximumFractionDigits:1});
const money=(n:number|undefined|null)=>n==null?'—':n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const percentage=(n:number|undefined|null)=>n==null?'—':number(n)+'%';
const accent=['#0b93c3','#9eb752','#ef842f','#344a76'];
const sum=<T,>(a:T[],fn:(x:T)=>number)=>a.reduce((s,x)=>s+fn(x),0);
export const ReportInsight:React.FC<{dataset:BIDataset;historical:BIDataset;month:string}>=({dataset,historical,month})=>{
 const loc=useLocation(),route=getRouteByPathname(loc.pathname);
 const s=dataset.executiveSummary,f=dataset.financialData?.summary,r=dataset.realizedReservations?.summary;
 const ref=month==='all'?s.mesReferencia:month;
 const monthLabel=/^\d{4}-(0[1-9]|1[0-2])$/.test(ref)?new Date(ref+'-01T00:00:00Z').toLocaleDateString('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'}):s.mesReferenciaLabel;
 const historicalMode=route.id==='monthly-flow-v2';
 let exportRows:(string|number)[][]=[];
 let items:Item[]=[];let explanation='';let title='Leitura gerencial';let links:{path:string;label:string}[]=[];
 const add=(label:string,value:string,note:string)=>items.push({label,value,note,accent:accent[items.length%accent.length]});
 if(route.id==='overview'){
  title='Central de inteligência comercial';
  add('Reservas confirmadas',number(s.confirmacoesMes),'Reserva Normal · data da confirmação');
  add('Vendas em valores',f?.mesReferencia===ref?money(f.valorTotalMes):'—','Inclui os adicionais do mês');
  add('Ticket médio',f?.mesReferencia===ref&&s.confirmacoesMes>0?money(f.valorTotalMes/s.confirmacoesMes):'—','Receita / reservas confirmadas');
  add('Agenda restante',number(s.agendaRestanteMes),'Datas previstas ainda não decorridas');
  explanation='Acompanhe o volume comercial e o faturamento juntos. A agenda é uma previsão operacional; datas decorridas não comprovam comparecimento.';
  links=[{path:'/comparativo-performance',label:'Comparar performance'},{path:'/reservas-realizadas',label:'Reservas'},{path:'/vendas-valores',label:'Financeiro'}];
 } else if(route.id==='realized-reservations'){
  const all=historical.realizedReservations?.monthlyFlow??[];
  const exact=all.find(x=>x.mesAno===ref);
  const last=all.filter(x=>x.mesAno<ref).slice(-12);
  add('Reservas do mês',number(exact?.quantidade??(r?.mesReferencia===ref?r.totalMes:undefined)),'Confirmações registradas');
  add('Média diária do mês',number(exact?.mediaDiaria??(r?.mesReferencia===ref?r.mediaDiaria:undefined)),'Dias corridos do período');
  add('Média dos meses com dados',last.length?number(sum(last,x=>x.quantidade)/last.length):'—',last.length+' meses com movimentação');
  explanation='Use o comparativo para avaliar o mês em andamento contra períodos equivalentes. O volume de reservas não equivale a comparecimentos.';
  links=[{path:'/comparativo-performance',label:'Comparativo'}];
 } else if(route.id==='financial'){
  const value=f?.mesReferencia===ref?f:undefined;
  add('Receita total',money(value?.valorTotalMes),'Normal + adicionais');
  add('Reserva Normal',money(value?.valorNormalMes),'Valor principal');
  add('Adicionais',money(value?.valorAdicionalMes),'Receita complementar');
  add('Participação dos adicionais',percentage(value?.participacaoAdicionalMes),'Parcela do total');
  explanation='Os valores estão vinculados à confirmação registrada, e não à data de apresentação ou ao recebimento bancário.';
 } else if(route.id==='monthly-flow'||route.id==='monthly-flow-v2'){
  const flow=historicalMode?historical.monthlyFlow:dataset.monthlyFlow;
  const current=flow.find(x=>x.mesAno===ref);
  const future=flow.filter(x=>x.mesAno>dataset.currentDate.slice(0,7));
  add('Abertura no mês',number(current?.abertura),'Confirmados antes do mês');
  add('Novas entradas',number(current?.entradas),'Confirmação e agenda no mês');
  add('Total programado',number(current?.totalProgramado),'Abertura + entradas');
  add('Agenda em meses futuros',number(sum(future,x=>x.agendaRestante)),historicalMode?'Base histórica por dimensão':'Dentro do recorte atual');
  explanation=historicalMode?'Os cartões mostram o mês de referência; os filtros próprios deste relatório controlam a série abaixo.':'A evolução mensal separa abertura, novas entradas e agenda restante. O vencimento da data não confirma presença.';
 } else if(route.id==='confirmation-flow'){
  const cohorts=dataset.confirmationFlow.filter(x=>x.mesConfirmacao!=='SEM_DATA'),total=sum(cohorts,x=>x.totalConfirmados),m0=sum(cohorts,x=>x.m0);
  add('Confirmações com mês',number(total),'Coortes da seleção');
  add('Agenda no mesmo mês',number(m0),'Horizonte M+0');
  add('Agenda em meses seguintes',number(sum(cohorts,x=>x.m1+x.m2+x.m3Plus)),'Horizontes M+1 em diante');
  add('Participação M+0',total>0?percentage(m0/total*100):'—','Sobre confirmações com mês');
  exportRows=[['Mês','Confirmações','M+0','M+1','M+2','M+3 ou mais','Inconsistências'],...cohorts.map(x=>[x.mesConfirmacao,x.totalConfirmados,x.m0,x.m1,x.m2,x.m3Plus,x.inconsistente])];
  explanation='A matriz indica o tempo entre a confirmação e a data prevista de apresentação. Utilize os horizontes para dimensionar o fluxo de clientes.';
 } else if(route.id==='agenda'){
  const upcoming=dataset.operationalAgenda.dailyList.filter(x=>!x.isPast);
  const peak=[...upcoming].sort((a,b)=>b.quantidade-a.quantidade)[0];
  add('Casais na agenda futura',number(sum(upcoming,x=>x.quantidade)),'Dentro do recorte selecionado');
  add('Dias com agenda',number(upcoming.length),'Hoje e datas futuras');
  add('Pico de agendamentos',peak?number(peak.quantidade):'—',peak?peak.dataStr:'Sem agenda futura');
  exportRows=[['Data','Dia da semana','Casais programados','Status da data'],...dataset.operationalAgenda.dailyList.map(x=>[x.data,x.diaSemana,x.quantidade,x.isPast?'Decorrida':x.isToday?'Hoje':'Futura'])];
  explanation='Priorize a distribuição da equipe nos dias de maior concentração. A quantidade é programada, não presença confirmada.';
 } else if(route.id==='team'){
  const sd=[...dataset.teamData.sdrs].sort((a,b)=>b.totalCasais-a.totalCasais)[0],cl=[...dataset.teamData.consultores].sort((a,b)=>b.totalCasais-a.totalCasais)[0];
  add('SDRs na base',number(dataset.teamData.sdrs.length),'Responsáveis registrados');
  add('Consultores na base',number(dataset.teamData.consultores.length),'Responsáveis registrados');
  add('Maior volume SDR',number(sd?.totalCasais),sd?.nome??'Sem registros');
  add('Maior volume Closer',number(cl?.totalCasais),cl?.nome??'Sem registros');
  exportRows=[['Função','Colaborador','Casais','Participação (%)','Agenda no mesmo mês','Agenda futura'],...dataset.teamData.sdrs.map(x=>['SDR',x.nome,x.totalCasais,x.percentualDoTotal,x.apresentacoesNoMesmoMes,x.apresentacoesFuturas]),...dataset.teamData.consultores.map(x=>['Closer',x.nome,x.totalCasais,x.percentualDoTotal,x.apresentacoesNoMesmoMes,x.apresentacoesFuturas])];
  explanation='Os rankings medem volume atribuído no recorte, não taxa de conversão, qualidade ou presença efetiva.';
 } else if(route.id==='audit'){
  const a=dataset.audit;
  add('Linhas analisadas',number(a.totalLinhas),'Base completa');
  add('Casais contabilizados',number(a.casaisValidosContabilizados),'Após regras de classificação');
  add('Pendências auditadas',number(a.pendenciasAuditadas),'Apontamentos para conferência');
  add('Conformidade',percentage(a.taxaConformidade),'Indicador do motor de BI');
  explanation='A auditoria utiliza a base integral, independentemente dos filtros comerciais. Uma pendência sinalizada não significa necessariamente erro confirmado.';
 } else return null;
 const download=()=>{
 const safe=(v:string|number)=>typeof v==='number'?String(v).replace('.',','):'"'+(/^[\s]*[=+@\-]/.test(v)?"'"+v:v).replaceAll('"','""')+'"';
 const url=URL.createObjectURL(new Blob(['\uFEFF'+exportRows.map(row=>row.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='LAGOA_BI_'+route.id+'_'+ref+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return <section className="space-y-3 mb-6" aria-label="Síntese gerencial">
  <div className="lagoa-report-intro"><div className="flex items-start justify-between gap-4 flex-wrap"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/80">LAGOA BI / {route.label}</p><h2 className="text-xl sm:text-2xl font-extrabold mt-1">{title}</h2><p className="text-sm text-white/90 mt-2 max-w-3xl">{explanation}</p></div><div className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold">{route.id==='audit'?'Base integral':historicalMode?'Histórico · '+monthLabel:month==='all'&&['agenda','team','confirmation-flow'].includes(route.id)?'Todos os meses':monthLabel}</div></div>
   {(links.length>0||exportRows.length>0)&&<div className="flex flex-wrap gap-2 mt-4 no-print">{links.map(l=><Link key={l.path} to={{pathname:l.path,search:loc.search}} className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20">{l.label}<ArrowUpRight className="h-3.5 w-3.5"/></Link>)}{exportRows.length>0&&<button onClick={download} type="button" className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20"><Download className="h-4 w-4"/>Exportar base do recorte (CSV)</button>}</div>}
  </div>
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">{items.map(item=><div className="lagoa-kpi" key={item.label} style={{'--metric-accent':item.accent} as React.CSSProperties}><p className="text-xs font-semibold text-slate-500">{item.label}</p><p className="metric-value mt-2">{item.value}</p><p className="text-xs text-slate-500 mt-1 break-words">{item.note}</p></div>)}</div>
 </section>;
};
