import React, { useState } from 'react';
import {
  CircleDollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Layers,
  Building,
  Users,
  UserCheck,
  ShieldAlert,
  Download,
  Info,
  CalendarDays,
  Sparkles,
  BarChart3,
  Percent
} from 'lucide-react';
import { BIDataset } from '../../types/bi';

type ChartPoint = { id: string; label: string; short: string; sub: string; normal: number; additional: number; total: number };
const chartMoney = (value:number) => value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const compactMoney = (value:number) => value.toLocaleString('pt-BR',{style:'currency',currency:'BRL',notation:'compact',maximumFractionDigits:1});
const PLOT_HEIGHT=224;
const NORMAL_COLOR='#344a76';
const ADDITIONAL_COLOR='#ef842f';

// Explicit pixel geometry: percentage heights inside auto-sized flex columns collapse.
export function financialChartGeometry(points:ChartPoint[],height=PLOT_HEIGHT){
 const positive=(p:ChartPoint)=>Math.max(0,p.normal)+Math.max(0,p.additional);
 const negative=(p:ChartPoint)=>Math.min(0,p.normal)+Math.min(0,p.additional);
 const high=points.reduce((v,p)=>Math.max(v,positive(p)),0);
 const low=points.reduce((v,p)=>Math.min(v,negative(p)),0);
 const maximum=high===0&&low===0?1:high;
 const span=maximum-low;
 const y=(v:number)=>(maximum-v)/span*height;
 const baseline=y(0);
 const bars=points.map(p=>{
  let pos=0,neg=0;
  const segments=[p.normal,p.additional].map((v,i)=>{
   const start=v>=0?pos:neg;
   const end=start+v;
   if(v>=0)pos=end;else neg=end;
   return {top:Math.min(y(start),y(end)),height:Math.abs(y(start)-y(end)),color:i===0?NORMAL_COLOR:ADDITIONAL_COLOR};
  });
  return {id:p.id,segments};
 });
 const ticks=Array.from({length:5},(_,i)=>{const v=maximum-span*i/4;return {value:v,top:y(v)};});
 return {baseline,bars,ticks,high,low};
}

const FinancialBarChart:React.FC<{points:ChartPoint[];reference?:string;daily?:boolean}>=({points,reference,daily=false})=>{
 const [activeId,setActiveId]=useState<string|null>(null);
 const [hoverId,setHoverId]=useState<string|null>(null);
 if(!points.length)return <div role="status" className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600">Nenhum registro financeiro encontrado para o período e os filtros selecionados.</div>;
 const active=points.find(p=>p.id===(hoverId??activeId))??points.find(p=>p.id===reference)??points[points.length-1];
 const geometry=financialChartGeometry(points);
 const colWidth=daily?46:76;
 return <div className="mt-5">
  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600"><span>Valores em reais · selecione uma barra para consultar os detalhes.</span><div className="flex gap-4"><span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm" style={{background:NORMAL_COLOR}}/>Reserva Normal</span><span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm" style={{background:ADDITIONAL_COLOR}}/>Adicional</span></div></div>
  <div className="mt-4 flex items-start gap-2">
   <div className="relative shrink-0 text-[10px] font-medium text-slate-500" style={{height:PLOT_HEIGHT,width:78,marginTop:12}} aria-hidden="true">
    {geometry.ticks.map((t,i)=><span key={i} className="absolute right-1 whitespace-nowrap" style={{top:t.top,transform:'translateY(-50%)'}}>{geometry.high===0&&geometry.low===0?(i===4?'R$ 0':''):compactMoney(t.value)}</span>)}
   </div>
   <div className="min-w-0 flex-1 overflow-x-auto pb-3" tabIndex={0} aria-label="Área de rolagem horizontal do gráfico">
    <div className="relative" style={{minWidth:Math.max(points.length*colWidth,220),paddingTop:12}}>
     <div className="relative flex items-start" style={{height:PLOT_HEIGHT}}>
      {geometry.ticks.map((t,i)=><div key={i} className="absolute inset-x-0 border-t border-slate-100 pointer-events-none" style={{top:t.top}}/>)}
      <div className="absolute inset-x-0 border-t border-slate-400 pointer-events-none" style={{top:geometry.baseline}}/>
      {points.map((p,i)=><button key={p.id} type="button" aria-label={p.label+': '+chartMoney(p.total)+'. Normal: '+chartMoney(p.normal)+'. Adicional: '+chartMoney(p.additional)} aria-pressed={active.id===p.id} title={p.label+' · '+chartMoney(p.total)} onClick={()=>setActiveId(p.id)} onFocus={()=>setActiveId(p.id)} onMouseEnter={()=>setHoverId(p.id)} onMouseLeave={()=>setHoverId(null)} className={'relative flex-1 rounded-md outline-offset-2 '+(active.id===p.id?'bg-blue-50/70':'hover:bg-slate-50')} style={{height:PLOT_HEIGHT,minWidth:colWidth}}>
       {geometry.bars[i].segments.map((s,j)=>s.height>0?<span key={j} className="absolute left-[18%] w-[64%] rounded-sm" style={{top:s.top,height:s.height,background:s.color}}/>:null)}
       {p.normal===0&&p.additional===0&&<span className="absolute left-[18%] w-[64%] border-t border-slate-400" style={{top:geometry.baseline}}/>}
      </button>)}
     </div>
     <div className="flex items-start">{points.map(p=><div key={p.id} className={'flex-1 min-w-0 text-center pt-2 text-[10px] '+(active.id===p.id?'font-extrabold text-blue-800':'font-medium text-slate-600')} style={{minWidth:colWidth}}><span className="block">{p.short}</span><span className="block text-[9px] text-slate-500">{p.sub}</span>{!daily&&<span className="block text-[9px] mt-1 truncate" title={chartMoney(p.total)}>{compactMoney(p.total)}</span>}</div>)}</div>
    </div>
   </div>
  </div>
  <div className="mt-3 grid gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4 sm:grid-cols-3" aria-live="polite">
   <div><p className="text-xs font-semibold text-slate-600">{active.label} · Total</p><p className="text-lg font-extrabold text-slate-900 break-words">{chartMoney(active.total)}</p></div>
   <div><p className="text-xs font-semibold text-slate-600">Reserva Normal</p><p className="font-bold text-indigo-700 break-words">{chartMoney(active.normal)}</p></div>
   <div><p className="text-xs font-semibold text-slate-600">Adicional</p><p className="font-bold text-amber-700 break-words">{chartMoney(active.additional)}</p></div>
  </div>
 </div>;
};

interface FinancialViewProps {
  dataset: BIDataset;
}

export const FinancialView: React.FC<FinancialViewProps> = ({ dataset }) => {
  const fin = dataset.financialData;

  const [selectedDimension, setSelectedDimension] = useState<'hotel' | 'consultor' | 'sdr'>('hotel');
  const [tableSortOrder, setTableSortOrder] = useState<'desc' | 'asc'>('desc');

  const formatBRL = (val: number): string => {
    return (val || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const formatBRLCompact = (val: number): string => {
    if (val >= 1_000_000) return `R$ ${(val / 1_000_000).toFixed(2).replace('.', ',')}M`;
    if (val >= 1_000) return `R$ ${(val / 1_000).toFixed(1).replace('.', ',')}k`;
    return formatBRL(val);
  };

  if (!fin) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-amber-900">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600 mb-2" />
        <h3 className="font-bold text-sm">Dados Financeiros em Processamento</h3>
        <p className="text-xs text-amber-700 mt-1">
          Aguarde a conclusão da sincronização dos valores da planilha.
        </p>
      </div>
    );
  }

  const { summary, monthlyFlow, dailyFlow, porHotel, porConsultor, porSdr, auditFinanceiro } = fin;

  // Ordenação da Tabela Gerencial
  const sortedTableData = (() => {
    const list = [...monthlyFlow];
    if (tableSortOrder === 'desc') {
      return list.reverse();
    }
    return list;
  })();

  // Download da Tabela em CSV
  const handleExportCSV = () => {
    const headers = [
      'Mês / Ano',
      'Rótulo',
      'Valor Reserva Normal (R$)',
      'Valor Adicional (R$)',
      'Valor Total (R$)',
      'Participação Adicionais (%)',
      'Variação Mensal MoM (%)'
    ];

    const rows = sortedTableData.map(m => [
      m.mesAno,
      `"${m.label}"`,
      m.valorNormal.toFixed(2).replace('.', ','),
      m.valorAdicional.toFixed(2).replace('.', ','),
      m.valorTotal.toFixed(2).replace('.', ','),
      `${m.percentualAdicional.toFixed(1).replace('.', ',')}%`,
      m.variacaoMensalPct !== null ? `${m.variacaoMensalPct.toFixed(1).replace('.', ',')}%` : '-'
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `LAGOA_BI_Vendas_Valores_${summary.mesReferencia}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const monthlyPoints:ChartPoint[] = [...monthlyFlow].sort((a,b)=>a.mesAno.localeCompare(b.mesAno)).map(m=>({id:m.mesAno,label:m.label,short:m.label.split('/')[0].slice(0,3),sub:m.mesAno.slice(0,4),normal:m.valorNormal,additional:m.valorAdicional,total:m.valorTotal}));
  const dailyPoints:ChartPoint[] = [...dailyFlow].sort((a,b)=>a.dataIso.localeCompare(b.dataIso)).map(d=>({id:d.dataIso,label:d.dataStr+' · '+d.diaSemana,short:d.dataIso.slice(8,10),sub:d.diaSemana,normal:d.valorNormal,additional:d.valorAdicional,total:d.valorTotal}));

  return (
    <div className="space-y-6">
      {/* Top Banner Executivo */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white tracking-wide uppercase shadow-xs">
                <CircleDollarSign className="h-3.5 w-3.5" />
                Vendas em Valores (R$)
              </span>
              <span className="text-slate-300 font-bold">·</span>
              <span className="text-xs font-semibold text-slate-500">
                Mês de Referência:
              </span>
              <span className="text-sm font-extrabold text-slate-900">
                {summary.mesReferenciaLabel}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 leading-relaxed max-w-3xl">
              Faturamento consolidado das reservas confirmadas e complementos adicionais registrados no período.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 text-xs">
            <div className="rounded-lg bg-slate-50 px-3 py-2 border border-slate-200 text-slate-700 shadow-2xs">
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Exercício</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {summary.acumuladoAnoLabel}
              </span>
            </div>
            <div className="rounded-lg bg-emerald-50 px-3 py-2 border border-emerald-200 text-emerald-950 shadow-2xs">
              <span className="text-emerald-700 block text-[10px] uppercase font-semibold">Total Acumulado</span>
              <span className="font-bold text-emerald-800 tabular-nums font-mono">
                {formatBRLCompact(summary.acumuladoAno)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid de 5 Cards KPIs Principais */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* 1. Faturamento Total do Mês */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs relative overflow-hidden">
          <div className="absolute top-0 right-0 left-0 h-1 bg-blue-600" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold text-slate-600">Total do Mês (R$)</span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <CircleDollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums">
              {formatBRL(summary.valorTotalMes)}
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs">
              {summary.valorTotalMesAnterior <= 0 ? <span className="text-slate-500">Sem base percentual</span> : summary.variacaoMesAnteriorPct >= 0 ? (
                <div className="flex items-center gap-0.5 text-emerald-700 font-bold tabular-nums">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>+{summary.variacaoMesAnteriorPct.toFixed(1)}%</span>
                </div>
              ) : (
                <div className="flex items-center gap-0.5 text-rose-700 font-bold tabular-nums">
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>{summary.variacaoMesAnteriorPct.toFixed(1)}%</span>
                </div>
              )}
              <span className="text-slate-500">vs mês anterior</span>
            </div>
          </div>
        </div>

        {/* 2. Reserva Normal (R$) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs relative overflow-hidden">
          <div className="absolute top-0 right-0 left-0 h-1 bg-indigo-600" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold text-slate-600">Reserva Normal (R$)</span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Building className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-extrabold tracking-tight text-indigo-950 font-mono tabular-nums">
              {formatBRL(summary.valorNormalMes)}
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">
                {summary.valorTotalMes > 0 
                  ? `${((summary.valorNormalMes / summary.valorTotalMes) * 100).toFixed(1)}%` 
                  : '0%'}
              </span>
              <span>do total mensal</span>
            </div>
          </div>
        </div>

        {/* 3. Adicional (R$) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs relative overflow-hidden">
          <div className="absolute top-0 right-0 left-0 h-1 bg-amber-500" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold text-slate-600">Adicional (R$)</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-extrabold tracking-tight text-amber-900 font-mono tabular-nums">
              {formatBRL(summary.valorAdicionalMes)}
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <span className="font-semibold text-amber-700">Complementos</span>
              <span>sem novos casais</span>
            </div>
          </div>
        </div>

        {/* 4. Participação de Adicionais (%) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs relative overflow-hidden">
          <div className="absolute top-0 right-0 left-0 h-1 bg-violet-600" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold text-slate-600">Part. Adicionais (%)</span>
            <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
              <Percent className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-extrabold tracking-tight text-violet-950 font-mono tabular-nums">
              {summary.participacaoAdicionalMes.toFixed(1)}%
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Impacto sobre o faturamento
            </div>
          </div>
        </div>

        {/* 5. Acumulado do Ano (R$) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs relative overflow-hidden">
          <div className="absolute top-0 right-0 left-0 h-1 bg-emerald-600" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold text-slate-600">Acumulado do Ano</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-extrabold tracking-tight text-emerald-950 font-mono tabular-nums">
              {formatBRL(summary.acumuladoAno)}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {summary.acumuladoAnoLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Gráfico 1: Evolução Mensal Empilhada (Normal vs Adicional) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Evolução Mensal do Faturamento Registrado (Reserva Normal vs Adicional)
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Composição empilhada por data de confirmação (Coluna A). Histórico mensal preservado pelos filtros de hotel e equipe.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs bg-indigo-600" />
              <span className="text-slate-700">Reserva Normal</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs bg-amber-400" />
              <span className="text-slate-700">Adicional</span>
            </div>
          </div>
        </div>

        <FinancialBarChart points={monthlyPoints} reference={summary.mesReferencia}/>
      </div>

      {/* Gráfico 2: Evolução Diária no Mês Selecionado */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div><div className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-indigo-600"/><h3 className="text-sm font-bold text-slate-900">Evolução diária do faturamento — {summary.mesReferenciaLabel}</h3></div><p className="mt-1 text-xs text-slate-500">Valores registrados por data de confirmação, com composição de reservas normais e adicionais.</p></div>
          <div className="text-xs font-semibold text-slate-700">Dias com registros: <span className="font-bold text-indigo-700">{dailyPoints.length}</span></div>
        </div>
        <FinancialBarChart key={summary.mesReferencia} points={dailyPoints} daily/>
      </div>

      {/* Seção 3: Detalhamento por Dimensão (Hotel, Consultor, SDR) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Detalhamento de Faturamento por Dimensão
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Contribuição de cada Hotel, Consultor e SDR no faturamento acumulado.
            </p>
          </div>

          {/* Dimension Selector Tabs */}
          <div className="flex items-center rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSelectedDimension('hotel')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                selectedDimension === 'hotel'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Building className="h-3.5 w-3.5" />
                <span>Por Hotel</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSelectedDimension('consultor')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                selectedDimension === 'consultor'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                <span>Por Consultor</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSelectedDimension('sdr')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                selectedDimension === 'sdr'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Por SDR</span>
              </div>
            </button>
          </div>
        </div>

        {/* Dimension Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Nome / Identificação</th>
                <th className="py-2.5 px-3 text-right">Reserva Normal (R$)</th>
                <th className="py-2.5 px-3 text-right">Adicional (R$)</th>
                <th className="py-2.5 px-3 text-right">Total Faturamento (R$)</th>
                <th className="py-2.5 px-3 text-right">Part. (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(selectedDimension === 'hotel' ? porHotel : selectedDimension === 'consultor' ? porConsultor : porSdr).map((item) => (
                <tr key={item.nome} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3 font-medium text-slate-900">
                    {item.nome}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-indigo-700 font-semibold tabular-nums">
                    {formatBRL(item.valorNormal)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-amber-700 font-semibold tabular-nums">
                    {formatBRL(item.valorAdicional)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-950 font-bold tabular-nums">
                    {formatBRL(item.valorTotal)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-slate-700 tabular-nums">
                    {item.percentual.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Seção 4: Tabela Gerencial Financeira com Exportação CSV */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Tabela Gerencial Financeira — Histórico Mensal
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Auditoria consolidada: Reserva Normal + Adicional = Total do Mês.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTableSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
            >
              Ordem: {tableSortOrder === 'desc' ? 'Mais Recente Primeiro' : 'Cronológica'}
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Mês / Ano</th>
                <th className="py-2.5 px-3 text-right">Valor Reserva Normal</th>
                <th className="py-2.5 px-3 text-right">Valor Adicional</th>
                <th className="py-2.5 px-3 text-right">Valor Total (R$)</th>
                <th className="py-2.5 px-3 text-right">Part. Adicionais</th>
                <th className="py-2.5 px-3 text-right">Variação Mensal (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedTableData.map((m) => {
                const isCurrent = m.mesAno === summary.mesReferencia;
                return (
                  <tr
                    key={m.mesAno}
                    className={`hover:bg-slate-50 transition-colors ${
                      isCurrent ? 'bg-blue-50/60 font-semibold' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{m.label}</span>
                        {isCurrent && (
                          <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
                            Ativo
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-indigo-700 tabular-nums">
                      {formatBRL(m.valorNormal)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-amber-700 tabular-nums">
                      {formatBRL(m.valorAdicional)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-950 font-bold tabular-nums">
                      {formatBRL(m.valorTotal)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {m.percentualAdicional.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {m.variacaoMensalPct !== null ? (
                        <span
                          className={`font-semibold ${
                            m.variacaoMensalPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {m.variacaoMensalPct >= 0 ? '+' : ''}{m.variacaoMensalPct.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
