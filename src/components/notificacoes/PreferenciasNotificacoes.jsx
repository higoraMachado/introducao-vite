import { useEffect, useState } from "react";
import "./PreferenciasNotificacoes.css";
import AtivacaoPush from "./AtivacaoPush";

const API =
  import.meta.env.VITE_API_URL ||
  "http://localhost:3333";

// =====================================================
// CANAIS DE NOTIFICACAO
// =====================================================

const CANAIS = [
  {
    campo: "canal_interno",
    titulo: "Notificações internas",
    descricao: "Receba avisos no sino dentro do sistema.",
    icone: "🔔"
  },
  {
    campo: "canal_push",
    titulo: "Notificações Push",
    descricao: "Receba avisos no navegador e dispositivos compatíveis.",
    icone: "📱"
  }
];

// =====================================================
// TIPOS DE EVENTOS
// =====================================================

const EVENTOS = [
  {
    campo: "novo_agendamento",
    titulo: "Novos agendamentos",
    descricao: "Quando um novo atendimento for agendado."
  },
  {
    campo: "alteracao_agendamento",
    titulo: "Alterações de agendamento",
    descricao: "Quando um atendimento for alterado."
  },
  {
    campo: "cancelamento_agendamento",
    titulo: "Cancelamentos",
    descricao: "Quando um atendimento for cancelado."
  },
  {
    campo: "confirmacao_agendamento",
    titulo: "Confirmações",
    descricao: "Quando um atendimento for confirmado."
  },
  {
    campo: "lembrete_agendamento",
    titulo: "Lembretes de atendimento",
    descricao: "Quando estiver próximo do horário agendado."
  },
  {
    campo: "pagamento_aprovado",
    titulo: "Pagamentos aprovados",
    descricao: "Quando um pagamento for confirmado."
  },
  {
    campo: "servico_concluido",
    titulo: "Serviços concluídos",
    descricao: "Quando um atendimento for finalizado."
  }
];

const CAMPOS_BOOLEANOS = [
  ...CANAIS.map(item => item.campo),
  ...EVENTOS.map(item => item.campo),
  "lembrete_24h"
];

// =====================================================
// REQUISICOES PARA API
// =====================================================

async function requisicao(
  metodo = "GET",
  dados = null,
  signal
) {

  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Usuário não autenticado.");
  }

  const resposta = await fetch(
    `${API.replace(/\/$/, "")}/notificacoes/preferencias`,
    {
      method: metodo,
      signal,

      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },

      ...(dados !== null
        ? { body: JSON.stringify(dados) }
        : {})
    }
  );

  const resultado = await resposta
    .json()
    .catch(() => ({}));

  if (
    !resposta.ok ||
    resultado.sucesso === false
  ) {
    throw new Error(
      resultado.mensagem ||
      resultado.message ||
      "Não foi possível acessar as preferências."
    );
  }

  if (!resultado.dados) {
    throw new Error(
      "A API não retornou as preferências."
    );
  }

  return resultado.dados;
}

// =====================================================
// NORMALIZAR CONFIGURACOES
// =====================================================

function normalizarPreferencias(dados) {

  const preferencias = {};

  for (const campo of CAMPOS_BOOLEANOS) {

    preferencias[campo] =
      dados[campo] === true ||
      Number(dados[campo]) === 1;

  }

  preferencias.lembrete_minutos =
    Number(dados.lembrete_minutos) || 60;

  preferencias.whatsapp_consentimento_em =
    dados.whatsapp_consentimento_em || null;

  preferencias.whatsapp_consentimento_telefone =
    dados.whatsapp_consentimento_telefone || null;

  return preferencias;
}

function normalizarTelefone(telefone) {

  let numero = String(
    telefone || ""
  ).replace(/\D/g, "");

  if (
    numero.length === 10 ||
    numero.length === 11
  ) {
    numero = "55" + numero;
  }

  return numero;
}

// =====================================================
// BOTAO DE ATIVAR E DESATIVAR
// =====================================================

function Interruptor({
  ativo,
  onChange,
  titulo,
  disabled = false
}) {

  return (

    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      aria-label={titulo}
      disabled={disabled}
      onClick={() => onChange(!ativo)}
      className={
        `hope-pref-switch ${ativo ? "ativo" : ""}`
      }
    >
      <span />
    </button>

  );
}

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export default function PreferenciasNotificacoes({
  telefone = ""
}) {

  const [preferencias, setPreferencias] =
    useState(null);

  const [original, setOriginal] =
    useState(null);

  const [carregando, setCarregando] =
    useState(true);

  const [salvando, setSalvando] =
    useState(false);

  const [consentimento, setConsentimento] =
    useState(false);

  const [erro, setErro] =
    useState("");

  const [sucesso, setSucesso] =
    useState("");

  const [recarregar, setRecarregar] =
    useState(0);

  // ===================================================
  // CARREGAR PREFERENCIAS DO USUARIO
  // ===================================================

  useEffect(() => {

    const controller = new AbortController();

    async function carregar() {

      setCarregando(true);
      setErro("");
      setSucesso("");

      try {

        const dados = await requisicao(
          "GET",
          null,
          controller.signal
        );

        if (controller.signal.aborted) {
          return;
        }

        const normalizado =
          normalizarPreferencias(dados);

        setPreferencias(normalizado);

        setOriginal({ ...normalizado });

        setConsentimento(false);

      } catch (error) {

        if (error.name !== "AbortError") {

          setErro(error.message);

        }

      } finally {

        if (!controller.signal.aborted) {

          setCarregando(false);

        }

      }

    }

    carregar();

    return () => controller.abort();

  }, [recarregar]);

  // ===================================================
  // ALTERAR UMA CONFIGURACAO
  // ===================================================

  function alterar(campo, valor) {

    setPreferencias(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    if (
      campo === "canal_whatsapp" &&
      !valor
    ) {
      setConsentimento(false);
    }

    setSucesso("");
    setErro("");

  }

  // ===================================================
  // VALIDAR TELEFONE E CONSENTIMENTO
  // ===================================================

  const telefoneNormalizado =
    normalizarTelefone(telefone);

  const telefoneValido =
    /^55\d{10,11}$/.test(
      telefoneNormalizado
    );

  const consentimentoExistente = Boolean(

    original?.canal_whatsapp &&

    original?.whatsapp_consentimento_em &&

    normalizarTelefone(
      original?.whatsapp_consentimento_telefone
    ) === telefoneNormalizado

  );

  const precisaConsentimento = Boolean(

    preferencias?.canal_whatsapp &&

    !consentimentoExistente

  );

  // ===================================================
  // VERIFICAR ALTERACOES
  // ===================================================

  const houveAlteracao = Boolean(

    preferencias &&

    original &&

    (
      CAMPOS_BOOLEANOS.some(
        campo =>
          preferencias[campo] !==
          original[campo]
      ) ||

      preferencias.lembrete_minutos !==
        original.lembrete_minutos ||

      (precisaConsentimento && consentimento)
    )

  );

  // ===================================================
  // SALVAR PREFERENCIAS
  // ===================================================

  async function salvar(event) {

    event.preventDefault();

    if (
      salvando ||
      !preferencias ||
      !houveAlteracao
    ) {
      return;
    }

    setErro("");
    setSucesso("");

    if (
      preferencias.canal_whatsapp &&
      !telefoneValido
    ) {

      setErro(
        "Cadastre um telefone válido no seu perfil antes de ativar o WhatsApp."
      );

      return;

    }

    if (
      precisaConsentimento &&
      !consentimento
    ) {

      setErro(
        "Autorize o recebimento de mensagens pelo WhatsApp."
      );

      return;

    }

    setSalvando(true);

    try {

      const dados = {};

      for (const campo of CAMPOS_BOOLEANOS) {

        dados[campo] = preferencias[campo];

      }

      dados.lembrete_minutos =
        Number(preferencias.lembrete_minutos);

      if (
        precisaConsentimento &&
        consentimento
      ) {

        dados.whatsapp_consentimento = true;

      }

      const resultado = await requisicao(
        "PUT",
        dados
      );

      const normalizado =
        normalizarPreferencias(resultado);

      setPreferencias(normalizado);

      setOriginal({ ...normalizado });

      setConsentimento(false);

      setSucesso(
        "Preferências salvas com sucesso!"
      );

    } catch (error) {

      setErro(error.message);

    } finally {

      setSalvando(false);

    }

  }

  // ===================================================
  // CANCELAR ALTERACOES
  // ===================================================

  function cancelar() {

    if (!original) return;

    setPreferencias({ ...original });

    setConsentimento(false);

    setErro("");

    setSucesso("");

  }

  // ===================================================
  // CARREGAMENTO
  // ===================================================

  if (carregando) {

    return (

      <section className="hope-pref-card">

        <div className="hope-pref-loading">

          <div className="hope-pref-spinner" />

          <p>Carregando preferências...</p>

        </div>

      </section>

    );

  }

  // ===================================================
  // ERRO AO CARREGAR
  // ===================================================

  if (!preferencias) {

    return (

      <section className="hope-pref-card">

        <h3>Preferências de notificações</h3>

        <p
          className="hope-pref-erro"
          role="alert"
        >
          {erro || "Não foi possível carregar."}
        </p>

        <button
          type="button"
          className="hope-pref-btn-salvar"
          onClick={() =>
            setRecarregar(valor => valor + 1)
          }
        >
          Tentar novamente
        </button>

      </section>

    );

  }

  const todosCanaisDesativados =

    !preferencias.canal_interno &&

    !preferencias.canal_push &&

    !preferencias.canal_whatsapp;

  // ===================================================
  // INTERFACE
  // ===================================================

  return (

    <section className="hope-pref-card">

      <div className="hope-pref-header">

        <div className="hope-pref-header-icone">
          🔔
        </div>

        <div>

          <h3>Preferências de notificações</h3>

          <p>
            Escolha quais avisos deseja receber
            e como deseja ser notificado.
          </p>

        </div>

      </div>

      <form
        className="hope-pref-form"
        onSubmit={salvar}
      >

        <fieldset disabled={salvando}>

          {/* CANAIS */}

          <div className="hope-pref-secao">

            <h4>Canais de recebimento</h4>

            <p className="hope-pref-descricao">
              Ative ou desative cada canal
              individualmente.
            </p>

            <div className="hope-pref-canais">

              {CANAIS.map(canal => (

                <div
                  className="hope-pref-canal"
                  key={canal.campo}
                >

                  <div className="hope-pref-canal-icone">
                    {canal.icone}
                  </div>

                  <div className="hope-pref-canal-texto">

                    <strong>{canal.titulo}</strong>

                    <p>{canal.descricao}</p>

                    <span
                      className={
                        preferencias[canal.campo]
                          ? "hope-pref-status ativo"
                          : "hope-pref-status"
                      }
                    >

                      {preferencias[canal.campo]
                        ? "Ativado"
                        : "Desativado"}

                    </span>

                  </div>

                  <Interruptor
                    titulo={canal.titulo}
                    ativo={
                      preferencias[canal.campo]
                    }
                    disabled={salvando}
                    onChange={valor =>
                      alterar(canal.campo, valor)
                    }
                  />

                </div>

              ))}

            </div>

           <AtivacaoPush
  habilitado={Boolean(original?.canal_push)}
/>

            {todosCanaisDesativados && (

              <div className="hope-pref-aviso">

                Todos os canais estão desativados.
                Você não receberá novos avisos
                enquanto permanecerem desligados.

              </div>

            )}

          </div>

          {/* EVENTOS */}

          <div className="hope-pref-secao">

            <h4>Tipos de notificações</h4>

            <p className="hope-pref-descricao">

              Selecione os acontecimentos
              sobre os quais deseja ser avisado.

            </p>

            <div className="hope-pref-eventos">

              {EVENTOS.map(evento => (

                <label
                  key={evento.campo}
                  className="hope-pref-evento"
                >

                  <input
                    type="checkbox"
                    checked={
                      preferencias[evento.campo]
                    }
                    onChange={event =>
                      alterar(
                        evento.campo,
                        event.target.checked
                      )
                    }
                  />

                  <div>

                    <strong>{evento.titulo}</strong>

                    <p>{evento.descricao}</p>

                  </div>

                </label>

              ))}

            </div>

          </div>

          {/* LEMBRETES */}

          <div className="hope-pref-secao">

            <h4>Horário dos lembretes</h4>

            <p className="hope-pref-descricao">

              Escolha quanto tempo antes do
              atendimento deseja receber um aviso.

            </p>

            <div className="hope-pref-lembretes">

              <label htmlFor="hope-pref-minutos">

                Antecedência do lembrete

              </label>

              <select
                id="hope-pref-minutos"
                value={
                  preferencias.lembrete_minutos
                }
                disabled={
                  !preferencias.lembrete_agendamento
                }
                onChange={event =>
                  alterar(
                    "lembrete_minutos",
                    Number(event.target.value)
                  )
                }
              >

                <option value={15}>
                  15 minutos antes
                </option>

                <option value={30}>
                  30 minutos antes
                </option>

                <option value={60}>
                  1 hora antes
                </option>

                <option value={120}>
                  2 horas antes
                </option>

                <option value={1440}>
                  24 horas antes
                </option>

              </select>

              <label className="hope-pref-check">

                <input
                  type="checkbox"
                  checked={
                    preferencias.lembrete_24h
                  }
                  disabled={
                    !preferencias.lembrete_agendamento
                  }
                  onChange={event =>
                    alterar(
                      "lembrete_24h",
                      event.target.checked
                    )
                  }
                />

                <span>

                  Receber também um lembrete
                  24 horas antes do atendimento.

                </span>

              </label>

              {!preferencias.lembrete_agendamento && (

                <p className="hope-pref-descricao">

                  Ative os lembretes de atendimento
                  para utilizar esta configuração.

                </p>

              )}

            </div>

          </div>

        </fieldset>

        {/* MENSAGENS */}

        {erro && (

          <div
            className="hope-pref-erro"
            role="alert"
          >
            {erro}
          </div>

        )}

        {sucesso && (

          <div
            className="hope-pref-sucesso"
            role="status"
          >
            ✓ {sucesso}
          </div>

        )}

        {/* BOTOES */}

        <div className="hope-pref-acoes">

          <button
            type="button"
            className="hope-pref-btn-cancelar"
            onClick={cancelar}
            disabled={
              salvando || !houveAlteracao
            }
          >
            Cancelar alterações
          </button>

          <button
            type="submit"
            className="hope-pref-btn-salvar"
            disabled={
              salvando || !houveAlteracao
            }
          >

            {salvando
              ? "Salvando..."
              : "Salvar preferências"}

          </button>

        </div>

      </form>

    </section>

  );

}