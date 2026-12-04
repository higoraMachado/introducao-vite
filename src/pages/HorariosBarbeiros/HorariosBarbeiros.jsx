import ExpedienteDia from "./ExpedienteDia";

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import logo from "../../assets/logo_login.png";
import "./HorariosBarbeiros.css";

const API_URL = "http://localhost:3333";

const DIAS = [
  { valor: "Segunda", nome: "Segunda-feira" },
  { valor: "Terca", nome: "Terça-feira" },
  { valor: "Quarta", nome: "Quarta-feira" },
  { valor: "Quinta", nome: "Quinta-feira" },
  { valor: "Sexta", nome: "Sexta-feira" },
  { valor: "Sabado", nome: "Sábado" },
  { valor: "Domingo", nome: "Domingo" }
];

const FORMULARIO_INICIAL = {
  dia: "Segunda",
  inicio: "08:00",
  fim: "12:00",
  intervalo: 30
};

export default function HorariosBarbeiro() {
  const navigate = useNavigate();
  const { id } = useParams();

  const usuario = JSON.parse(
    localStorage.getItem("usuario") || "{}"
  );

  const administrador =
    Number(usuario.usuario_tipo) === 1;

  const barbeiroId = administrador
    ? Number(id)
    : Number(usuario.usuario_id);

  const [horarios, setHorarios] = useState([]);

  const [formulario, setFormulario] = useState({
    ...FORMULARIO_INICIAL
  });

  const [editando, setEditando] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [pronto, setPronto] = useState(false);

  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  /* ==========================================
     COMUNICAÇÃO COM A API
  ========================================== */

  async function requisicao(
    endpoint,
    method = "GET",
    body
  ) {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error(
        "Sua sessão expirou. Faça login novamente."
      );
    }

    const resposta = await fetch(
      `${API_URL}${endpoint}`,
      {
        method,

        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },

        ...(body !== undefined && {
          body: JSON.stringify(body)
        })
      }
    );

    const resultado = await resposta.json();

    if (!resposta.ok || resultado.sucesso === false) {
      throw new Error(
        resultado.message ||
        "Não foi possível concluir a operação."
      );
    }

    return resultado.dados;
  }

  /* ==========================================
     CARREGAR HORÁRIOS
  ========================================== */

  async function carregarHorarios() {
    const lista = await requisicao(
      `/horarios-disponiveis?usuario_id=${barbeiroId}`
    );

    if (!Array.isArray(lista)) {
      throw new Error("Lista de horários inválida.");
    }

    setHorarios(lista);
    setPronto(true);
  }

  useEffect(() => {
    async function iniciar() {
      setCarregando(true);
      setPronto(false);
      setErro("");

      try {
        if (
          !Number.isInteger(barbeiroId) ||
          barbeiroId <= 0
        ) {
          throw new Error(
            "Selecione um barbeiro válido."
          );
        }

        await carregarHorarios();

      } catch (error) {
        setErro(error.message);

      } finally {
        setCarregando(false);
      }
    }

    iniciar();
  }, [barbeiroId]);

  /* ==========================================
     CONTROLE DO FORMULÁRIO
  ========================================== */

  function alterarFormulario(event) {
    const { name, value } = event.target;

    setFormulario(anterior => ({
      ...anterior,
      [name]: value
    }));

    setErro("");
    setMensagem("");
  }

  function limparFormulario() {
    setFormulario({
      ...FORMULARIO_INICIAL
    });

    setEditando(null);
  }

  /* ==========================================
     CADASTRAR E ATUALIZAR HORÁRIOS
  ========================================== */

  async function salvarHorario(event) {
    event.preventDefault();

    if (salvando || !pronto) return;

    setErro("");
    setMensagem("");

    if (formulario.inicio >= formulario.fim) {
      setErro(
        "O horário final deve ser maior que o inicial."
      );
      return;
    }

    setSalvando(true);

    try {
      const dados = {
        usuario_id: barbeiroId,

        horario_disponivel_dia_semana:
          formulario.dia,

        horario_disponivel_hora_inicio:
          formulario.inicio,

        horario_disponivel_hora_fim:
          formulario.fim,

        horario_disponivel_intervalo:
          Number(formulario.intervalo)
      };

      if (editando !== null) {
        await requisicao(
          `/horarios-disponiveis/${editando}`,
          "PUT",
          dados
        );
      } else {
        await requisicao(
          "/horarios-disponiveis",
          "POST",
          dados
        );
      }

      setMensagem(
        editando !== null
          ? "Horário atualizado com sucesso!"
          : "Horário cadastrado com sucesso!"
      );

      limparFormulario();

      await carregarHorarios();

    } catch (error) {
      setErro(error.message);

    } finally {
      setSalvando(false);
    }
  }

  /* ==========================================
     EDITAR HORÁRIO
  ========================================== */

  function editarHorario(horario) {
    setEditando(
      horario.horario_disponivel_id
    );

    setFormulario({
      dia: horario.horario_disponivel_dia_semana,

      inicio: String(
        horario.horario_disponivel_hora_inicio
      ).substring(0, 5),

      fim: String(
        horario.horario_disponivel_hora_fim
      ).substring(0, 5),

      intervalo:
        horario.horario_disponivel_intervalo
    });

    setMensagem("");
    setErro("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  /* ==========================================
     REMOVER HORÁRIO
  ========================================== */

  async function removerHorario(horario) {
    if (salvando) return;

    const confirmar = window.confirm(
      "Deseja remover este período de atendimento? " +
      "Ele deixará de estar disponível para novos agendamentos."
    );

    if (!confirmar) return;

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      await requisicao(
        `/horarios-disponiveis/${horario.horario_disponivel_id}`,
        "DELETE"
      );

      if (
        editando === horario.horario_disponivel_id
      ) {
        limparFormulario();
      }

      setMensagem("Horário removido com sucesso!");

      await carregarHorarios();

    } catch (error) {
      setErro(error.message);

    } finally {
      setSalvando(false);
    }
  }

  /* ==========================================
     NAVEGAÇÃO
  ========================================== */

  function voltar() {
    navigate(
      administrador
        ? "/barbeiros"
        : "/dashboardBarbeiro"
    );
  }

  /* ==========================================
     INDICADORES
  ========================================== */

  const diasDisponiveis = DIAS.filter(dia =>
    horarios.some(horario =>
      horario.horario_disponivel_dia_semana ===
      dia.valor
    )
  ).length;

  /* ==========================================
     INTERFACE
  ========================================== */

  return (
    <main className="hb-page">

      {/* CABEÇALHO */}

      <header className="hb-header">

        <button
          type="button"
          className="hb-logo"
          onClick={voltar}
        >
          <img
            src={logo}
            alt="Barbearia Hope"
          />
        </button>

        <div>
          <h1>Barbearia Hope</h1>
          <p>Gerenciamento de disponibilidade</p>
        </div>

        <button
          type="button"
          className="hb-btn-outline"
          onClick={voltar}
        >
          ← Voltar
        </button>

      </header>

      <section className="hb-content">

        {/* TÍTULO DA PÁGINA */}

        <div className="hb-heading">

          <span>
            {administrador
              ? "ÁREA ADMINISTRATIVA"
              : "ÁREA DO BARBEIRO"}
          </span>

          <h2>
            {administrador
              ? "Horários do barbeiro"
              : "Meus horários"}
          </h2>

          <p>
            Configure os dias e horários disponíveis
            para atendimento dos clientes.
          </p>

        </div>

        {/* MENSAGENS */}

        {erro && (
          <div className="hb-alert erro">
            {erro}
          </div>
        )}

        {mensagem && (
          <div className="hb-alert sucesso">
            {mensagem}
          </div>
        )}

        {/* CARREGAMENTO */}

        {carregando ? (
          <div className="hb-card">
            Carregando horários...
          </div>
        ) : !pronto ? (
          <div className="hb-card">
            Não foi possível carregar os horários.
          </div>
        ) : (
          <>

            {/* NOVA FUNCIONALIDADE:
                DISPONIBILIDADE POR DATA */}

            <ExpedienteDia
              barbeiroId={barbeiroId}
              key={JSON.stringify(horarios)}
            />

            {/* INDICADORES EXISTENTES */}

            <div className="hb-stats">

              <div className="hb-stat">
                <span>Dias de atendimento</span>
                <strong>{diasDisponiveis}</strong>
              </div>

              <div className="hb-stat">
                <span>Períodos cadastrados</span>
                <strong>{horarios.length}</strong>
              </div>

              <div className="hb-stat">
                <span>Dias indisponíveis</span>
                <strong>
                  {7 - diasDisponiveis}
                </strong>
              </div>

            </div>

            {/* FORMULÁRIO DE HORÁRIOS SEMANAIS */}

            <section className="hb-card">

              <h3>
                {editando !== null
                  ? "Editar horário"
                  : "Adicionar horário disponível"}
              </h3>

              <p className="hb-description">
                Cadastre um período para cada turno
                de atendimento.
              </p>

              <form
                className="hb-form"
                onSubmit={salvarHorario}
              >

                {/* DIA DA SEMANA */}

                <div className="hb-field">
                  <label>Dia da semana</label>

                  <select
                    name="dia"
                    value={formulario.dia}
                    onChange={alterarFormulario}
                    disabled={salvando}
                    required
                  >
                    {DIAS.map(dia => (
                      <option
                        key={dia.valor}
                        value={dia.valor}
                      >
                        {dia.nome}
                      </option>
                    ))}
                  </select>
                </div>

                {/* HORÁRIO INICIAL */}

                <div className="hb-field">
                  <label>Horário inicial</label>

                  <input
                    type="time"
                    name="inicio"
                    value={formulario.inicio}
                    onChange={alterarFormulario}
                    disabled={salvando}
                    required
                  />
                </div>

                {/* HORÁRIO FINAL */}

                <div className="hb-field">
                  <label>Horário final</label>

                  <input
                    type="time"
                    name="fim"
                    value={formulario.fim}
                    onChange={alterarFormulario}
                    disabled={salvando}
                    required
                  />
                </div>

                {/* INTERVALO */}

                <div className="hb-field">
                  <label>Intervalo em minutos</label>

                  <input
                    type="number"
                    name="intervalo"
                    min="5"
                    max="120"
                    step="1"
                    value={formulario.intervalo}
                    onChange={alterarFormulario}
                    disabled={salvando}
                    required
                  />
                </div>

                {/* BOTÕES DO FORMULÁRIO */}

                <div className="hb-form-actions">

                  {editando !== null && (
                    <button
                      type="button"
                      className="hb-btn-outline"
                      onClick={limparFormulario}
                      disabled={salvando}
                    >
                      Cancelar edição
                    </button>
                  )}

                  <button
                    type="submit"
                    className="hb-btn-primary"
                    disabled={salvando}
                  >
                    {salvando
                      ? "Salvando..."
                      : editando !== null
                        ? "Salvar alterações"
                        : "+ Adicionar horário"}
                  </button>

                </div>

              </form>

            </section>

            {/* DISPONIBILIDADE SEMANAL */}

            <section className="hb-card">

              <h3>Disponibilidade semanal</h3>

              <p className="hb-description">
                Gerencie seus períodos de atendimento.
              </p>

              <div className="hb-semana">

                {DIAS.map(dia => {

                  const periodos = horarios.filter(
                    horario =>
                      horario.horario_disponivel_dia_semana
                      === dia.valor
                  );

                  return (
                    <article
                      className="hb-dia"
                      key={dia.valor}
                    >

                      {/* CABEÇALHO DO DIA */}

                      <div className="hb-dia-header">

                        <h4>{dia.nome}</h4>

                        <span
                          className={
                            `hb-status ${
                              periodos.length
                                ? "ativo"
                                : "inativo"
                            }`
                          }
                        >
                          {periodos.length
                            ? "Disponível"
                            : "Indisponível"}
                        </span>

                      </div>

                      {/* PERÍODOS DO DIA */}

                      {periodos.length === 0 ? (
                        <p className="hb-sem-horario">
                          Nenhum horário disponível.
                        </p>
                      ) : (
                        periodos.map(horario => (

                          <div
                            className="hb-periodo"
                            key={
                              horario.horario_disponivel_id
                            }
                          >

                            <div className="hb-periodo-info">

                              <strong>
                                {
                                  String(
                                    horario.horario_disponivel_hora_inicio
                                  ).substring(0, 5)
                                }

                                {" — "}

                                {
                                  String(
                                    horario.horario_disponivel_hora_fim
                                  ).substring(0, 5)
                                }
                              </strong>

                              <small>
                                Intervalo de {
                                  horario.horario_disponivel_intervalo
                                } minutos
                              </small>

                            </div>

                            {/* AÇÕES */}

                            <div className="hb-periodo-acoes">

                              <button
                                type="button"
                                className="hb-editar"
                                disabled={salvando}
                                onClick={() =>
                                  editarHorario(horario)
                                }
                              >
                                ✎ Editar
                              </button>

                              <button
                                type="button"
                                className="hb-remover"
                                disabled={salvando}
                                onClick={() =>
                                  removerHorario(horario)
                                }
                              >
                                Remover
                              </button>

                            </div>

                          </div>

                        ))
                      )}

                    </article>
                  );
                })}

              </div>

            </section>

          </>
        )}

      </section>

    </main>
  );
}