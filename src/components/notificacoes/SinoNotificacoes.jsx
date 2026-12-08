import {
  useState,
  useEffect,
  useRef,
  useCallback
} from "react";

import "./SinoNotificacoes.css";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:3333"
).replace(/\/$/, "");

const INTERVALO_ATUALIZACAO = 15000;

// =====================================================
// ICONES
// =====================================================

function Icone({ nome, tamanho = 22 }) {
  const caminhos = {
    sino: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),

    calendario: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
        <path d="M12 13v5M9.5 15.5h5" />
      </>
    ),

    alteracao: (
      <>
        <path d="M20 7H4m0 0 4-4M4 7l4 4" />
        <path d="M4 17h16m0 0-4-4m4 4-4 4" />
      </>
    ),

    cancelado: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m9 9 6 6m0-6-6 6" />
      </>
    ),

    confirmado: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    relogio: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    pagamento: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="3" />
        <path d="M2 10h20M6 15h4" />
      </>
    ),

    fechar: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),

    atualizar: (
      <>
        <path d="M20 7v5h-5" />
        <path d="M4 17v-5h5" />
        <path d="M5 8a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3" />
      </>
    ),

    concluido: (
      <>
        <path d="m3 12 4 4 8-9" />
        <path d="m12 16 2 2 8-9" />
      </>
    )
  };

  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {caminhos[nome] || caminhos.sino}
    </svg>
  );
}

// =====================================================
// TIPOS DE NOTIFICACOES
// =====================================================

const TIPOS = {
  novo_agendamento: {
    icone: "calendario",
    classe: "dourado"
  },

  alteracao_agendamento: {
    icone: "alteracao",
    classe: "azul"
  },

  cancelamento_agendamento: {
    icone: "cancelado",
    classe: "vermelho"
  },

  confirmacao_agendamento: {
    icone: "confirmado",
    classe: "verde"
  },

  lembrete_agendamento: {
    icone: "relogio",
    classe: "dourado"
  },

  pagamento_aprovado: {
    icone: "pagamento",
    classe: "verde"
  },

  servico_concluido: {
    icone: "concluido",
    classe: "verde"
  }
};

// =====================================================
// FORMATAR TEMPO
// =====================================================

function formatarTempo(valor) {
  if (!valor) return "";

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return "";
  }

  const diferenca = Math.max(
    0,
    Date.now() - data.getTime()
  );

  const minutos = Math.floor(
    diferenca / 60000
  );

  const horas = Math.floor(
    minutos / 60
  );

  const dias = Math.floor(
    horas / 24
  );

  if (minutos < 1) {
    return "Agora mesmo";
  }

  if (minutos < 60) {
    return `Há ${minutos} min`;
  }

  if (horas < 24) {
    return `Há ${horas}h`;
  }

  if (dias === 1) {
    return "Ontem";
  }

  if (dias < 7) {
    return `Há ${dias} dias`;
  }

  return data.toLocaleDateString("pt-BR");
}

// =====================================================
// REQUISICOES AUTENTICADAS
// =====================================================

async function requisicao(
  caminho,
  metodo = "GET",
  signal
) {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error(
      "Usuário não autenticado."
    );
  }

  const resposta = await fetch(
    `${API_URL}${caminho}`,
    {
      method: metodo,

      signal,

      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    }
  );

  const resultado = await resposta
    .json()
    .catch(() => null);

  if (
    !resposta.ok ||
    resultado?.sucesso === false
  ) {
    throw new Error(
      resultado?.mensagem ||
      resultado?.message ||
      `Erro ao acessar notificações (HTTP ${resposta.status}).`
    );
  }

  if (!resultado) {
    throw new Error(
      "Resposta inválida da API."
    );
  }

  return resultado.dados ?? resultado;
}

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export default function SinoNotificacoes() {
  const [aberto, setAberto] =
    useState(false);

  const [notificacoes, setNotificacoes] =
    useState([]);

  const [naoLidas, setNaoLidas] =
    useState(0);

  const [carregando, setCarregando] =
    useState(false);

  const [erro, setErro] =
    useState("");

  const [filtro, setFiltro] =
    useState("todas");

  const [pagina, setPagina] =
    useState(1);

  const [totalPaginas, setTotalPaginas] =
    useState(1);

  const [processando, setProcessando] =
    useState(false);

  const containerRef = useRef(null);

  const botaoRef = useRef(null);

  const listaRequestRef = useRef(null);

  const contadorRequestRef = useRef(null);

  // ===================================================
  // ATUALIZAR CONTADOR
  // ===================================================

  const atualizarContador = useCallback(
    async () => {
      contadorRequestRef.current?.abort();

      const controller =
        new AbortController();

      contadorRequestRef.current =
        controller;

      try {
        const dados = await requisicao(
          "/notificacoes/nao-lidas",
          "GET",
          controller.signal
        );

        if (!controller.signal.aborted) {
          const quantidade = Number(
            dados?.nao_lidas ??
            dados?.total ??
            dados ??
            0
          );

          setNaoLidas(
            Number.isFinite(quantidade)
              ? Math.max(0, quantidade)
              : 0
          );
        }

      } catch (error) {
        if (error.name !== "AbortError") {
          console.error(
            "[NOTIFICACOES] Erro no contador:",
            error.message
          );
        }
      }
    },
    []
  );

  // ===================================================
  // CARREGAR NOTIFICACOES
  // ===================================================

  const carregarNotificacoes = useCallback(
    async (mostrarCarregamento = true) => {
      listaRequestRef.current?.abort();

      const controller =
        new AbortController();

      listaRequestRef.current =
        controller;

      if (mostrarCarregamento) {
        setCarregando(true);
      }

      setErro("");

      try {
        const parametros =
          new URLSearchParams({
            pagina: String(pagina),
            limite: "10"
          });

        if (filtro === "nao_lidas") {
          parametros.set(
            "nao_lidas",
            "true"
          );
        }

        const dados = await requisicao(
          `/notificacoes?${parametros}`,
          "GET",
          controller.signal
        );

        if (controller.signal.aborted) {
          return;
        }

        const lista = Array.isArray(dados)
          ? dados
          : dados?.notificacoes;

        if (!Array.isArray(lista)) {
          throw new Error(
            "Formato de notificações inválido."
          );
        }

        setNotificacoes(lista);

        const paginas = Math.max(
          1,
          Number(dados?.total_paginas) || 1
        );

        setTotalPaginas(paginas);

        if (pagina > paginas) {
          setPagina(paginas);
        }

        if (dados?.nao_lidas !== undefined) {
          setNaoLidas(
            Number(dados.nao_lidas) || 0
          );
        }

      } catch (error) {
        if (
          error.name !== "AbortError" &&
          !controller.signal.aborted
        ) {
          setErro(error.message);

          console.error(
            "[NOTIFICACOES] Erro na listagem:",
            error.message
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      }
    },
    [pagina, filtro]
  );

  // ===================================================
  // ATUALIZAR CONTADOR AUTOMATICAMENTE
  // ===================================================

  useEffect(() => {
    atualizarContador();

    const intervalo = setInterval(
      atualizarContador,
      INTERVALO_ATUALIZACAO
    );

    function aoVoltarParaPagina() {
      if (!document.hidden) {
        atualizarContador();
      }
    }

    document.addEventListener(
      "visibilitychange",
      aoVoltarParaPagina
    );

    return () => {
      clearInterval(intervalo);

      contadorRequestRef.current?.abort();

      document.removeEventListener(
        "visibilitychange",
        aoVoltarParaPagina
      );
    };

  }, [atualizarContador]);

  // ===================================================
  // ATUALIZAR LISTA QUANDO ESTIVER ABERTA
  // ===================================================

  useEffect(() => {
    if (!aberto) return;

    carregarNotificacoes();

    const intervalo = setInterval(() => {
      carregarNotificacoes(false);
    }, INTERVALO_ATUALIZACAO);

    return () => {
      clearInterval(intervalo);

      listaRequestRef.current?.abort();
    };

  }, [aberto, carregarNotificacoes]);

  // ===================================================
  // FECHAR AO CLICAR FORA
  // ===================================================

  useEffect(() => {
    if (!aberto) return;

    function clicarFora(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(
          event.target
        )
      ) {
        setAberto(false);
      }
    }

    function pressionarTecla(event) {
      if (event.key === "Escape") {
        setAberto(false);

        botaoRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      clicarFora
    );

    document.addEventListener(
      "keydown",
      pressionarTecla
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        clicarFora
      );

      document.removeEventListener(
        "keydown",
        pressionarTecla
      );
    };

  }, [aberto]);

  // ===================================================
  // MARCAR UMA NOTIFICACAO COMO LIDA
  // ===================================================

  async function marcarComoLida(notificacao) {
    if (
      Number(notificacao.notificacao_lida) === 1 ||
      processando
    ) {
      return;
    }

    setProcessando(true);

    setErro("");

    try {
      await requisicao(
        `/notificacoes/${notificacao.notificacao_id}/lida`,
        "PATCH"
      );

      await carregarNotificacoes(false);

      await atualizarContador();

    } catch (error) {
      setErro(error.message);

    } finally {
      setProcessando(false);
    }
  }

  // ===================================================
  // MARCAR TODAS COMO LIDAS
  // ===================================================

  async function marcarTodasComoLidas() {
    if (processando || naoLidas === 0) {
      return;
    }

    setProcessando(true);

    setErro("");

    try {
      await requisicao(
        "/notificacoes/marcar-todas-lidas",
        "PATCH"
      );

      await carregarNotificacoes(false);

      await atualizarContador();

    } catch (error) {
      setErro(error.message);

    } finally {
      setProcessando(false);
    }
  }

  // ===================================================
  // ALTERAR FILTRO
  // ===================================================

  function alterarFiltro(novoFiltro) {
    setPagina(1);

    setFiltro(novoFiltro);
  }

  // ===================================================
  // INTERFACE
  // ===================================================

  return (
    <div
      className="hope-notificacoes"
      ref={containerRef}
    >

      {/* BOTAO DO SINO */}

      <button
        ref={botaoRef}
        type="button"
        className={
          `hope-notificacoes-botao ${aberto ? "ativo" : ""
          }`
        }
        onClick={() =>
          setAberto(valor => !valor)
        }
        aria-label={
          `Notificações: ${naoLidas} não lidas`
        }
        aria-expanded={aberto}
        title="Notificações"
      >
        <Icone
          nome="sino"
          tamanho={25}
        />

        {naoLidas > 0 && (
          <span className="hope-notificacoes-contador">
            {naoLidas > 99 ? "99+" : naoLidas}
          </span>
        )}
      </button>

      {/* PAINEL DE NOTIFICACOES */}

      {aberto && (
        <section
          className="hope-notificacoes-painel"
          aria-label="Central de notificações"
        >

          {/* CABECALHO */}

          <div className="hope-notificacoes-cabecalho">
            <div>
              <h3>Notificações</h3>

              <p>
                {naoLidas === 0
                  ? "Você está em dia!"
                  : `${naoLidas} não lida(s)`
                }
              </p>
            </div>

            <button
              type="button"
              className="hope-notificacoes-fechar"
              onClick={() => {
                setAberto(false);

                botaoRef.current?.focus();
              }}
              aria-label="Fechar notificações"
            >
              <Icone nome="fechar" />
            </button>
          </div>

          {/* ACOES */}

          <div className="hope-notificacoes-acoes">
            <button
              type="button"
              className="hope-notificacoes-ler-todas"
              disabled={
                naoLidas === 0 ||
                processando
              }
              onClick={marcarTodasComoLidas}
            >
              <Icone
                nome="concluido"
                tamanho={17}
              />

              Marcar todas como lidas
            </button>

            <button
              type="button"
              className="hope-notificacoes-atualizar"
              onClick={() => {
                carregarNotificacoes();

                atualizarContador();
              }}
              title="Atualizar notificações"
              aria-label="Atualizar notificações"
            >
              <Icone
                nome="atualizar"
                tamanho={19}
              />
            </button>
          </div>

          {/* FILTROS */}

          <div className="hope-notificacoes-filtros">
            <button
              type="button"
              className={
                filtro === "todas"
                  ? "selecionado"
                  : ""
              }
              onClick={() =>
                alterarFiltro("todas")
              }
            >
              Todas
            </button>

            <button
              type="button"
              className={
                filtro === "nao_lidas"
                  ? "selecionado"
                  : ""
              }
              onClick={() =>
                alterarFiltro("nao_lidas")
              }
            >
              Não lidas

              {naoLidas > 0 && (
                <span>{naoLidas}</span>
              )}
            </button>
          </div>

          {/* MENSAGEM DE ERRO */}

          {erro && (
            <div
              className="hope-notificacoes-erro"
              role="alert"
            >
              {erro}

              <button
                type="button"
                onClick={() => {
                  carregarNotificacoes();

                  atualizarContador();
                }}
              >
                Tentar novamente
              </button>
            </div>
          )}

          {/* LISTA DE NOTIFICACOES */}

          <div className="hope-notificacoes-lista">

            {carregando ? (
              <div className="hope-notificacoes-vazio">
                <div className="hope-notificacoes-spinner" />

                <p>
                  Carregando notificações...
                </p>
              </div>

            ) : erro && notificacoes.length === 0 ? (

              <div className="hope-notificacoes-vazio">
                <Icone
                  nome="cancelado"
                  tamanho={42}
                />

                <h4>
                  Não foi possível carregar
                </h4>

                <p>
                  Verifique a conexão com a API.
                </p>
              </div>

            ) : notificacoes.length === 0 ? (

              <div className="hope-notificacoes-vazio">
                <Icone
                  nome="sino"
                  tamanho={42}
                />

                <h4>
                  {filtro === "nao_lidas"
                    ? "Tudo em dia!"
                    : "Nenhuma notificação"
                  }
                </h4>

                <p>
                  {filtro === "nao_lidas"
                    ? "Você não possui notificações não lidas."
                    : "Seus avisos de agendamentos e pagamentos aparecerão aqui."
                  }
                </p>
              </div>

            ) : (

              notificacoes.map(notificacao => {
                const lida =
                  Number(
                    notificacao.notificacao_lida
                  ) === 1;

                const visual =
                  TIPOS[
                  notificacao.notificacao_tipo
                  ] || {
                    icone: "sino",
                    classe: "dourado"
                  };

                return (
                  <button
                    type="button"
                    key={notificacao.notificacao_id}
                    className={
                      `hope-notificacoes-item ${lida ? "lida" : "nao-lida"
                      }`
                    }
                    disabled={processando}
                    onClick={() =>
                      marcarComoLida(notificacao)
                    }
                  >

                    <div
                      className={
                        `hope-notificacoes-icone ${visual.classe}`
                      }
                    >
                      <Icone nome={visual.icone} />
                    </div>

                    <div className="hope-notificacoes-conteudo">
                      <h4>
                        {notificacao.notificacao_titulo}
                      </h4>

                      <p>
                        {notificacao.notificacao_mensagem}
                      </p>

                      <span className="hope-notificacoes-tempo">
                        <Icone
                          nome="relogio"
                          tamanho={13}
                        />

                        {formatarTempo(
                          notificacao.notificacao_criada_em
                        )}
                      </span>
                    </div>

                    {!lida && (
                      <span
                        className="hope-notificacoes-ponto"
                        aria-label="Não lida"
                      />
                    )}

                  </button>
                );
              })

            )}

          </div>

          {/* PAGINACAO */}

          {totalPaginas > 1 && (
            <div className="hope-notificacoes-paginacao">
              <button
                type="button"
                disabled={
                  pagina <= 1 ||
                  carregando
                }
                onClick={() =>
                  setPagina(valor =>
                    Math.max(1, valor - 1)
                  )
                }
              >
                Anterior
              </button>

              <span>
                {pagina} de {totalPaginas}
              </span>

              <button
                type="button"
                disabled={
                  pagina >= totalPaginas ||
                  carregando
                }
                onClick={() =>
                  setPagina(valor =>
                    Math.min(
                      totalPaginas,
                      valor + 1
                    )
                  )
                }
              >
                Próxima
              </button>
            </div>
          )}

          {/* RODAPE */}

          <div className="hope-notificacoes-rodape">
            Barbearia Hope • Central de notificações
          </div>

        </section>
      )}

    </div>
  );
}