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
  CalendarDays,
  Package,
  Lightbulb,
  LoaderCircle,
  UserRound,
  ChevronRight,
} from "lucide-react";

import "./AssistenteIA.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3333"
).replace(/\/+$/, "");

const mensagemInicial = {
  id: "inicial",
  tipo: "ia",
  texto:
    "Olá, administrador! 👋\n\n" +
    "Sou a **Hope IA**, sua assistente inteligente " +
    "da Barbearia Hope.\n\n" +
    "Posso ajudar você a analisar o financeiro, " +
    "agendamentos, estoque e desempenho da barbearia.\n\n" +
    "Como posso ajudar hoje?",
};

const sugestoes = [
  {
    titulo: "Analisar meu faturamento",
    pergunta: "Como está o desempenho financeiro da barbearia neste mês?",
    Icone: TrendingUp,
  },
  {
    titulo: "Consultar agendamentos",
    pergunta: "Faça uma análise dos agendamentos deste mês.",
    Icone: CalendarDays,
  },
  {
    titulo: "Verificar meu estoque",
    pergunta: "Quais produtos precisam de reposição no estoque?",
    Icone: Package,
  },
  {
    titulo: "Sugestões de melhorias",
    pergunta: "Quais melhorias você recomenda para a barbearia?",
    Icone: Lightbulb,
  },
];

function usuarioAdministrador() {
  try {
    const usuario = JSON.parse(localStorage.getItem("usuario") || "null");

    return (
      Number(usuario?.usuario_tipo) === 1 &&
      Boolean(localStorage.getItem("token"))
    );
  } catch {
    return false;
  }
}

export default function AssistenteIA() {
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState([mensagemInicial]);

  const [pergunta, setPergunta] = useState("");
  const [carregando, setCarregando] = useState(false);

  const finalChatRef = useRef(null);
  const inputRef = useRef(null);
  const requisicaoRef = useRef(null);

  // ==========================================
  // ROLAGEM AUTOMÁTICA
  // ==========================================

  useEffect(() => {
    if (!aberto) return;

    const areaMensagens = finalChatRef.current?.parentElement;

    if (!areaMensagens) return;

    if (mensagens.length === 1 && !carregando) {
      areaMensagens.scrollTop = 0;
      return;
    }

    areaMensagens.scrollTo({
      top: areaMensagens.scrollHeight,
      behavior: "smooth",
    });
  }, [mensagens, carregando, aberto]);

  useEffect(() => {
    if (aberto && !carregando) {
      inputRef.current?.focus();
    }
  }, [aberto, carregando]);

  useEffect(() => {
    return () => {
      requisicaoRef.current?.abort();
    };
  }, []);

  // ==========================================
  // ENVIAR PERGUNTA
  // ==========================================

  async function enviarPergunta(texto) {
    const perguntaFinal = texto.trim();

    if (
      !perguntaFinal ||
      perguntaFinal.length > 1000 ||
      carregando ||
      requisicaoRef.current
    ) {
      return;
    }

    if (!usuarioAdministrador()) {
      return;
    }

    const controller = new AbortController();
    requisicaoRef.current = controller;

    const timeout = setTimeout(() => {
      controller.abort();
    }, 60000);

    setMensagens((anteriores) => [
      ...anteriores,
      {
        id: crypto.randomUUID(),
        tipo: "usuario",
        texto: perguntaFinal,
      },
    ]);

    setPergunta("");
    setCarregando(true);

    try {
      const token = localStorage.getItem("token");

      const resposta = await fetch(`${API_URL}/ia/conversar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pergunta: perguntaFinal,
        }),
        signal: controller.signal,
      });

      const dados = await resposta.json();

      if (resposta.status === 401) {
        throw new Error("Sua sessão expirou. Faça login novamente.");
      }

      if (resposta.status === 403) {
        throw new Error(
          "Você não possui permissão para utilizar este assistente.",
        );
      }

      if (resposta.status === 429) {
        throw new Error(
          "Limite de utilização atingido. Tente novamente mais tarde.",
        );
      }

      if (
        !resposta.ok ||
        !dados.sucesso ||
        typeof dados.resposta !== "string"
      ) {
        throw new Error(
          dados.mensagem || "Não foi possível obter uma resposta.",
        );
      }

      setMensagens((anteriores) => [
        ...anteriores,
        {
          id: crypto.randomUUID(),
          tipo: "ia",
          texto: dados.resposta,
          periodo: dados.periodo,
        },
      ]);
    } catch (erro) {
      const mensagemErro =
        erro.name === "AbortError"
          ? "A solicitação demorou demais. Tente novamente."
          : erro.message || "Não consegui responder neste momento.";

      setMensagens((anteriores) => [
        ...anteriores,
        {
          id: crypto.randomUUID(),
          tipo: "erro",
          texto: mensagemErro,
        },
      ]);
    } finally {
      clearTimeout(timeout);
      requisicaoRef.current = null;
      setCarregando(false);
    }
  }

  // ==========================================
  // LIMPAR CONVERSA
  // ==========================================

  function limparConversa() {
    if (carregando) return;

    setMensagens([mensagemInicial]);
    setPergunta("");
  }

  // ==========================================
  // FORMATAR DATA
  // ==========================================

  function formatarData(data) {
    if (!data) return "";

    return data.slice(0, 10).split("-").reverse().join("/");
  }

  // ==========================================
  // VERIFICAR PERMISSÃO
  // ==========================================

  if (!usuarioAdministrador()) {
    return null;
  }

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <div className="hope-ia-container">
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
                  Assistente inteligente
                </span>

                <div className="hope-ia-status">
                  <span />
                  Assistente de gestão
                </div>
              </div>
            </div>

            <div className="hope-ia-acoes">
              <button
                type="button"
                title="Limpar conversa"
                aria-label="Limpar conversa"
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

          <div className="hope-ia-mensagens" role="log" aria-live="polite">
            {mensagens.map((mensagem) => (
              <div
                key={mensagem.id}
                className={
                  `hope-ia-mensagem ` + `hope-ia-mensagem-${mensagem.tipo}`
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
                    <ReactMarkdown>{mensagem.texto}</ReactMarkdown>
                  ) : (
                    <p>{mensagem.texto}</p>
                  )}

                  {mensagem.periodo && (
                    <div className="hope-ia-periodo">
                      <CalendarDays size={13} />

                      <span>
                        Período: {formatarData(mensagem.periodo.inicio)}
                        {" até "}
                        {formatarData(mensagem.periodo.fim)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* SUGESTÕES */}

            {mensagens.length === 1 && !carregando && (
              <div className="hope-ia-sugestoes">
                <div className="hope-ia-sugestoes-titulo">
                  <Sparkles size={16} />
                  Sugestões para você
                </div>

                {sugestoes.map(({ titulo, pergunta, Icone }) => (
                  <button
                    key={titulo}
                    type="button"
                    className="hope-ia-sugestao"
                    onClick={() => enviarPergunta(pergunta)}
                  >
                    <Icone size={19} />

                    <span>{titulo}</span>

                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            )}

            {/* CARREGAMENTO */}

            {carregando && (
              <div className="hope-ia-carregamento">
                <div className="hope-ia-avatar">
                  <Bot size={19} />
                </div>

                <div className="hope-ia-pensando">
                  <LoaderCircle size={17} className="hope-ia-spinner" />

                  <span>Analisando os dados da barbearia...</span>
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
                onChange={(evento) => setPergunta(evento.target.value)}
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
                disabled={carregando || !pergunta.trim()}
              >
                {carregando ? (
                  <LoaderCircle size={20} className="hope-ia-spinner" />
                ) : (
                  <Send size={20} />
                )}
              </button>
            </form>

            <div className="hope-ia-aviso">
              <Sparkles size={12} />

              <span>
                Hope IA pode cometer erros. Confira informações importantes.
              </span>
            </div>
          </footer>
        </section>
      )}

      {/* BOTÃO FLUTUANTE */}

      <button
        type="button"
        className={`hope-ia-flutuante ` + `${aberto ? "hope-ia-ativo" : ""}`}
        onClick={() => setAberto(!aberto)}
        aria-label={aberto ? "Minimizar Hope IA" : "Abrir Hope IA"}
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
