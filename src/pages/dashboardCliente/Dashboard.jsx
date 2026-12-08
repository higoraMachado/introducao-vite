import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";
import logoHope from "../../assets/logo_login.png";
import SinoNotificacoes from "../../components/notificacoes/SinoNotificacoes";

const API_URL = "http://localhost:3333";

function linkWhatsApp(telefone) {
  let numero = String(telefone ?? "").replace(/\D/g, "");

  if (numero.length === 10 || numero.length === 11) {
    numero = `55${numero}`;
  }

  if (!/^55[1-9]\d{9,10}$/.test(numero)) {
    return null;
  }

  const mensagem =
    "Olá! Tenho um agendamento com você na Barbearia Hope e gostaria de tirar uma dúvida.";

  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}

function Dashboard() {
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState(null);
  const [agendamento, setAgendamento] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [servicos, setServicos] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [carregandoServicos, setCarregandoServicos] = useState(true);

  const [erro, setErro] = useState("");
  const [erroServicos, setErroServicos] = useState("");

  function pegarToken() {
    return localStorage.getItem("token");
  }

  function pegarUsuarioSalvo() {
    try {
      const usuarioSalvo = localStorage.getItem("usuario");

      if (!usuarioSalvo) {
        return null;
      }

      return JSON.parse(usuarioSalvo);
    } catch (error) {
      console.error(
        "Erro ao ler usuário do localStorage:",
        error
      );

      return null;
    }
  }

  async function requisicaoAPI(caminho, opcoes = {}) {
    const token = pegarToken();

    if (!token) {
      navigate("/login", {
        replace: true,
      });

      throw new Error("Usuário não autenticado.");
    }

    const resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,

      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(opcoes.headers || {}),
      },
    });

    let dados = null;

    try {
      dados = await resposta.json();
    } catch {
      dados = null;
    }

    if (resposta.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("usuario");

      navigate("/login", {
        replace: true,
      });

      throw new Error("Sua sessão expirou.");
    }

    if (!resposta.ok) {
      throw new Error(
        dados?.mensagem ||
          dados?.message ||
          dados?.erro ||
          "Erro ao comunicar com a API."
      );
    }

    return dados;
  }

  function formatarData(data) {
    if (!data) {
      return "";
    }

    const texto = String(data);

    const somenteData = texto.includes("T")
      ? texto.split("T")[0]
      : texto.includes(" ")
        ? texto.split(" ")[0]
        : texto.substring(0, 10);

    const partes = somenteData.split("-");

    if (partes.length !== 3) {
      return somenteData;
    }

    const [ano, mes, dia] = partes;

    return `${dia}/${mes}/${ano}`;
  }

  function extrairHorario(dataHora) {
    if (!dataHora) {
      return "";
    }

    const texto = String(dataHora);

    if (texto.includes("T")) {
      return texto.split("T")[1].substring(0, 5);
    }

    if (texto.includes(" ")) {
      return texto.split(" ")[1].substring(0, 5);
    }

    return "";
  }

  function formatarValor(valor) {
    if (
      valor === null ||
      valor === undefined ||
      valor === ""
    ) {
      return "Não informado";
    }

    const numero = Number(valor);

    if (!Number.isFinite(numero)) {
      return "Não informado";
    }

    return numero.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function pegarDataAgendamento(item) {
    return item.agendamento_dt_hr_inicio || item.data || "";
  }

  function pegarUsuarioId(usuarioAtual) {
    return Number(
      usuarioAtual?.usuario_id ||
        usuarioAtual?.id ||
        0
    );
  }

  function pegarNomeServico(item) {
    return (
      item.servico_nome ||
      item.nome_servico ||
      item.servico ||
      "Serviço"
    );
  }

  function pegarNomeBarbeiro(item) {
    return (
      item.barbeiro_nome ||
      item.usuario_nome_barbeiro ||
      item.nome_barbeiro ||
      item.barbeiro ||
      "Barbeiro"
    );
  }

  function pegarValor(item) {
    return (
      item.servico_preco ??
      item.valor ??
      item.preco ??
      null
    );
  }

  function pertenceAoCliente(item, usuarioId) {
    const idCliente = Number(
      item.usuario_id ||
        item.cliente_id ||
        item.usuario_cliente_id ||
        0
    );

    return idCliente === usuarioId;
  }

  function pegarStatus(item) {
    return String(
      item.agendamento_status ||
        item.status ||
        ""
    )
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function estaCancelado(item) {
    const status = pegarStatus(item);

    return (
      status === "cancelado" ||
      status === "cancelada"
    );
  }

  function estaConcluido(item) {
    const status = pegarStatus(item);

    return (
      status === "concluido" ||
      status === "finalizado"
    );
  }

  function formatarAgendamento(item) {
    const dataHora = pegarDataAgendamento(item);

    return {
      id: item.agendamento_id || item.id,

      data: formatarData(dataHora),

      dataOriginal: dataHora,

      horario: extrairHorario(dataHora),

      servico: pegarNomeServico(item),

      barbeiro: pegarNomeBarbeiro(item),

      whatsapp: linkWhatsApp(item.barbeiro_telefone),

      valor: pegarValor(item),

      status:
        item.agendamento_status ||
        item.status ||
        "Não informado",

      original: item,
    };
  }

  async function carregarPerfil() {
    const usuarioLocal = pegarUsuarioSalvo();

    if (usuarioLocal) {
      setUsuario(usuarioLocal);
    }

    try {
      const resposta = await requisicaoAPI(
        "/usuarios/perfil"
      );

      if (resposta?.dados) {
        const usuarioAPI = {
          ...(usuarioLocal || {}),
          ...resposta.dados,
        };

        setUsuario(usuarioAPI);

        localStorage.setItem(
          "usuario",
          JSON.stringify(usuarioAPI)
        );

        return usuarioAPI;
      }
    } catch (error) {
      console.error(
        "Erro ao carregar perfil:",
        error
      );

      if (usuarioLocal && pegarToken()) {
        return usuarioLocal;
      }

      throw error;
    }

    return usuarioLocal;
  }

  async function carregarAgendamentos(usuarioAtual) {
    const usuarioId = pegarUsuarioId(usuarioAtual);

    if (!usuarioId) {
      setAgendamento(null);
      setHistorico([]);
      return;
    }

    const resposta = await requisicaoAPI(
      "/agendamentos"
    );

    const lista = Array.isArray(resposta?.dados)
      ? resposta.dados
      : [];

    const meusAgendamentos = lista.filter((item) =>
      pertenceAoCliente(item, usuarioId)
    );

    const agora = new Date();

    const futuros = meusAgendamentos
      .filter(
        (item) =>
          !estaCancelado(item) &&
          !estaConcluido(item)
      )
      .filter((item) => {
        const data = new Date(
          pegarDataAgendamento(item)
        );

        if (Number.isNaN(data.getTime())) {
          return false;
        }

        return data >= agora;
      })
      .sort((a, b) => {
        return (
          new Date(pegarDataAgendamento(a)) -
          new Date(pegarDataAgendamento(b))
        );
      });

    if (futuros.length > 0) {
      setAgendamento(
        formatarAgendamento(futuros[0])
      );
    } else {
      setAgendamento(null);
    }

    const anteriores = meusAgendamentos
      .filter(
        (item) =>
          !estaCancelado(item) &&
          estaConcluido(item)
      )
      .sort((a, b) => {
        return (
          new Date(pegarDataAgendamento(b)) -
          new Date(pegarDataAgendamento(a))
        );
      })
      .map(formatarAgendamento);

    setHistorico(anteriores);
  }

  async function carregarServicos() {
    try {
      setCarregandoServicos(true);
      setErroServicos("");

      const resposta = await requisicaoAPI(
        "/servicos"
      );

      const lista = Array.isArray(resposta?.dados)
        ? resposta.dados
        : [];

      const servicosAtivos = lista.filter(
        (servico) =>
          Number(servico.servico_ativo) === 1
      );

      setServicos(servicosAtivos);
    } catch (error) {
      console.error(
        "Erro ao carregar serviços:",
        error
      );

      setServicos([]);

      setErroServicos(
        error?.message ||
          "Não foi possível carregar os serviços."
      );
    } finally {
      setCarregandoServicos(false);
    }
  }

  async function carregarDashboard() {
    try {
      setCarregando(true);
      setErro("");

      const token = pegarToken();

      if (!token) {
        navigate("/login", {
          replace: true,
        });

        return;
      }

      const usuarioAtual = await carregarPerfil();

      if (!usuarioAtual) {
        throw new Error(
          "Não foi possível identificar o usuário."
        );
      }

      await Promise.all([
        carregarAgendamentos(usuarioAtual),
        carregarServicos(),
      ]);
    } catch (error) {
      console.error(
        "Erro ao carregar dashboard:",
        error
      );

      setErro(
        error?.message ||
          "Erro ao carregar o dashboard."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDashboard();
  }, []);

  function irParaAgendamento() {
    navigate("/agendamento");
  }

  function irParaPerfil() {
    navigate("/perfil");
  }

  const nomeUsuario =
    usuario?.usuario_nome ||
    usuario?.nome ||
    "Cliente";

  return (
    <main className="dashboard-page">

      {/* CABEÇALHO */}

      <header className="dashboard-header">

  <div className="dashboard-logo">
    <img
      src={logoHope}
      alt="Hope Barbearia"
    />
  </div>

  <div className="dashboard-title">

    <h1>Área do Cliente</h1>

    <p>Bem-vindo à Hope Barbearia</p>

  </div>

  <div className="hope-cliente-header-acoes">

    {/* SINO DE NOTIFICACOES */}

    <SinoNotificacoes />

    {/* PERFIL DO CLIENTE */}

    <button
      className="dashboard-user"
      onClick={irParaPerfil}
    >

      <div className="user-avatar">

        {nomeUsuario.charAt(0).toUpperCase()}

      </div>

      <div className="user-info">

        <strong>{nomeUsuario}</strong>

        <span>Ver meu perfil</span>

      </div>

    </button>

  </div>

</header>

      <section className="dashboard-content">

        {/* SAUDAÇÃO */}

        <div className="dashboard-heading">
          <div>
            <span className="heading-label">
              ÁREA DO CLIENTE
            </span>

            <h2>Olá, {nomeUsuario}!</h2>

            <p>
              Confira seus próximos atendimentos e
              o histórico da sua conta.
            </p>
          </div>

          <button
            className="btn-agendar"
            onClick={irParaAgendamento}
          >
            + Agendar Horário
          </button>
        </div>

        {/* MENSAGEM DE ERRO */}

        {erro && (
          <section className="dashboard-card">
            <div className="no-appointment">
              <span>⚠</span>

              <div>
                <strong>
                  Não foi possível carregar todos
                  os dados
                </strong>

                <p>{erro}</p>
              </div>

              <button
                className="btn-small"
                onClick={carregarDashboard}
              >
                Tentar novamente
              </button>
            </div>
          </section>
        )}

        {/* PRÓXIMO AGENDAMENTO */}

        <section className="dashboard-card next-card">
          <div className="card-header">
            <div>
              <span className="card-label">
                PRÓXIMO AGENDAMENTO
              </span>

              <h3>Seu próximo corte</h3>
            </div>

            <div className="card-icon">
              {agendamento && !carregando
                ? agendamento.status
                : "Agenda"}
            </div>
          </div>

          {carregando ? (
            <div className="no-appointment">
              <span>⏳</span>

              <div>
                <strong>Carregando...</strong>

                <p>Buscando seus agendamentos.</p>
              </div>
            </div>
          ) : agendamento ? (
            <div className="next-content">

              {/* DATA E HORÁRIO */}

              <div className="appointment-date">
                <div className="date-icon">
                  📅
                </div>

                <div>
                  <small>Data e horário</small>

                  <strong>
                    {agendamento.data ||
                      "Data não informada"}
                  </strong>

                  <span>
                    {agendamento.horario
                      ? `às ${agendamento.horario}`
                      : "Horário não informado"}
                  </span>
                </div>
              </div>

              <div className="appointment-info">

                {/* SERVIÇO */}

                <div>
                  <small>✂ Serviço</small>

                  <strong>
                    {agendamento.servico}
                  </strong>
                </div>

                {/* BARBEIRO E WHATSAPP */}

                <div>
                  <small>♙ Barbeiro</small>

                  <strong className="hope-barber-contact">
                    {agendamento.barbeiro}

                    {agendamento.whatsapp && (
                      <a
                        className="hope-whatsapp"
                        href={agendamento.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Conversar com o barbeiro pelo WhatsApp"
                        aria-label="Conversar com o barbeiro pelo WhatsApp"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="22"
                          height="22"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M20.5 11.8a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.3-4.7A8.5 8.5 0 1 1 20.5 11.8Z"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                          />

                          <path
                            d="M8 7.5c-.7 0-1.3.8-1.3 1.8 0 3.1 4.2 7.1 7.3 7.1 1 0 1.8-.6 1.8-1.4l-2.5-1.5-1 1c-1.5-.6-2.6-1.7-3.2-3.2l1-1L8.8 7.5Z"
                            fill="currentColor"
                          />
                        </svg>
                      </a>
                    )}
                  </strong>
                </div>

                {/* VALOR */}

                <div>
                  <small>R$ Valor</small>

                  <strong>
                    {formatarValor(
                      agendamento.valor
                    )}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="no-appointment">
              <span>✂</span>

              <div>
                <strong>
                  Nenhum agendamento encontrado
                </strong>

                <p>
                  Agende seu próximo corte e
                  mantenha seu visual em dia.
                </p>
              </div>

              <button
                className="btn-small"
                onClick={irParaAgendamento}
              >
                Agendar agora
              </button>
            </div>
          )}
        </section>

        {/* HISTÓRICO E SERVIÇOS */}

        <div className="dashboard-grid">

          {/* HISTÓRICO */}

          <section className="dashboard-card history-card">
            <div className="section-header">
              <div>
                <span className="card-label">
                  HISTÓRICO
                </span>

                <h3>Histórico de cortes</h3>
              </div>

              <button
                className="view-all"
                type="button"
              >
                {historico.length}{" "}
                {historico.length === 1
                  ? "corte"
                  : "cortes"}
              </button>
            </div>

            <div className="history-list">
              {carregando ? (
                <div className="no-appointment">
                  <span>⏳</span>

                  <div>
                    <strong>
                      Carregando histórico...
                    </strong>
                  </div>
                </div>
              ) : historico.length === 0 ? (
                <div className="no-appointment">
                  <span>✂</span>

                  <div>
                    <strong>
                      Nenhum corte no histórico
                    </strong>

                    <p>
                      Seus atendimentos realizados
                      aparecerão aqui.
                    </p>
                  </div>
                </div>
              ) : (
                historico
                  .slice(0, 5)
                  .map((corte) => (
                    <div
                      className="history-item"
                      key={corte.id}
                    >
                      <div className="history-icon">
                        ✂
                      </div>

                      <div className="history-main">
                        <strong>
                          {corte.servico}
                        </strong>

                        <span>
                          {corte.data}
                          {" · "}
                          {corte.barbeiro}
                        </span>
                      </div>

                      <strong className="history-price">
                        {formatarValor(
                          corte.valor
                        )}
                      </strong>
                    </div>
                  ))
              )}
            </div>
          </section>

          {/* SERVIÇOS DISPONÍVEIS */}

          <section className="dashboard-card promotions-card">
            <div className="section-header">
              <div>
                <span className="card-label">
                  NOSSOS SERVIÇOS
                </span>

                <h3>Serviços disponíveis</h3>
              </div>
            </div>

            <div className="promotion-list">
              {carregandoServicos ? (
                <div className="no-appointment">
                  <span>⏳</span>

                  <div>
                    <strong>
                      Carregando serviços...
                    </strong>
                  </div>
                </div>
              ) : erroServicos ? (
                <div className="no-appointment">
                  <span>⚠</span>

                  <div>
                    <strong>
                      Erro ao carregar serviços
                    </strong>

                    <p>{erroServicos}</p>
                  </div>

                  <button
                    className="btn-small"
                    onClick={carregarServicos}
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : servicos.length === 0 ? (
                <div className="no-appointment">
                  <span>✂</span>

                  <div>
                    <strong>
                      Nenhum serviço disponível
                    </strong>

                    <p>
                      Novos serviços aparecerão
                      aqui.
                    </p>
                  </div>
                </div>
              ) : (
                servicos.map((servico) => (
                  <div
                    className="promotion-item"
                    key={servico.servico_id}
                  >
                    <div className="promotion-content">
                      <span className="promotion-tag">
                        DISPONÍVEL
                      </span>

                      <h4>
                        {servico.servico_nome}
                      </h4>

                      {servico.servico_descricao && (
                        <p>
                          {servico.servico_descricao}
                        </p>
                      )}
                    </div>

                    <div className="promotion-price">
                      <strong>
                        {formatarValor(
                          servico.servico_preco
                        )}
                      </strong>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* ACESSO RÁPIDO */}

        <section className="quick-actions">
          <button onClick={irParaAgendamento}>
            <span>📅</span>

            <div>
              <strong>Agendar horário</strong>

              <small>
                Escolha seu próximo atendimento
              </small>
            </div>

            <b>›</b>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate("/meusAgendamentosCliente")
            }
          >
            <span>📋</span>

            <div>
              <strong>Meus agendamentos</strong>

              <small>
                Consulte e gerencie suas reservas
              </small>
            </div>

            <b>›</b>
          </button>
        </section>
      </section>
    </main>
  );
}

export default Dashboard;