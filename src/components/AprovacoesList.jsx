// src/components/AprovacoesList.jsx
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  CheckCircle,
  XCircle,
  Clock,
  Search,
  ShieldCheck,
  Copy,
  Check,
  Eye,
  Pencil,
  RotateCcw,
  FileText,
  Send,
  X,
  Loader2,
  ExternalLink,
  Paperclip,
  DollarSign,
  Ban,
  ClipboardCheck,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import ValidarAssinatura from './ValidarAssinatura';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function AprovacoesList() {
  const token = localStorage.getItem('tokenHidropag') || sessionStorage.getItem('tokenHidropag');
  const usuarioId = localStorage.getItem('usuarioId') || sessionStorage.getItem('usuarioId');
  const config = { headers: { Authorization: `Bearer ${token}` } };

  const [abaAtiva, setAbaAtiva] = useState('fila'); // 'fila' | 'historico' | 'validar'
  const [aprovacoes, setAprovacoes] = useState([]);
  const [notas, setNotas] = useState([]);
  const [carregando, setCarregando] = useState(true);

  // Filtros do Histórico
  const [busca, setBusca] = useState('');
  const [filtroDecisao, setFiltroDecisao] = useState('todas'); // 'todas' | '1' | '2'
  const [hashCopiado, setHashCopiado] = useState(null);

  // Estados de Ordenação e Paginação para o Histórico
  const [ordenacaoHistorico, setOrdenacaoHistorico] = useState({ campo: 'decidido_em', direcao: 'desc' });
  const [paginaAtualHistorico, setPaginaAtualHistorico] = useState(1);

  // Estados de Ordenação e Paginação para a Fila de Assinatura
  const [ordenacaoFila, setOrdenacaoFila] = useState({ campo: 'data_vencimento', direcao: 'asc' });
  const [paginaAtualFila, setPaginaAtualFila] = useState(1);

  const itensPorPagina = 15;

  // Seleção em lote na Fila de Assinatura
  const [notasSelecionadasLote, setNotasSelecionadasLote] = useState([]);
  const [processandoLote, setProcessandoLote] = useState(false);

  // Modal de Visualização de PDF
  const [pdfModal, setPdfModal] = useState(null); // { numero_nf, link_pdf }

  // Modal de Retificação (PUT /aprovacoes/:id)
  const [aprovacaoEditando, setAprovacaoEditando] = useState(null);
  const [formRetificacao, setFormRetificacao] = useState({ decisao: 1, observacao: '' });
  const [salvandoRetificacao, setSalvandoRetificacao] = useState(false);

  // Modal de Nova Assinatura na Fila (POST /aprovacoes)
  const [notaAnalisando, setNotaAnalisando] = useState(null);
  const [observacaoNova, setObservacaoNova] = useState('');
  const [processandoFila, setProcessandoFila] = useState(false);
  const [zoomPdf, setZoomPdf] = useState(100); // Estado para controlar a escala do PDF

  const carregarDados = async () => {
    try {
      setCarregando(true);
      const [resAprovacoes, resNotas] = await Promise.all([
        axios.get(`${API_URL}/aprovacoes`, config),
        axios.get(`${API_URL}/notas`, config),
      ]);

      setAprovacoes(Array.isArray(resAprovacoes.data) ? resAprovacoes.data : []);
      const listaNotas = Array.isArray(resNotas.data)
        ? resNotas.data
        : resNotas.data?.data || [];
      setNotas(listaNotas);
      setNotasSelecionadasLote([]);
    } catch (err) {
      console.error('Erro ao carregar central de aprovações:', err);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const notasMap = notas.reduce((acc, nota) => {
    acc[nota.id] = nota;
    return acc;
  }, {});

  const nomeFornecedor = (f) => {
    if (!f) return '-';
    if (typeof f === 'string') return f;
    return f.razao_social || f.nome_fantasia || f.nome || '-';
  };

  const formatarMoeda = (valor) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0);

  const renderVencimento = (dataStr, status) => {
    if (!dataStr) return '-';
    const dataSomente = String(dataStr).slice(0, 10);
    const [ano, mes, dia] = dataSomente.split('-');
    const dataFormatada = `${dia}/${mes}/${ano}`;

    const dataVenc = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const diffDias = Math.ceil((dataVenc - hoje) / (1000 * 60 * 60 * 24));

    if (Number(status) === 0) {
      if (diffDias < 0) {
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-red-50 text-red-700 border border-red-200" title="Vencido!">
            {dataFormatada}
          </span>
        );
      } else if (diffDias <= 7) {
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200" title="Vence em breve!">
            {dataFormatada}
          </span>
        );
      }
    }

    return <span className="text-hidrotec-4">{dataFormatada}</span>;
  };

  const copiarHash = (hash) => {
    if (!hash) return;
    navigator.clipboard.writeText(hash);
    setHashCopiado(hash);
    setTimeout(() => setHashCopiado(null), 2000);
  };

  // --- MÉTRICAS DE AUDITORIA ---
  const totalLiberado = aprovacoes
    .filter((a) => Number(a.decisao) === 1)
    .reduce((soma, a) => soma + Number(a.nota?.valor_total || notasMap[a.nota?.id]?.valor_total || 0), 0);

  const totalBloqueado = aprovacoes
    .filter((a) => Number(a.decisao) === 2)
    .reduce((soma, a) => soma + Number(a.nota?.valor_total || notasMap[a.nota?.id]?.valor_total || 0), 0);

  const totalAssinados = aprovacoes.filter((a) => Boolean(a.hash_assinatura)).length;
  const notasPendentes = notas.filter((n) => Number(n.status) === 0);

  // --- SELEÇÃO EM LOTE DA FILA ---
  const selecionarTodasFila = (e) => {
    if (e.target.checked) {
      const idsVisiveis = notasPaginadasFila.map((n) => n.id);
      setNotasSelecionadasLote(idsVisiveis);
    } else {
      setNotasSelecionadasLote([]);
    }
  };

  const toggleSelecionarNotaFila = (id) => {
    setNotasSelecionadasLote((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const aprovarSelecionadasEmLote = async () => {
    if (notasSelecionadasLote.length === 0) return;

    const confirmou = window.confirm(
      `Deseja realmente APROVAR em lote as ${notasSelecionadasLote.length} notas selecionadas?`
    );
    if (!confirmou) return;

    try {
      setProcessandoLote(true);
      await Promise.all(
        notasSelecionadasLote.map(async (idNota) => {
          await axios.post(
            `${API_URL}/aprovacoes`,
            {
              decisao: 1,
              observacao: 'Aprovação em lote',
              nota: idNota,
              usuario: usuarioId,
            },
            config
          );
        })
      );

      alert('Notas selecionadas aprovadas e carimbadas com sucesso!');
      setNotasSelecionadasLote([]);
      carregarDados();
    } catch (err) {
      console.error('Erro ao aprovar em lote:', err);
      alert('Ocorreu um erro ao processar a aprovação em lote.');
    } finally {
      setProcessandoLote(false);
    }
  };

  // --- RETIFICAR PARECER (PUT /aprovacoes/:id) ---
  const abrirRetificacao = (aprovacao) => {
    setAprovacaoEditando(aprovacao);
    setFormRetificacao({
      decisao: Number(aprovacao.decisao),
      observacao: aprovacao.observacao || '',
    });
  };

  const salvarRetificacao = async (e) => {
    e.preventDefault();
    if (!aprovacaoEditando) return;

    try {
      setSalvandoRetificacao(true);
      await axios.put(
        `${API_URL}/aprovacoes/${aprovacaoEditando.id}`,
        {
          decisao: Number(formRetificacao.decisao),
          observacao: formRetificacao.observacao,
        },
        config,
      );
      alert('Parecer retificado e carimbo do PDF atualizado com sucesso!');
      setAprovacaoEditando(null);
      carregarDados();
    } catch (err) {
      console.error('Erro ao retificar parecer:', err);
      alert('Erro ao retificar: ' + JSON.stringify(err.response?.data?.message || err.message));
    } finally {
      setSalvandoRetificacao(false);
    }
  };

  // --- ESTORNAR / REVOGAR APROVAÇÃO (DELETE /aprovacoes/:id) ---
  const estornarAprovacao = async (aprovacao) => {
    const numNf = aprovacao.nota?.numero_nf || '';
    const confirmou = window.confirm(
      `Deseja realmente ESTORNAR o parecer da NF ${numNf}?\n\nO carimbo será removido do PDF original e a nota voltará para Pendente.`,
    );
    if (!confirmou) return;

    try {
      await axios.delete(`${API_URL}/aprovacoes/${aprovacao.id}`, config);
      alert('Aprovação estornada! O PDF original foi restaurado.');
      carregarDados();
    } catch (err) {
      console.error('Erro ao estornar aprovação:', err);
      alert('Não foi possível estornar a aprovação.');
    }
  };

  // --- ASSINAR NOTA DA FILA (POST /aprovacoes) ---
  const processarParecerFila = async (decisao) => {
    if (!notaAnalisando) return;
    if (decisao === 2 && !observacaoNova.trim()) {
      alert('Informe o motivo da reprovação no campo de parecer.');
      return;
    }

    try {
      setProcessandoFila(true);
      await axios.post(
        `${API_URL}/aprovacoes`,
        {
          decisao: Number(decisao),
          observacao: observacaoNova,
          nota: notaAnalisando.id,
          usuario: usuarioId,
        },
        config,
      );

      alert(
        decisao === 1
          ? 'Nota aprovada e carimbada digitalmente!'
          : 'Nota reprovada e carimbada com parecer!',
      );
      setNotaAnalisando(null);
      setObservacaoNova('');
      carregarDados();
    } catch (err) {
      console.error('Erro ao registrar parecer:', err);
      alert('Erro ao gravar aprovação: ' + JSON.stringify(err.response?.data?.message || err.message));
    } finally {
      setProcessandoFila(false);
    }
  };

  // --- ORDENAÇÃO E FILTRAGEM DO HISTÓRICO ---
  const ordenarHistorico = (campo) => {
    setPaginaAtualHistorico(1);
    if (ordenacaoHistorico.campo === campo) {
      setOrdenacaoHistorico({ campo, direcao: ordenacaoHistorico.direcao === 'asc' ? 'desc' : 'asc' });
    } else {
      setOrdenacaoHistorico({ campo, direcao: 'asc' });
    }
  };

  const iconeOrdenacaoHistorico = (campo) => {
    if (ordenacaoHistorico.campo !== campo) return null;
    return ordenacaoHistorico.direcao === 'asc' 
      ? <ChevronUp size={14} className="inline ml-1 text-hidrotec-1" /> 
      : <ChevronDown size={14} className="inline ml-1 text-hidrotec-1" />;
  };

  const aprovacoesFiltradas = aprovacoes.filter((a) => {
    if (filtroDecisao !== 'todas' && String(a.decisao) !== filtroDecisao) {
      return false;
    }

    const notaCompleta = notasMap[a.nota?.id] || a.nota || {};
    const termo = busca.toLowerCase();

    return (
      String(notaCompleta.numero_nf || '').toLowerCase().includes(termo) ||
      String(a.usuario?.nome || '').toLowerCase().includes(termo) ||
      nomeFornecedor(notaCompleta.fornecedor).toLowerCase().includes(termo) ||
      String(a.hash_assinatura || '').toLowerCase().includes(termo)
    );
  });

  const aprovacoesOrdenadas = [...aprovacoesFiltradas].sort((a, b) => {
    let valorA;
    let valorB;

    const notaA = notasMap[a.nota?.id] || a.nota || {};
    const notaB = notasMap[b.nota?.id] || b.nota || {};

    if (ordenacaoHistorico.campo === 'numero_nf') {
      valorA = Number(notaA.numero_nf || 0);
      valorB = Number(notaB.numero_nf || 0);
    } else if (ordenacaoHistorico.campo === 'fornecedor') {
      valorA = nomeFornecedor(notaA.fornecedor);
      valorB = nomeFornecedor(notaB.fornecedor);
    } else if (ordenacaoHistorico.campo === 'valor_total') {
      valorA = Number(notaA.valor_total || 0);
      valorB = Number(notaB.valor_total || 0);
    } else if (ordenacaoHistorico.campo === 'gestor') {
      valorA = a.usuario?.nome || '';
      valorB = b.usuario?.nome || '';
    } else if (ordenacaoHistorico.campo === 'decidido_em') {
      valorA = new Date(a.decidido_em || 0).getTime();
      valorB = new Date(b.decidido_em || 0).getTime();
    } else if (ordenacaoHistorico.campo === 'decisao') {
      valorA = Number(a.decisao || 0);
      valorB = Number(b.decisao || 0);
    } else {
      valorA = a[ordenacaoHistorico.campo] ?? '';
      valorB = b[ordenacaoHistorico.campo] ?? '';
    }

    if (typeof valorA === 'string') {
      valorA = valorA.toLowerCase();
      valorB = valorB.toLowerCase();
    }

    if (valorA < valorB) return ordenacaoHistorico.direcao === 'asc' ? -1 : 1;
    if (valorA > valorB) return ordenacaoHistorico.direcao === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPaginasHistorico = Math.ceil(aprovacoesOrdenadas.length / itensPorPagina) || 1;
  const indiceInicioHistorico = (paginaAtualHistorico - 1) * itensPorPagina;
  const aprovacoesPaginadas = aprovacoesOrdenadas.slice(indiceInicioHistorico, indiceInicioHistorico + itensPorPagina);

  // --- ORDENAÇÃO E PAGINAÇÃO DA FILA ---
  const ordenarFila = (campo) => {
    setPaginaAtualFila(1);
    if (ordenacaoFila.campo === campo) {
      setOrdenacaoFila({ campo, direcao: ordenacaoFila.direcao === 'asc' ? 'desc' : 'asc' });
    } else {
      setOrdenacaoFila({ campo, direcao: 'asc' });
    }
  };

  const iconeOrdenacaoFila = (campo) => {
    if (ordenacaoFila.campo !== campo) return null;
    return ordenacaoFila.direcao === 'asc' 
      ? <ChevronUp size={14} className="inline ml-1 text-hidrotec-1" /> 
      : <ChevronDown size={14} className="inline ml-1 text-hidrotec-1" />;
  };

  const filaOrdenada = [...notasPendentes].sort((a, b) => {
    let valorA;
    let valorB;

    if (ordenacaoFila.campo === 'numero_nf') {
      valorA = Number(a.numero_nf || 0);
      valorB = Number(b.numero_nf || 0);
    } else if (ordenacaoFila.campo === 'fornecedor') {
      valorA = nomeFornecedor(a.fornecedor);
      valorB = nomeFornecedor(b.fornecedor);
    } else if (ordenacaoFila.campo === 'obra') {
      valorA = a.obra?.nome_obra || a.obra?.nome || '';
      valorB = b.obra?.nome_obra || b.obra?.nome || '';
    } else if (ordenacaoFila.campo === 'data_vencimento') {
      valorA = a.data_vencimento ? new Date(a.data_vencimento).getTime() : 0;
      valorB = b.data_vencimento ? new Date(b.data_vencimento).getTime() : 0;
    } else if (ordenacaoFila.campo === 'valor_total') {
      valorA = Number(a.valor_total || 0);
      valorB = Number(b.valor_total || 0);
    } else {
      valorA = a[ordenacaoFila.campo] ?? '';
      valorB = b[ordenacaoFila.campo] ?? '';
    }

    if (typeof valorA === 'string') {
      valorA = valorA.toLowerCase();
      valorB = valorB.toLowerCase();
    }

    if (valorA < valorB) return ordenacaoFila.direcao === 'asc' ? -1 : 1;
    if (valorA > valorB) return ordenacaoFila.direcao === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPaginasFila = Math.ceil(filaOrdenada.length / itensPorPagina) || 1;
  const indiceInicioFila = (paginaAtualFila - 1) * itensPorPagina;
  const notasPaginadasFila = filaOrdenada.slice(indiceInicioFila, indiceInicioFila + itensPorPagina);

  const inputCls =
    'w-full px-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-hidrotec-2 focus:ring-1 focus:ring-hidrotec-2 transition-all text-hidrotec-3 bg-white';

  return (
    <div className="w-full px-4 md:px-6 font-body pb-12">
      {/* Cabeçalho */}
      <header className="mb-6">
        <h1 className="text-3xl font-display font-semibold text-hidrotec-3 mb-1 flex items-center gap-2.5">
          <ClipboardCheck className="w-8 h-8 text-hidrotec-1" />
          Central de Aprovações e Auditoria
        </h1>
        <p className="text-sm text-hidrotec-4">
          Controle de assinaturas eletrônicas, histórico de decisões, retificações e validação de integridade.
        </p>
      </header>

      {/* Cards de Governança Financeira */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center text-green-600 shrink-0">
            <DollarSign size={22} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-hidrotec-4">
              TOTAL LIBERADO
            </p>
            <p className="text-lg font-display font-bold text-green-700 truncate">
              {formatarMoeda(totalLiberado)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center text-red-600 shrink-0">
            <Ban size={22} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-hidrotec-4">
              TOTAL BLOQUEADO
            </p>
            <p className="text-lg font-display font-bold text-red-700 truncate">
              {formatarMoeda(totalBloqueado)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-hidrotec-4">
              PDFs CARIMBADOS
            </p>
            <p className="text-2xl font-display font-bold text-hidrotec-3">{totalAssinados}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
            <Clock size={22} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-hidrotec-4">
              FILA PENDENTE
            </p>
            <p className="text-2xl font-display font-bold text-hidrotec-3">{notasPendentes.length}</p>
          </div>
        </div>
      </div>

      {/* Navegação por Abas (Fila de Assinatura primeiro) */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 p-1.5 rounded-2xl shadow-sm mb-6 w-fit">
        <button
          onClick={() => setAbaAtiva('fila')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase flex items-center gap-2 transition-all cursor-pointer ${
            abaAtiva === 'fila'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'text-hidrotec-4 hover:text-hidrotec-3'
          }`}
        >
          <Clock size={15} />
          Fila de Assinatura ({notasPendentes.length})
        </button>

        <button
          onClick={() => setAbaAtiva('historico')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase flex items-center gap-2 transition-all cursor-pointer ${
            abaAtiva === 'historico'
              ? 'bg-hidrotec-3 text-white shadow-sm'
              : 'text-hidrotec-4 hover:text-hidrotec-3'
          }`}
        >
          <ShieldCheck size={15} />
          Histórico & Carimbos ({aprovacoes.length})
        </button>

        <button
          onClick={() => setAbaAtiva('validar')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase flex items-center gap-2 transition-all cursor-pointer ${
            abaAtiva === 'validar'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-hidrotec-4 hover:text-hidrotec-3'
          }`}
        >
          <CheckCircle size={15} />
          Validar PDF / Hash
        </button>
      </div>

      {/* =================================================================== */}
      {/* ABA 1: FILA RÁPIDA DE ASSINATURA                                    */}
      {/* =================================================================== */}
      {abaAtiva === 'fila' && (
        <>
          {/* Barra de Ação em Lote (Aprovação em Massa) */}
          {notasSelecionadasLote.length > 0 && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-2xl p-3 px-5 flex items-center justify-between gap-4 shadow-sm animate-in fade-in">
              <div className="flex items-center gap-2 text-emerald-900 text-sm font-semibold">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <span><strong>{notasSelecionadasLote.length}</strong> nota(s) pendente(s) selecionada(s) para aprovação em massa.</span>
              </div>
              <button
                onClick={aprovarSelecionadasEmLote}
                disabled={processandoLote}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {processandoLote ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Aprovar Notas Selecionadas
              </button>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-6">
            <div className="overflow-x-auto min-h-[300px]">
              {notasPendentes.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-hidrotec-4">
                  <CheckCircle className="w-12 h-12 mb-3 text-emerald-400" strokeWidth={1.5} />
                  <p className="font-medium text-slate-700">Tudo em dia!</p>
                  <p className="text-sm">Não há notas fiscais aguardando assinatura no momento.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-hidrotec-4 bg-slate-50/60">
                      <th className="px-4 py-3 w-10 text-center">
                        <input
                          type="checkbox"
                          onChange={selecionarTodasFila}
                          checked={
                            notasPaginadasFila.length > 0 &&
                            notasPaginadasFila.every((n) => notasSelecionadasLote.includes(n.id))
                          }
                          className="rounded border-slate-300 text-hidrotec-1 focus:ring-hidrotec-1 w-4 h-4 cursor-pointer"
                          title="Selecionar todas as pendentes visíveis"
                        />
                      </th>
                      <th 
                        className="px-4 py-3 font-semibold cursor-pointer hover:text-hidrotec-1 transition-colors select-none"
                        onClick={() => ordenarFila('numero_nf')}
                      >
                        NF {iconeOrdenacaoFila('numero_nf')}
                      </th>
                      <th 
                        className="px-4 py-3 font-semibold cursor-pointer hover:text-hidrotec-1 transition-colors select-none"
                        onClick={() => ordenarFila('fornecedor')}
                      >
                        Fornecedor {iconeOrdenacaoFila('fornecedor')}
                      </th>
                      <th 
                        className="px-4 py-3 font-semibold cursor-pointer hover:text-hidrotec-1 transition-colors select-none"
                        onClick={() => ordenarFila('obra')}
                      >
                        Obra {iconeOrdenacaoFila('obra')}
                      </th>
                      <th 
                        className="px-4 py-3 font-semibold cursor-pointer hover:text-hidrotec-1 transition-colors select-none whitespace-nowrap"
                        onClick={() => ordenarFila('valor_total')}
                      >
                        Valor {iconeOrdenacaoFila('valor_total')}
                      </th>
                      <th 
                        className="px-4 py-3 font-semibold cursor-pointer hover:text-hidrotec-1 transition-colors select-none whitespace-nowrap"
                        onClick={() => ordenarFila('data_vencimento')}
                      >
                        Vencimento {iconeOrdenacaoFila('data_vencimento')}
                      </th>
                      <th className="px-4 py-3 font-semibold text-center">Anexo PDF</th>
                      <th className="px-4 py-3 font-semibold text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {notasPaginadasFila.map((n) => {
                      const estaSelecionada = notasSelecionadasLote.includes(n.id);

                      return (
                        <tr key={n.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={estaSelecionada}
                              onChange={() => toggleSelecionarNotaFila(n.id)}
                              className="rounded border-slate-300 text-hidrotec-1 focus:ring-hidrotec-1 w-4 h-4 cursor-pointer"
                            />
                          </td>
                          <td className="px-4 py-3 font-bold text-hidrotec-3">{n.numero_nf}</td>
                          <td className="px-4 py-3 text-slate-600 truncate max-w-[180px]" title={nomeFornecedor(n.fornecedor)}>{nomeFornecedor(n.fornecedor)}</td>
                          <td className="px-4 py-3 text-slate-700 truncate max-w-[180px]" title={n.obra?.nome_obra || n.obra?.nome}>
                            {n.obra?.nome_obra || n.obra?.nome || '-'}
                          </td>
                          <td className="px-4 py-3 font-bold text-hidrotec-3 whitespace-nowrap">
                            {formatarMoeda(n.valor_total)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {renderVencimento(n.data_vencimento, n.status)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {n.tem_anexo ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700">
                                <FileText size={12} /> Pronto p/ carimbo
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                                <Paperclip size={12} /> Sem PDF
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => {
                                setNotaAnalisando(n);
                                setObservacaoNova('');
                                setZoomPdf(100);
                              }}
                              className="px-3.5 py-1.5 bg-hidrotec-1 hover:bg-hidrotec-2 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                            >
                              Analisar & Assinar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Rodapé de Paginação da Fila */}
            {!carregando && filaOrdenada.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-slate-50/80 border-t border-slate-100 gap-4">
                <p className="text-xs text-hidrotec-4">
                  Mostrando de <span className="font-bold text-hidrotec-3">{indiceInicioFila + 1}</span> até <span className="font-bold text-hidrotec-3">{Math.min(indiceInicioFila + itensPorPagina, filaOrdenada.length)}</span> de <span className="font-bold text-hidrotec-3">{filaOrdenada.length}</span> notas pendentes
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPaginaAtualFila(prev => Math.max(prev - 1, 1))}
                    disabled={paginaAtualFila === 1}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={14} /> Anterior
                  </button>

                  <span className="text-xs font-semibold px-3 py-1 bg-white border border-slate-200 rounded-xl text-hidrotec-3">
                    Página {paginaAtualFila} de {totalPaginasFila}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPaginaAtualFila(prev => Math.min(prev + 1, totalPaginasFila))}
                    disabled={paginaAtualFila === totalPaginasFila}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    Próxima <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* ABA 2: HISTÓRICO DE AUDITORIA E CARIMBOS                            */}
      {/* =================================================================== */}
      {abaAtiva === 'historico' && (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm mb-6 flex flex-col md:flex-row items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por NF, gestor, fornecedor ou hash SHA-256..."
                value={busca}
                onChange={(e) => { setBusca(e.target.value); setPaginaAtualHistorico(1); }}
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-hidrotec-2 bg-white"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={filtroDecisao}
                onChange={(e) => { setFiltroDecisao(e.target.value); setPaginaAtualHistorico(1); }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white text-hidrotec-3 focus:outline-none focus:border-hidrotec-2 cursor-pointer"
              >
                <option value="todas">Todas as Decisões</option>
                <option value="1">Somente Aprovadas</option>
                <option value="2">Somente Reprovadas</option>
              </select>

              <button
                onClick={carregarDados}
                className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:text-hidrotec-3 border border-slate-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Atualizar lista"
              >
                <RotateCcw size={14} /> Atualizar
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-6">
            <div className="overflow-x-auto min-h-[300px]">
              {carregando ? (
                <div className="flex flex-col items-center justify-center h-64 text-hidrotec-1">
                  <Loader2 className="w-8 h-8 animate-spin mb-3" />
                  <p className="text-sm text-hidrotec-4">Carregando registros de auditoria...</p>
                </div>
              ) : aprovacoesPaginadas.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-hidrotec-4">
                  <ShieldCheck className="w-12 h-12 mb-3 text-slate-300" strokeWidth={1.5} />
                  <p className="font-medium">Nenhum registro de aprovação encontrado.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-hidrotec-4 bg-slate-50/60">
                      <th 
                        className="px-4 py-3 font-semibold cursor-pointer hover:text-hidrotec-1 transition-colors select-none"
                        onClick={() => ordenarHistorico('numero_nf')}
                      >
                        Nota / Fornecedor {iconeOrdenacaoHistorico('numero_nf')}
                      </th>
                      <th 
                        className="px-4 py-3 font-semibold cursor-pointer hover:text-hidrotec-1 transition-colors select-none whitespace-nowrap"
                        onClick={() => ordenarHistorico('valor_total')}
                      >
                        Valor {iconeOrdenacaoHistorico('valor_total')}
                      </th>
                      <th 
                        className="px-4 py-3 font-semibold cursor-pointer hover:text-hidrotec-1 transition-colors select-none"
                        onClick={() => ordenarHistorico('gestor')}
                      >
                        Gestor / Data {iconeOrdenacaoHistorico('gestor')}
                      </th>
                      <th 
                        className="px-4 py-3 font-semibold text-center cursor-pointer hover:text-hidrotec-1 transition-colors select-none"
                        onClick={() => ordenarHistorico('decisao')}
                      >
                        Decisão {iconeOrdenacaoHistorico('decisao')}
                      </th>
                      <th className="px-4 py-3 font-semibold">Assinatura Eletrônica</th>
                      <th className="px-4 py-3 font-semibold">Parecer</th>
                      <th className="px-4 py-3 font-semibold text-right">Auditoria</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {aprovacoesPaginadas.map((a) => {
                      const notaCompleta = notasMap[a.nota?.id] || a.nota || {};
                      const aprovado = Number(a.decisao) === 1;

                      return (
                        <tr key={a.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-bold text-hidrotec-3">
                              NF {notaCompleta.numero_nf || '-'}
                            </p>
                            <p
                              className="text-xs text-hidrotec-4 truncate max-w-[180px]"
                              title={nomeFornecedor(notaCompleta.fornecedor)}
                            >
                              {nomeFornecedor(notaCompleta.fornecedor)}
                            </p>
                          </td>

                          <td className="px-4 py-3 font-bold text-hidrotec-3 whitespace-nowrap">
                            {formatarMoeda(notaCompleta.valor_total)}
                          </td>

                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-700">{a.usuario?.nome || 'Gestor'}</p>
                            <p className="text-[11px] text-slate-400">
                              {a.decidido_em
                                ? new Date(a.decidido_em).toLocaleString('pt-BR')
                                : '-'}
                            </p>
                          </td>

                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            {aprovado ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-green-50 text-green-700">
                                <CheckCircle size={12} /> Aprovado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-red-50 text-red-700">
                                <XCircle size={12} /> Reprovado
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3">
                            {a.hash_assinatura ? (
                              <div className="flex items-center gap-2">
                                <div>
                                  <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-emerald-700">
                                    <ShieldCheck size={13} />
                                    {a.carimbo?.codigoAutenticacao ||
                                      String(a.id).slice(0, 8).toUpperCase()}
                                  </span>
                                  <p
                                    className="text-[10px] font-mono text-slate-400 truncate max-w-[130px]"
                                    title={a.hash_assinatura}
                                  >
                                    {a.hash_assinatura}
                                  </p>
                                </div>
                                <button
                                  onClick={() => copiarHash(a.hash_assinatura)}
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 transition-colors cursor-pointer"
                                  title="Copiar Hash SHA-256"
                                >
                                  {hashCopiado === a.hash_assinatura ? (
                                    <Check size={13} className="text-emerald-600" />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Sem anexo PDF</span>
                            )}
                          </td>

                          <td
                            className="px-4 py-3 text-xs text-slate-600 truncate max-w-[160px]"
                            title={a.observacao}
                          >
                            {a.observacao || '-'}
                          </td>

                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {notaCompleta.link_pdf && (
                                <button
                                  onClick={() =>
                                    setPdfModal({
                                      numero_nf: notaCompleta.numero_nf,
                                      link_pdf: notaCompleta.link_pdf,
                                    })
                                  }
                                  className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors cursor-pointer"
                                  title="Ver PDF com Carimbo"
                                >
                                  <Eye size={15} />
                                </button>
                              )}

                              <button
                                onClick={() => abrirRetificacao(a)}
                                className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors cursor-pointer"
                                title="Retificar Parecer / Decisão"
                              >
                                <Pencil size={15} />
                              </button>

                              <button
                                onClick={() => estornarAprovacao(a)}
                                className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                                title="Estornar Aprovação (Remover Carimbo)"
                              >
                                <RotateCcw size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Rodapé de Paginação do Histórico */}
            {!carregando && aprovacoesFiltradas.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-slate-50/80 border-t border-slate-100 gap-4">
                <p className="text-xs text-hidrotec-4">
                  Mostrando de <span className="font-bold text-hidrotec-3">{indiceInicioHistorico + 1}</span> até <span className="font-bold text-hidrotec-3">{Math.min(indiceInicioHistorico + itensPorPagina, aprovacoesFiltradas.length)}</span> de <span className="font-bold text-hidrotec-3">{aprovacoesFiltradas.length}</span> registros
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPaginaAtualHistorico(prev => Math.max(prev - 1, 1))}
                    disabled={paginaAtualHistorico === 1}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={14} /> Anterior
                  </button>

                  <span className="text-xs font-semibold px-3 py-1 bg-white border border-slate-200 rounded-xl text-hidrotec-3">
                    Página {paginaAtualHistorico} de {totalPaginasHistorico}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPaginaAtualHistorico(prev => Math.min(prev + 1, totalPaginasHistorico))}
                    disabled={paginaAtualHistorico === totalPaginasHistorico}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    Próxima <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* ABA 3: VALIDADOR DE PDF / HASH INTEGRADO                            */}
      {/* =================================================================== */}
      {abaAtiva === 'validar' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-2">
          <ValidarAssinatura />
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: VISUALIZAR PDF CARIMBADO                                     */}
      {/* =================================================================== */}
      {pdfModal && (
        <div className="fixed inset-0 w-screen h-screen bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[1000] p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl h-[90vh] shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-display font-bold text-lg text-hidrotec-3">
                Documento Auditado — NF {pdfModal.numero_nf}
              </h3>
              <div className="flex items-center gap-4">
                <a
                  href={pdfModal.link_pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                >
                  <ExternalLink size={14} /> Abrir / Baixar PDF
                </a>
                <button
                  onClick={() => setPdfModal(null)}
                  className="text-slate-400 hover:text-hidrotec-3 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100">
              <iframe
                src={`${pdfModal.link_pdf}#toolbar=1`}
                title={`PDF NF ${pdfModal.numero_nf}`}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: RETIFICAR PARECER (PUT /aprovacoes/:id)                      */}
      {/* =================================================================== */}
      {aprovacaoEditando && (
        <div className="fixed inset-0 w-screen h-screen bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[1000] p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-display font-bold text-lg text-hidrotec-3 flex items-center gap-2">
                <Pencil className="w-5 h-5 text-amber-600" />
                Retificar Parecer — NF {aprovacaoEditando.nota?.numero_nf}
              </h3>
              <button
                onClick={() => setAprovacaoEditando(null)}
                className="text-slate-400 hover:text-hidrotec-3 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={salvarRetificacao} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-hidrotec-4 uppercase tracking-wider mb-2">
                  Nova Decisão
                </label>
                <select
                  value={formRetificacao.decisao}
                  onChange={(e) =>
                    setFormRetificacao((prev) => ({ ...prev, decisao: Number(e.target.value) }))
                  }
                  className={`${inputCls} cursor-pointer`}
                >
                  <option value={1}>1 — Aprovado para Pagamento</option>
                  <option value={2}>2 — Reprovado pelo Gestor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-hidrotec-4 uppercase tracking-wider mb-2">
                  Observação / Justificativa da Retificação
                </label>
                <textarea
                  rows="4"
                  value={formRetificacao.observacao}
                  onChange={(e) =>
                    setFormRetificacao((prev) => ({ ...prev, observacao: e.target.value }))
                  }
                  className={`${inputCls} resize-none`}
                  required={Number(formRetificacao.decisao) === 2}
                  placeholder="Informe o parecer atualizado que será reimpresso no PDF..."
                />
              </div>

              <p className="text-[11px] text-slate-500 bg-amber-50 border border-amber-100 p-3 rounded-xl">
                Ao salvar, o sistema substituirá automaticamente a faixa de assinatura no PDF e gerará um novo Hash SHA-256.
              </p>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAprovacaoEditando(null)}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoRetificacao}
                  className="px-5 py-2 text-sm font-bold rounded-xl bg-hidrotec-1 hover:bg-hidrotec-2 text-white flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {salvandoRetificacao ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  Atualizar Carimbo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ANALISAR & ASSINAR NOTA DA FILA (COM ZOOM ESCALADO CORRETO)  */}
      {/* =================================================================== */}
      {notaAnalisando && (
        <div className="fixed inset-0 w-screen h-screen bg-slate-900/75 backdrop-blur-sm flex justify-center items-center z-[1000] p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div>
                <h3 className="font-display font-bold text-lg text-hidrotec-3">
                  NF {notaAnalisando.numero_nf} — {nomeFornecedor(notaAnalisando.fornecedor)}
                </h3>
                <p className="text-xs text-hidrotec-4">
                  Valor: <strong>{formatarMoeda(notaAnalisando.valor_total)}</strong> • Obra:{' '}
                  {notaAnalisando.obra?.nome_obra || '-'}
                </p>
              </div>
              <button
                onClick={() => setNotaAnalisando(null)}
                className="text-slate-400 hover:text-hidrotec-3 cursor-pointer p-2 rounded-xl hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-1 overflow-hidden flex-col md:flex-row relative">
              
              {/* Lado Esquerdo: Visualizador do PDF com Scale Real */}
              <div className="w-full md:w-2/3 bg-slate-100 h-1/2 md:h-full relative overflow-hidden flex flex-col">
                
                {/* Barra Flutuante de Zoom (Limpa e com - e +) */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-slate-900/85 backdrop-blur-md text-white px-3 py-1.5 rounded-full shadow-lg flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setZoomPdf((prev) => Math.max(prev - 25, 50))}
                    className="p-1 hover:text-hidrotec-2 transition-colors cursor-pointer font-bold text-xs"
                    title="Diminuir Zoom"
                  >
                    <ZoomOut size={16} />
                  </button>
                  <span className="text-xs font-mono font-bold w-12 text-center">{zoomPdf}%</span>
                  <button
                    type="button"
                    onClick={() => setZoomPdf((prev) => Math.min(prev + 25, 250))}
                    className="p-1 hover:text-hidrotec-2 transition-colors cursor-pointer font-bold text-xs"
                    title="Aumentar Zoom"
                  >
                    <ZoomIn size={16} />
                  </button>
                </div>

                <div className="flex-1 overflow-auto p-4 flex items-start justify-center">
                  {notaAnalisando.link_pdf ? (
                    <div 
                      className="transition-all duration-150 bg-white shadow-md rounded-lg overflow-hidden"
                      style={{ 
                        width: '100%', 
                        height: '100%', 
                        transform: `scale(${zoomPdf / 100})`, 
                        transformOrigin: 'top center' 
                      }}
                    >
                      <iframe
                        src={`${notaAnalisando.link_pdf}#toolbar=0`}
                        title="Pré-visualização NF"
                        className="w-full h-full border-0"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                      <FileText className="w-12 h-12 mb-2" />
                      <p className="text-sm">Esta nota fiscal não possui PDF anexado.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Lado Direito: Parecer e Ações */}
              <div className="w-full md:w-1/3 p-6 flex flex-col gap-4 bg-slate-50 border-l border-slate-100 overflow-y-auto">
                <label className="text-xs font-bold uppercase tracking-wider text-hidrotec-4">
                  Parecer do Gestor:
                </label>
                <textarea
                  className={`${inputCls} h-36 resize-none`}
                  placeholder="Escreva o parecer que será gravado no carimbo do PDF (obrigatório ao reprovar)..."
                  value={observacaoNova}
                  onChange={(e) => setObservacaoNova(e.target.value)}
                />

                <div className="flex gap-2 mt-auto">
                  <button
                    type="button"
                    disabled={processandoFila}
                    onClick={() => processarParecerFila(2)}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" /> Reprovar
                  </button>
                  <button
                    type="button"
                    disabled={processandoFila}
                    onClick={() => processarParecerFila(1)}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {processandoFila ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                    Aprovar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}