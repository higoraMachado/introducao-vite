
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

import {
  Bot,
  X,
  Minus,
  Send,
  Trash2,
  Sparkles,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  Package,
  Lightbulb,
  LoaderCircle,
  UserRound,
  ChevronRight,
  Clock,
  Wallet,
  BarChart3,
  CheckCircle,
  CalendarX,
  DollarSign,
  Percent,
  Scissors,
  Info,
} from "lucide-react";

import "./AssistenteIA.css";

// ==========================================
// CONFIGURAÇÕES
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:3333"
).replace(/\/+$/, "");

const LIMITE_HISTORICO = 20;
const LIMITE_MENSAGEM = 8000;
const LIMITE_TOTAL_HISTORICO = 24000;

// ==========================================
// IDENTIFICAR USUÁRIO LOGADO
// ==========================================

function obterUsuarioLogado() {
  try {
    const usuario = JSON.parse(
      localStorage.getItem("usuario") || "null"
    );

    const token = localStorage.getItem("token");

    const tipo = Number(usuario?.usuario_tipo);

    if (!usuario || !token || ![1, 2].includes(tipo)) {
      return null;
    }

    return {
      ...usuario,

      tipo,

      token,

      perfil:
        tipo === 1
          ? "administrador"
          : "barbeiro",

      primeiroNome:
        String(usuario.usuario_nome || "")
          .trim()
          .split(/\s+/)[0] ||
        (tipo === 1 ? "Administrador" : "Barbeiro"),

      rota:
        tipo === 1
          ? "/ia/conversar"
          : "/ia/barbeiro/conversar",
    };
  } catch {
    return null;
  }
}

// ==========================================
// MENSAGEM INICIAL PERSONALIZADA
// ==========================================

function criarMensagemInicial(usuario) {
  const nome =
    usuario?.primeiroNome || "Usuário";

  const barbeiro =
    usuario?.tipo === 2;

  return {
    id: "inicial",

    tipo: "ia",

    texto: barbeiro
      ? `Olá, ${nome}! 👋\n\n` +
      "Sou a **Hope IA**, sua assistente profissional " +
      "da Barbearia Hope.\n\n" +
      "Posso ajudar você a organizar sua agenda, " +
      "acompanhar seus atendimentos, consultar suas " +
      "comissões e melhorar seu desempenho.\n\n" +
      "Também consigo lembrar o contexto da nossa conversa.\n\n" +
      "Como posso ajudar hoje?"

      : `Olá, ${nome}! 👋\n\n` +
      "Sou a **Hope IA**, sua assistente inteligente " +
      "da Barbearia Hope.\n\n" +
      "Posso ajudar você a analisar o financeiro, " +
      "agendamentos, estoque e desempenho da barbearia.\n\n" +
      "Também consigo comparar períodos e lembrar " +
      "o contexto da nossa conversa.\n\n" +
      "Como posso ajudar hoje?",
  };
}

// ==========================================
// SUGESTÕES DO ADMINISTRADOR
// ==========================================

const sugestoesAdministrador = [
  {
    titulo: "Analisar meu faturamento",
    pergunta:
      "Como está o desempenho financeiro da barbearia neste mês?",
    Icone: TrendingUp,
  },

  {
    titulo: "Consultar agendamentos",
    pergunta:
      "Faça uma análise dos agendamentos deste mês.",
    Icone: CalendarDays,
  },

  {
    titulo: "Verificar meu estoque",
    pergunta:
      "Quais produtos precisam de reposição no estoque?",
    Icone: Package,
  },

  {
    titulo: "Comparar períodos",
    pergunta:
      "Compare o desempenho financeiro do mês passado com o mês atual.",
    Icone: BarChart3,
  },

  {
    titulo: "Análise anual",
    pergunta:
      "Faça uma análise financeira da barbearia neste ano.",
    Icone: Wallet,
  },

  {
    titulo: "Sugestões de melhorias",
    pergunta:
      "Quais melhorias você recomenda para a barbearia?",
    Icone: Lightbulb,
  },
];

// ==========================================
// SUGESTÕES DO BARBEIRO
// ==========================================

const sugestoesBarbeiro = [
  {
    titulo: "Minha agenda de hoje",
    pergunta:
      "Quais são meus agendamentos de hoje?",
    Icone: CalendarDays,
  },

  {
    titulo: "Próximo atendimento",
    pergunta:
      "Qual é meu próximo atendimento?",
    Icone: Clock,
  },

  {
    titulo: "Meu desempenho",
    pergunta:
      "Como está meu desempenho profissional neste mês?",
    Icone: TrendingUp,
  },

  {
    titulo: "Horários disponíveis",
    pergunta:
      "Quais horários tenho disponíveis amanhã?",
    Icone: CalendarDays,
  },

  {
    titulo: "Minhas comissões",
    pergunta:
      "Quanto tenho de comissão registrada neste mês?",
    Icone: Wallet,
  },

  {
    titulo: "Comparar períodos",
    pergunta:
      "Compare meu desempenho do mês passado com o mês atual.",
    Icone: BarChart3,
  },

  {
    titulo: "Meus serviços",
    pergunta:
      "Quais são meus serviços mais procurados neste mês?",
    Icone: Scissors,
  },

  {
    titulo: "Dicas para melhorar",
    pergunta:
      "Como posso melhorar meu desempenho profissional?",
    Icone: Lightbulb,
  },
];

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function gerarId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function numeroValido(valor) {
  return (
    valor !== null &&
    valor !== undefined &&
    valor !== "" &&
    Number.isFinite(Number(valor))
  );
}

function formatarMoeda(valor) {
  if (!numeroValido(valor)) {
    return "Indisponível";
  }

  return Number(valor).toLocaleString(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
    }
  );
}

function formatarNumero(valor) {
  if (!numeroValido(valor)) {
    return "Indisponível";
  }

  return Number(valor).toLocaleString(
    "pt-BR"
  );
}

function formatarPercentual(
  valor,
  mostrarSinal = false
) {
  if (!numeroValido(valor)) {
    return "Não aplicável";
  }

  const numero = Number(valor);

  const sinal =
    mostrarSinal && numero > 0
      ? "+"
      : "";

  return (
    sinal +
    numero.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) +
    "%"
  );
}

function formatarData(data) {
  if (!data) return "";

  return String(data)
    .slice(0, 10)
    .split("-")
    .reverse()
    .join("/");
}

function formatarHorario(data) {
  if (!data) return "";

  const texto = String(data);

  const correspondencia =
    texto.match(/(\d{2}:\d{2})/);

  return correspondencia
    ? correspondencia[1]
    : texto;
}

// ==========================================
// PREPARAR HISTÓRICO DA CONVERSA
// ==========================================

function prepararHistorico(mensagens) {
  const mensagensValidas = mensagens
    .filter(
      (mensagem) =>
        mensagem.id !== "inicial" &&
        ["usuario", "ia"].includes(
          mensagem.tipo
        ) &&
        typeof mensagem.texto === "string" &&
        mensagem.texto.trim()
    )
    .slice(-LIMITE_HISTORICO)
    .map((mensagem) => ({
      tipo: mensagem.tipo,

      texto: mensagem.texto
        .trim()
        .slice(0, LIMITE_MENSAGEM),
    }));

  const historico = [];

  let totalCaracteres = 0;

  for (
    let i = mensagensValidas.length - 1;
    i >= 0;
    i--
  ) {
    const mensagem = mensagensValidas[i];

    if (
      totalCaracteres + mensagem.texto.length >
      LIMITE_TOTAL_HISTORICO
    ) {
      break;
    }

    historico.unshift(mensagem);

    totalCaracteres += mensagem.texto.length;
  }

  return historico;
}

// ==========================================
// COMPONENTE DE PERÍODOS
// ==========================================

function PeriodosConsultados({
  periodos = [],
}) {
  if (!periodos.length) return null;

  return (
    <div className="hope-ia-periodos">

      <div className="hope-ia-bloco-titulo">
        <CalendarDays size={15} />

        Períodos consultados
      </div>

      <div className="hope-ia-periodos-lista">
        {periodos.map((periodo, index) => (
          <div
            key={`${periodo.inicio}-${periodo.fim}-${index}`}
            className="hope-ia-periodo-card"
          >
            <div className="hope-ia-periodo-topo">
              <strong>
                {periodo.nome || "Período"}
              </strong>

              {numeroValido(periodo.dias) && (
                <span className="hope-ia-periodo-dias">
                  {periodo.dias} dias
                </span>
              )}
            </div>

            <div className="hope-ia-periodo-datas">
              <CalendarDays size={13} />

              <span>
                {formatarData(periodo.inicio)}
                {" até "}
                {formatarData(periodo.fim)}
              </span>
            </div>

            {periodo.periodoAjustado && (
              <div className="hope-ia-periodo-ajustado">
                Período ajustado até a data atual.
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// CARD DE INDICADOR
// ==========================================

function CardIndicador({
  titulo,
  Icone,
  valor,
  formato = "numero",
}) {
  let valorFormatado;

  if (formato === "moeda") {
    valorFormatado = formatarMoeda(valor);
  } else if (formato === "percentual") {
    valorFormatado = formatarPercentual(valor);
  } else {
    valorFormatado = formatarNumero(valor);
  }

  return (
    <div className="hope-ia-indicador-card">

      <div className="hope-ia-indicador-topo">
        <Icone size={16} />

        <span>{titulo}</span>
      </div>

      <strong className="hope-ia-indicador-valor">
        {valorFormatado}
      </strong>

    </div>
  );
}

// ==========================================
// INDICADORES DO BARBEIRO
// ==========================================

function IndicadoresBarbeiro({
  indicadores,
}) {
  if (!indicadores) return null;

  return (
    <div className="hope-ia-barbeiro-indicadores">

      <div className="hope-ia-bloco-titulo">
        <BarChart3 size={16} />

        Meu desempenho profissional
      </div>

      <div className="hope-ia-indicadores-grid">

        <CardIndicador
          titulo="Agendamentos"
          Icone={CalendarDays}
          valor={indicadores.totalAgendamentos}
        />

        <CardIndicador
          titulo="Concluídos"
          Icone={CheckCircle}
          valor={indicadores.concluidos}
        />

        <CardIndicador
          titulo="Cancelados"
          Icone={CalendarX}
          valor={indicadores.cancelados}
        />

        <CardIndicador
          titulo="Faltas"
          Icone={UserRound}
          valor={indicadores.faltas}
        />

        <CardIndicador
          titulo="Produção financeira"
          Icone={Wallet}
          valor={indicadores.producaoFinanceira}
          formato="moeda"
        />

        <CardIndicador
          titulo="Comissão registrada"
          Icone={DollarSign}
          valor={indicadores.comissaoRegistrada}
          formato="moeda"
        />

        <CardIndicador
          titulo="Ticket médio"
          Icone={DollarSign}
          valor={indicadores.ticketMedio}
          formato="moeda"
        />

        <CardIndicador
          titulo="Taxa de conclusão"
          Icone={Percent}
          valor={indicadores.taxaConclusao}
          formato="percentual"
        />

      </div>

      <div className="hope-ia-barbeiro-aviso">
        <Info size={14} />

        <span>
          Comissão registrada não significa
          necessariamente comissão paga.
        </span>
      </div>

      {Number(
        indicadores.atendimentosSemComissao
      ) > 0 && (
          <div className="hope-ia-barbeiro-aviso">
            <Info size={14} />

            <span>
              {indicadores.atendimentosSemComissao}
              {" atendimento(s) sem comissão registrada."}
            </span>
          </div>
        )}

    </div>
  );
}

// ==========================================
// SERVIÇOS MAIS PROCURADOS
// ==========================================

function ServicosMaisProcurados({
  desempenhos = [],
}) {
  if (desempenhos.length !== 1) {
    return null;
  }

  const servicos = [
    ...(desempenhos[0]?.servicos || []),
  ]
    .sort(
      (a, b) =>
        Number(b.agendamentos || 0) -
        Number(a.agendamentos || 0)
    )
    .slice(0, 5);

  if (!servicos.length) return null;

  const maiorQuantidade = Math.max(
    1,
    ...servicos.map(
      (item) =>
        Number(item.agendamentos || 0)
    )
  );

  return (
    <div className="hope-ia-barbeiro-servicos">

      <div className="hope-ia-bloco-titulo">
        <Scissors size={16} />

        Serviços mais procurados
      </div>

      {servicos.map((item, index) => (
        <div
          key={`${item.servico}-${index}`}
          className="hope-ia-servico-item"
        >
          <div className="hope-ia-servico-topo">
            <span>{item.servico}</span>

            <strong>
              {formatarNumero(item.agendamentos)}
            </strong>
          </div>

          <div className="hope-ia-servico-trilho">
            <div
              className="hope-ia-servico-barra"
              style={{
                width: `${(
                    Number(item.agendamentos || 0) /
                    maiorQuantidade
                  ) * 100
                  }%`,
              }}
            />
          </div>
        </div>
      ))}

    </div>
  );
}

// ==========================================
// PRÓXIMO ATENDIMENTO
// ==========================================

function ProximoAtendimento({
  atendimento,
}) {
  if (!atendimento) return null;

  return (
    <div className="hope-ia-proximo-atendimento">

      <div className="hope-ia-bloco-titulo">
        <Clock size={16} />

        Próximo atendimento
      </div>

      <div className="hope-ia-proximo-card">

        <strong>
          {atendimento.servico || "Serviço"}
        </strong>

        <div className="hope-ia-proximo-info">
          <CalendarDays size={14} />

          {formatarData(atendimento.inicio)}
        </div>

        <div className="hope-ia-proximo-info">
          <Clock size={14} />

          {formatarHorario(atendimento.inicio)}
          {" até "}
          {formatarHorario(atendimento.fim)}
        </div>

        <span className="hope-ia-agenda-status">
          {atendimento.status}
        </span>

      </div>

    </div>
  );
}

// ==========================================
// AGENDA DO BARBEIRO
// ==========================================

function AgendaBarbeiro({
  agenda,
  pergunta,
}) {
  if (!agenda) return null;

  const texto = String(pergunta || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const consultaAgenda =
    /\b(agenda|agendamentos|atendimento|atendimentos|horario|horarios)\b/
      .test(texto);

  const consultaProximo =
    /\b(proximo|proxima)\b/.test(texto);

  const consultaFuturo =
    /\b(hoje|amanha)\b/.test(texto);

  if (!consultaAgenda) return null;

  if (consultaProximo && !consultaFuturo) {
    return (
      <ProximoAtendimento
        atendimento={agenda.proximoAtendimento}
      />
    );
  }

  let dia = agenda.hoje;

  let titulo = "Agenda de hoje";

  if (texto.includes("depois de amanha")) {
    dia = agenda.depoisDeAmanha;
    titulo = "Agenda de depois de amanhã";
  } else if (texto.includes("amanha")) {
    dia = agenda.amanha;
    titulo = "Agenda de amanhã";
  } else if (!texto.includes("hoje")) {
    return null;
  }

  if (!dia) return null;

  const agendamentos = Array.isArray(
    dia.agendamentos
  )
    ? dia.agendamentos
    : [];

  return (
    <div className="hope-ia-agenda-barbeiro">

      <div className="hope-ia-bloco-titulo">
        <CalendarDays size={16} />

        {titulo}
      </div>

      <div className="hope-ia-agenda-data">
        {formatarData(dia.data)}
      </div>

      {agendamentos.length === 0 ? (
        <div className="hope-ia-agenda-vazia">
          Nenhum agendamento registrado.
        </div>
      ) : (
        agendamentos.map((item, index) => (
          <div
            key={item.id || index}
            className="hope-ia-agenda-item"
          >
            <div className="hope-ia-agenda-horario">
              <Clock size={14} />

              <strong>
                {formatarHorario(item.inicio)}
              </strong>
            </div>

            <div className="hope-ia-agenda-detalhes">
              <strong>{item.servico}</strong>

              <span>
                Até {formatarHorario(item.fim)}
              </span>
            </div>

            <span
              className={
                "hope-ia-agenda-status " +
                `hope-ia-status-${String(
                  item.status || ""
                ).toLowerCase().replace(/[^a-z_]/g, "")}`
              }
            >
              {item.status}
            </span>
          </div>
        ))
      )}

    </div>
  );
}

// ==========================================
// CARD DE COMPARAÇÃO
// ==========================================

function CardComparacao({
  titulo,
  Icone,
  dados,
  formato = "numero",
  inverter = false,
}) {
  if (!dados) return null;

  const formatar =
    formato === "moeda"
      ? formatarMoeda
      : formatarNumero;

  const variacao =
    dados.variacaoPercentual;

  const possuiVariacao =
    numeroValido(variacao);

  const numero = Number(variacao);

  let classe =
    "hope-ia-variacao-neutra";

  if (possuiVariacao && numero !== 0) {
    const positivo =
      inverter
        ? numero < 0
        : numero > 0;

    classe = positivo
      ? "hope-ia-variacao-positiva"
      : "hope-ia-variacao-negativa";
  }

  return (
    <div className="hope-ia-indicador-card">

      <div className="hope-ia-indicador-topo">
        <Icone size={16} />

        <span>{titulo}</span>
      </div>

      <strong className="hope-ia-indicador-valor">
        {formatar(dados.atual)}
      </strong>

      <div
        className={
          `hope-ia-indicador-variacao ${classe}`
        }
      >
        {possuiVariacao && numero > 0 && (
          <TrendingUp size={14} />
        )}

        {possuiVariacao && numero < 0 && (
          <TrendingDown size={14} />
        )}

        {formatarPercentual(variacao, true)}
      </div>

      <span className="hope-ia-indicador-anterior">
        Anterior: {formatar(dados.anterior)}
      </span>

    </div>
  );
}

// ==========================================
// COMPARAÇÕES DE PERÍODOS
// ==========================================

function ComparacoesMensagem({
  comparacoes = [],
  perfil,
}) {
  if (!comparacoes.length) return null;

  const barbeiro =
    perfil === "barbeiro";

  return (
    <div className="hope-ia-comparacoes-lista">

      {comparacoes.map((comparacao, index) => (
        <div
          key={index}
          className="hope-ia-comparativo"
        >
          <div className="hope-ia-bloco-titulo">
            <BarChart3 size={16} />

            {barbeiro
              ? "Comparativo profissional"
              : "Comparativo financeiro"}
          </div>

          <div className="hope-ia-comparativo-nomes">
            <span>
              {comparacao.periodoAnterior?.nome ||
                "Período anterior"}
            </span>

            <ChevronRight size={15} />

            <strong>
              {comparacao.periodoAtual?.nome ||
                "Período atual"}
            </strong>
          </div>

          <div className="hope-ia-indicadores-grid">

            {barbeiro ? (
              <>
                <CardComparacao
                  titulo="Agendamentos"
                  Icone={CalendarDays}
                  dados={comparacao.agendamentos}
                />

                <CardComparacao
                  titulo="Concluídos"
                  Icone={CheckCircle}
                  dados={comparacao.concluidos}
                />

                <CardComparacao
                  titulo="Cancelados"
                  Icone={CalendarX}
                  dados={comparacao.cancelados}
                  inverter
                />

                <CardComparacao
                  titulo="Faltas"
                  Icone={UserRound}
                  dados={comparacao.faltas}
                  inverter
                />

                <CardComparacao
                  titulo="Produção financeira"
                  Icone={Wallet}
                  dados={comparacao.producaoFinanceira}
                  formato="moeda"
                />

                <CardComparacao
                  titulo="Comissão registrada"
                  Icone={DollarSign}
                  dados={comparacao.comissaoRegistrada}
                  formato="moeda"
                />

                <CardComparacao
                  titulo="Produção média diária"
                  Icone={TrendingUp}
                  dados={comparacao.producaoMediaDiaria}
                  formato="moeda"
                />
              </>
            ) : (
              <>
                <CardComparacao
                  titulo="Faturamento"
                  Icone={Wallet}
                  dados={comparacao.financeiro?.faturamento}
                  formato="moeda"
                />

                <CardComparacao
                  titulo="Despesas"
                  Icone={DollarSign}
                  dados={comparacao.financeiro?.despesas}
                  formato="moeda"
                  inverter
                />

                <CardComparacao
                  titulo="Lucro"
                  Icone={TrendingUp}
                  dados={comparacao.financeiro?.lucro}
                  formato="moeda"
                />

                <CardComparacao
                  titulo="Agendamentos"
                  Icone={CalendarDays}
                  dados={comparacao.agendamentos}
                />
              </>
            )}

          </div>

          {comparacao.duracoesDiferentes && (
            <div className="hope-ia-comparativo-aviso">
              <Info size={15} />

              <span>
                Os períodos possuem durações
                diferentes. Considere também
                as médias diárias.
              </span>
            </div>
          )}

        </div>
      ))}

    </div>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function AssistenteIA() {
  const usuario = obterUsuarioLogado();

  if (!usuario) return null;

  // A troca de token desmonta o chat anterior,
  // evitando compartilhar mensagens entre contas.

  return (
    <ChatHopeIA
      key={`${usuario.tipo}-${usuario.token}`}
      usuario={usuario}
    />
  );
}

// ==========================================
// CHAT DA HOPE IA
// ==========================================

function ChatHopeIA({ usuario }) {
  const barbeiro =
    usuario.tipo === 2;

  const sugestoes = barbeiro
    ? sugestoesBarbeiro
    : sugestoesAdministrador;

  const [aberto, setAberto] =
    useState(false);

  const [mensagens, setMensagens] =
    useState(() => [
      criarMensagemInicial(usuario),
    ]);

  const [pergunta, setPergunta] =
    useState("");

  const [carregando, setCarregando] =
    useState(false);

  const [memoriaUtilizada, setMemoriaUtilizada] =
    useState(0);

  const finalChatRef = useRef(null);

  const inputRef = useRef(null);

  const requisicaoRef = useRef(null);

  const historicoRef = useRef([]);

  const montadoRef = useRef(true);

  // ========================================
  // ROLAGEM AUTOMÁTICA
  // ========================================

  useEffect(() => {
    if (!aberto) return;

    const areaMensagens =
      finalChatRef.current?.parentElement;

    if (!areaMensagens) return;

    if (
      mensagens.length === 1 &&
      !carregando
    ) {
      areaMensagens.scrollTop = 0;
      return;
    }

    areaMensagens.scrollTo({
      top: areaMensagens.scrollHeight,
      behavior: "smooth",
    });

  }, [mensagens, carregando, aberto]);

  // ========================================
  // FOCO NO CAMPO DE PERGUNTA
  // ========================================

  useEffect(() => {
    if (aberto && !carregando) {
      inputRef.current?.focus({
        preventScroll: true,
      });
    }
  }, [aberto, carregando]);

  // ========================================
  // CANCELAR REQUISIÇÃO AO SAIR
  // ========================================

  useEffect(() => {
    montadoRef.current = true;

    return () => {
      montadoRef.current = false;

      requisicaoRef.current?.abort();

      historicoRef.current = [];
    };
  }, []);

  // ========================================
  // VERIFICAR SESSÃO
  // ========================================

  function sessaoValida() {
    const atual = obterUsuarioLogado();

    return (
      atual &&
      atual.token === usuario.token &&
      atual.tipo === usuario.tipo
    );
  }

  // ========================================
  // LIMPAR CONVERSA
  // ========================================

  function limparConversa() {
    if (carregando) return;

    historicoRef.current = [];

    setMensagens([
      criarMensagemInicial(usuario),
    ]);

    setPergunta("");

    setMemoriaUtilizada(0);
  }

  // ========================================
  // ENVIAR PERGUNTA
  // ========================================

  async function enviarPergunta(texto) {
    const perguntaFinal = texto.trim();

    if (
      !perguntaFinal ||
      perguntaFinal.length > 1000 ||
      carregando ||
      requisicaoRef.current ||
      !sessaoValida()
    ) {
      return;
    }

    const historico = prepararHistorico(
      historicoRef.current
    );

    const controller =
      new AbortController();

    requisicaoRef.current = controller;

    const timeout = setTimeout(() => {
      controller.abort();
    }, 120000);

    const mensagemUsuario = {
      id: gerarId(),

      tipo: "usuario",

      texto: perguntaFinal,
    };

    setMensagens((anteriores) => [
      ...anteriores,
      mensagemUsuario,
    ]);

    setPergunta("");

    setCarregando(true);

    try {
      // ====================================
      // COMUNICAÇÃO COM A API
      // ====================================

      const resposta = await fetch(
        `${API_URL}${usuario.rota}`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",

            Authorization:
              `Bearer ${usuario.token}`,
          },

          body: JSON.stringify({
            pergunta: perguntaFinal,

            historico,
          }),

          signal: controller.signal,
        }
      );

      // ====================================
      // TRATAMENTO DE ERROS
      // ====================================

      if (resposta.status === 401) {
        throw new Error(
          "Sua sessão expirou. Faça login novamente."
        );
      }

      if (resposta.status === 403) {
        throw new Error(
          "Você não possui permissão para utilizar este assistente."
        );
      }

      if (resposta.status === 429) {
        throw new Error(
          "Limite de utilização atingido. Tente novamente mais tarde."
        );
      }

      if (resposta.status === 503) {
        throw new Error(
          "A Hope IA está temporariamente indisponível."
        );
      }

      const dados = await resposta
        .json()
        .catch(() => null);

      if (
        !resposta.ok ||
        !dados?.sucesso ||
        typeof dados.resposta !== "string" ||
        !dados.resposta.trim()
      ) {
        throw new Error(
          dados?.mensagem ||
          "Não foi possível obter uma resposta."
        );
      }

      // ====================================
      // PROTEGER TROCA DE USUÁRIO
      // ====================================

      if (
        !montadoRef.current ||
        !sessaoValida()
      ) {
        return;
      }

      if (
        dados.perfil &&
        dados.perfil !== usuario.perfil
      ) {
        throw new Error(
          "A resposta não corresponde ao seu perfil."
        );
      }

      // ====================================
      // ORGANIZAR DADOS DA RESPOSTA
      // ====================================

      const periodos = Array.isArray(
        dados.periodos
      )
        ? dados.periodos
        : dados.periodo
          ? [dados.periodo]
          : [];

      const comparacoes = Array.isArray(
        dados.comparacoes
      )
        ? dados.comparacoes
        : [];

      const desempenhos = Array.isArray(
        dados.desempenhos
      )
        ? dados.desempenhos
        : [];

      const mensagemIA = {
        id: gerarId(),

        tipo: "ia",

        texto: dados.resposta,

        perfil: usuario.perfil,

        perguntaOriginal: perguntaFinal,

        tipoAnalise:
          dados.tipo || "consulta",

        periodo: dados.periodo,

        periodos,

        comparacoes,

        indicadores:
          barbeiro
            ? dados.indicadores || null
            : null,

        desempenhos:
          barbeiro
            ? desempenhos
            : [],

        agenda:
          barbeiro
            ? dados.agenda || null
            : null,

        horariosLivres:
          barbeiro &&
            Array.isArray(dados.horariosLivres)
            ? dados.horariosLivres
            : [],

        data: dados.data,
      };

      // ====================================
      // ATUALIZAR MEMÓRIA
      // ====================================

      setMemoriaUtilizada(
        Number(
          dados.memoria?.mensagensUtilizadas
        ) || 0
      );

      const contextoPeriodos =
        periodos.length > 0
          ? "\n\nPeríodos consultados: " +
          periodos
            .map(
              (periodo) =>
                `${periodo.nome || "Período"}: ` +
                `${periodo.inicio} até ${periodo.fim}`
            )
            .join("; ")
          : "";

      historicoRef.current = [
        ...historicoRef.current,

        mensagemUsuario,

        {
          id: mensagemIA.id,

          tipo: "ia",

          texto:
            mensagemIA.texto +
            contextoPeriodos,
        },
      ].slice(-LIMITE_HISTORICO);

      // ====================================
      // ADICIONAR RESPOSTA
      // ====================================

      setMensagens((anteriores) => [
        ...anteriores,

        mensagemIA,
      ]);

    } catch (erro) {
      if (
        !montadoRef.current ||
        !sessaoValida()
      ) {
        return;
      }

      const mensagemErro =
        erro.name === "AbortError"
          ? "A solicitação demorou demais. Tente novamente."
          : erro.message ||
          "Não consegui responder neste momento.";

      setMensagens((anteriores) => [
        ...anteriores,

        {
          id: gerarId(),

          tipo: "erro",

          texto: mensagemErro,
        },
      ]);

    } finally {
      clearTimeout(timeout);

      if (
        requisicaoRef.current === controller
      ) {
        requisicaoRef.current = null;
      }

      if (montadoRef.current) {
        setCarregando(false);
      }
    }
  }

  // ========================================
  // INTERFACE
  // ========================================

  if (!sessaoValida()) {
    return null;
  }

  return (
    <div
      className={
        "hope-ia-container " +
        (
          barbeiro
            ? "hope-ia-perfil-barbeiro"
            : "hope-ia-perfil-administrador"
        )
      }
    >
      {aberto && (
        <section
          className="hope-ia-chat"
          aria-label="Assistente inteligente Hope IA"
        >

          {/* CABEÇALHO */}

          <header className="hope-ia-header">

            <div className="hope-ia-identidade">

              <div className="hope-ia-logo">
                <Bot size={28} />
              </div>

              <div>
                <h3>Hope IA</h3>

                <span className="hope-ia-subtitulo">
                  {barbeiro
                    ? "Seu assistente profissional"
                    : "Seu assistente de gestão"}
                </span>

                <div
                  className="hope-ia-status"
                  title={
                    `${memoriaUtilizada} mensagens anteriores ` +
                    "utilizadas na última resposta"
                  }
                >
                  <span />

                  {memoriaUtilizada > 0
                    ? `Memória: ${memoriaUtilizada} mensagens`
                    : barbeiro
                      ? "Assistente do barbeiro"
                      : "Assistente de gestão"}
                </div>
              </div>

            </div>

            <div className="hope-ia-acoes">

              <button
                type="button"
                title="Limpar conversa e memória"
                aria-label="Limpar conversa e memória"
                onClick={limparConversa}
                disabled={carregando}
              >
                <Trash2 size={17} />
              </button>

              <button
                type="button"
                title="Minimizar"
                aria-label="Minimizar"
                onClick={() => setAberto(false)}
              >
                <Minus size={20} />
              </button>

              <button
                type="button"
                title="Fechar"
                aria-label="Fechar"
                onClick={() => setAberto(false)}
              >
                <X size={20} />
              </button>

            </div>

          </header>

          {/* MENSAGENS */}

          <div
            className="hope-ia-mensagens"
            role="log"
            aria-live="polite"
          >
            {mensagens.map((mensagem) => {
              const possuiIndicadores =
                Boolean(mensagem.indicadores);

              const possuiComparacoes =
                Boolean(mensagem.comparacoes?.length);

              return (
                <div
                  key={mensagem.id}
                  className={
                    "hope-ia-mensagem " +
                    `hope-ia-mensagem-${mensagem.tipo} ` +
                    (
                      possuiIndicadores ||
                        possuiComparacoes
                        ? "hope-ia-mensagem-analise"
                        : ""
                    )
                  }
                >

                  <div className="hope-ia-avatar">
                    {mensagem.tipo === "usuario" ? (
                      <UserRound size={17} />
                    ) : (
                      <Bot size={19} />
                    )}
                  </div>

                  <div className="hope-ia-balao">

                    {mensagem.tipo === "ia" ? (
                      <>

                        <PeriodosConsultados
                          periodos={
                            mensagem.periodos || []
                          }
                        />

                        {barbeiro && (
                          <>

                            <AgendaBarbeiro
                              agenda={mensagem.agenda}
                              pergunta={
                                mensagem.perguntaOriginal
                              }
                            />

                            <IndicadoresBarbeiro
                              indicadores={
                                mensagem.indicadores
                              }
                            />

                            <ServicosMaisProcurados
                              desempenhos={
                                mensagem.desempenhos || []
                              }
                            />

                          </>
                        )}

                        <ComparacoesMensagem
                          comparacoes={
                            mensagem.comparacoes || []
                          }
                          perfil={usuario.perfil}
                        />

                        {(possuiIndicadores ||
                          possuiComparacoes) && (
                            <div className="hope-ia-analise-titulo">
                              <Sparkles size={15} />

                              Análise da Hope IA
                            </div>
                          )}

                        <ReactMarkdown
                          skipHtml
                          disallowedElements={["img"]}
                          unwrapDisallowed
                        >
                          {mensagem.texto}
                        </ReactMarkdown>

                      </>
                    ) : (
                      <p>{mensagem.texto}</p>
                    )}

                  </div>

                </div>
              );
            })}

            {/* SUGESTÕES */}

            {mensagens.length === 1 &&
              !carregando && (
                <div className="hope-ia-sugestoes">

                  <div className="hope-ia-sugestoes-titulo">
                    <Sparkles size={16} />

                    Sugestões para você
                  </div>

                  {sugestoes.map(
                    ({ titulo, pergunta, Icone }) => (
                      <button
                        key={titulo}
                        type="button"
                        className="hope-ia-sugestao"
                        onClick={() =>
                          enviarPergunta(pergunta)
                        }
                      >
                        <Icone size={19} />

                        <span>{titulo}</span>

                        <ChevronRight size={16} />
                      </button>
                    )
                  )}

                </div>
              )}

            {/* CARREGAMENTO */}

            {carregando && (
              <div className="hope-ia-carregamento">

                <div className="hope-ia-avatar">
                  <Bot size={19} />
                </div>

                <div className="hope-ia-pensando">

                  <LoaderCircle
                    size={17}
                    className="hope-ia-spinner"
                  />

                  <span>
                    {barbeiro
                      ? "Analisando sua agenda e desempenho..."
                      : "Analisando os dados da barbearia..."}
                  </span>

                </div>

              </div>
            )}

            <div ref={finalChatRef} />

          </div>

          {/* CAMPO DE PERGUNTA */}

          <footer className="hope-ia-footer">

            <form
              className="hope-ia-form"
              onSubmit={(evento) => {
                evento.preventDefault();

                enviarPergunta(pergunta);
              }}
            >

              <textarea
                ref={inputRef}
                value={pergunta}
                maxLength={1000}
                rows={1}
                placeholder="Pergunte à Hope IA..."
                aria-label="Sua pergunta"
                disabled={carregando}
                onChange={(evento) =>
                  setPergunta(evento.target.value)
                }
                onKeyDown={(evento) => {
                  if (
                    evento.key === "Enter" &&
                    !evento.shiftKey &&
                    !evento.nativeEvent.isComposing
                  ) {
                    evento.preventDefault();

                    enviarPergunta(pergunta);
                  }
                }}
              />

              <button
                type="submit"
                className="hope-ia-enviar"
                aria-label="Enviar pergunta"
                disabled={
                  carregando ||
                  !pergunta.trim()
                }
              >
                {carregando ? (
                  <LoaderCircle
                    size={20}
                    className="hope-ia-spinner"
                  />
                ) : (
                  <Send size={20} />
                )}
              </button>

            </form>

            <div className="hope-ia-aviso">

              <Sparkles size={12} />

              <span>
                Hope IA pode cometer erros.
                Confira informações importantes.
              </span>

            </div>

          </footer>

        </section>
      )}

      {/* BOTÃO FLUTUANTE */}

      <button
        type="button"
        className={
          "hope-ia-flutuante " +
          (aberto ? "hope-ia-ativo" : "")
        }
        onClick={() => {
          if (sessaoValida()) {
            setAberto((anterior) => !anterior);
          }
        }}
        aria-label={
          aberto
            ? "Minimizar Hope IA"
            : "Abrir Hope IA"
        }
        aria-expanded={aberto}
        title="Hope IA"
      >
        {aberto ? (
          <X size={28} />
        ) : (
          <>
            <Bot size={30} />

            <span className="hope-ia-indicador">
              <Sparkles size={12} />
            </span>
          </>
        )}
      </button>

    </div>
  );
}
