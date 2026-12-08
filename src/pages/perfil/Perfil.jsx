import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Perfil.css";
import logo from "../../assets/logo_login.png";
import PreferenciasNotificacoes from "../../components/notificacoes/PreferenciasNotificacoes";

const API = "http://localhost:3333";

function formatarUsuario(dados) {
  const tipo = Number(dados.usuario_tipo);

  return {
    id: dados.usuario_id,
    nome: dados.usuario_nome || "",
    email: dados.usuario_email || "",
    telefone: dados.usuario_telefone || "",
    foto: dados.usuario_foto || "null",
    nascimento: dados.usuario_dt_nascimento
      ? String(dados.usuario_dt_nascimento).slice(0, 10)
      : "",
    tipo:
      tipo === 1
        ? "Administrador"
        : tipo === 2
          ? "Barbeiro"
          : "Cliente",
    tipoNumero: tipo,
    ativo: Number(dados.usuario_ativo) === 1,
  };
}

function Perfil() {
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState(null);
  const [dadosEditados, setDadosEditados] = useState(null);

  const [editando, setEditando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);

  const [modalSenha, setModalSenha] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const [fotoSelecionada, setFotoSelecionada] = useState(null);
  const [previewFoto, setPreviewFoto] = useState("");
  const [salvandoFoto, setSalvandoFoto] = useState(false);

  function obterToken() {
    return localStorage.getItem("token");
  }

  function voltarDashboard() {
    const tipo = usuario?.tipoNumero;

    if (tipo === 1) {
      navigate("/dashboardAdministrador");
    } else if (tipo === 2) {
      navigate("/dashboardBarbeiro");
    } else if (tipo === 3) {
      navigate("/dashboardCliente");
    } else {
      navigate("/login");
    }
  }

  useEffect(() => {
    let ativo = true;

    async function carregarPerfil() {
      const token = obterToken();

      if (!token) {
        navigate("/login");
        return;
      }

      try {
        const resposta = await fetch(
          `${API}/usuarios/perfil`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const resultado = await resposta.json();

        if (!resposta.ok || resultado.sucesso === false) {
          throw new Error(
            resultado.message ||
            resultado.mensagem ||
            "Erro ao carregar perfil."
          );
        }

        if (!resultado.dados) {
          throw new Error("Dados do usuário não encontrados.");
        }

        const formatado = formatarUsuario(resultado.dados);

        if (!ativo) return;

        setUsuario(formatado);
        setDadosEditados(formatado);

        let usuarioLocal = {};

        try {
          usuarioLocal = JSON.parse(
            localStorage.getItem("usuario") || "{}"
          );
        } catch {
          usuarioLocal = {};
        }

        localStorage.setItem(
          "usuario",
          JSON.stringify({
            ...usuarioLocal,
            ...resultado.dados,
          })
        );
      } catch (erro) {
        console.error("Erro ao carregar perfil:", erro);

        if (ativo) {
          alert(erro.message);
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarPerfil();

    return () => {
      ativo = false;
    };
  }, [navigate]);

  function alterarCampo(event) {
    const { name, value } = event.target;

    setDadosEditados((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  function cancelarEdicao() {
    setDadosEditados({ ...usuario });
    setEditando(false);
  }

  async function salvarAlteracoes(event) {
    event.preventDefault();

    if (salvandoPerfil || !dadosEditados) return;

    const token = obterToken();

    if (!token) {
      navigate("/login");
      return;
    }

    if (!dadosEditados.nome.trim()) {
      alert("Informe seu nome.");
      return;
    }

    if (!dadosEditados.email.trim()) {
      alert("Informe seu e-mail.");
      return;
    }

    setSalvandoPerfil(true);

    try {
      const resposta = await fetch(
        `${API}/usuarios/meu-perfil`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            usuario_nome: dadosEditados.nome.trim(),
            usuario_email: dadosEditados.email.trim(),
            usuario_telefone: (
              dadosEditados.telefone || ""
            ).replace(/\D/g, ""),
            usuario_dt_nascimento:
              dadosEditados.nascimento || null,
          }),
        }
      );

      const resultado = await resposta.json();

      if (!resposta.ok || resultado.sucesso === false) {
        throw new Error(
          resultado.message ||
          resultado.mensagem ||
          "Erro ao salvar perfil."
        );
      }

      if (!resultado.dados) {
        throw new Error(
          "A API não retornou os dados atualizados."
        );
      }

      const atualizado = formatarUsuario(resultado.dados);

      setUsuario(atualizado);
      setDadosEditados(atualizado);
      setEditando(false);

      let usuarioLocal = {};

      try {
        usuarioLocal = JSON.parse(
          localStorage.getItem("usuario") || "{}"
        );
      } catch {
        usuarioLocal = {};
      }

      localStorage.setItem(
        "usuario",
        JSON.stringify({
          ...usuarioLocal,
          ...resultado.dados,
        })
      );

      alert("Perfil atualizado com sucesso!");
    } catch (erro) {
      console.error("Erro ao salvar perfil:", erro);
      alert(erro.message);
    } finally {
      setSalvandoPerfil(false);
    }
  }

  useEffect(() => {
    if (!fotoSelecionada) {
      setPreviewFoto("");
      return;
    }

    const url = URL.createObjectURL(
      fotoSelecionada
    );

    setPreviewFoto(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [fotoSelecionada]);

  function selecionarFoto(event) {
    const arquivo = event.target.files?.[0];

    event.target.value = "";

    if (!arquivo) return;

    const formatos = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!formatos.includes(arquivo.type)) {
      alert("Utilize JPG, PNG ou WEBP.");
      return;
    }

    if (arquivo.size > 2 * 1024 * 1024) {
      alert("A foto deve ter até 2 MB.");
      return;
    }

    setFotoSelecionada(arquivo);
  }

  function atualizarFotoLocal(caminho) {
    setUsuario((anterior) => ({
      ...anterior,
      foto: caminho
    }));

    setDadosEditados((anterior) => ({
      ...anterior,
      foto: caminho
    }));

    try {
      const usuarioLocal = JSON.parse(
        localStorage.getItem("usuario") || "{}"
      );

      localStorage.setItem(
        "usuario",
        JSON.stringify({
          ...usuarioLocal,
          usuario_foto: caminho
        })
      );
    } catch {
      // O perfil continua atualizado na tela.
    }
  }

  async function salvarFoto() {
    if (!fotoSelecionada || salvandoFoto) {
      return;
    }

    setSalvandoFoto(true);

    try {
      const formData = new FormData();

      formData.append(
        "foto",
        fotoSelecionada
      );

      const resposta = await fetch(
        `${API}/usuarios/perfil/foto`,
        {
          method: "PUT",

          headers: {
            Authorization: `Bearer ${obterToken()}`
          },

          body: formData
        }
      );

      const resultado = await resposta.json();

      if (!resposta.ok || resultado.sucesso === false) {
        throw new Error(
          resultado.message ||
          "Erro ao salvar foto."
        );
      }

      atualizarFotoLocal(
        resultado.dados.usuario_foto
      );

      setFotoSelecionada(null);

      alert("Foto atualizada com sucesso!");

    } catch (erro) {
      alert(erro.message);
    } finally {
      setSalvandoFoto(false);
    }
  }

  async function removerFoto() {
    if (salvandoFoto) return;

    if (!window.confirm(
      "Deseja remover sua foto de perfil?"
    )) {
      return;
    }

    setSalvandoFoto(true);

    try {
      const resposta = await fetch(
        `${API}/usuarios/perfil/foto`,
        {
          method: "DELETE",

          headers: {
            Authorization: `Bearer ${obterToken()}`
          }
        }
      );

      const resultado = await resposta.json();

      if (!resposta.ok || resultado.sucesso === false) {
        throw new Error(
          resultado.message ||
          "Erro ao remover foto."
        );
      }

      atualizarFotoLocal(null);
      setFotoSelecionada(null);

      alert("Foto removida com sucesso!");

    } catch (erro) {
      alert(erro.message);
    } finally {
      setSalvandoFoto(false);
    }
  }


  function abrirModalSenha() {
    setSenhaAtual("");
    setNovaSenha("");
    setConfirmarSenha("");
    setModalSenha(true);
  }

  function fecharModalSenha() {
    if (salvandoSenha) return;

    setModalSenha(false);
    setSenhaAtual("");
    setNovaSenha("");
    setConfirmarSenha("");
  }

  async function salvarNovaSenha(event) {
    event.preventDefault();

    if (salvandoSenha) return;

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      alert("Preencha todos os campos.");
      return;
    }

    if (novaSenha !== confirmarSenha) {
      alert("As novas senhas não coincidem.");
      return;
    }

    if (novaSenha === senhaAtual) {
      alert("A nova senha deve ser diferente da atual.");
      return;
    }

    const token = obterToken();

    if (!token) {
      navigate("/login");
      return;
    }

    setSalvandoSenha(true);

    try {
      const resposta = await fetch(
        `${API}/usuarios/minha-senha`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            senhaAtual,
            novaSenha,
          }),
        }
      );

      const resultado = await resposta.json();

      if (!resposta.ok || resultado.sucesso === false) {
        throw new Error(
          resultado.message ||
          resultado.mensagem ||
          "Erro ao alterar senha."
        );
      }

      setModalSenha(false);
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmarSenha("");

      alert("Senha alterada com sucesso!");
    } catch (erro) {
      console.error("Erro ao alterar senha:", erro);
      alert(erro.message);
    } finally {
      setSalvandoSenha(false);
    }
  }

  if (carregando) {
    return (
      <main className="perfil-page">
        <div className="perfil-loading">
          <div className="perfil-loading-card">
            <h2>Carregando perfil...</h2>
          </div>
        </div>
      </main>
    );
  }

  if (!usuario || !dadosEditados) {
    return (
      <main className="perfil-page">
        <div className="perfil-loading">
          <div className="perfil-loading-card">
            <h2>Não foi possível carregar seu perfil.</h2>
            <button onClick={() => navigate("/login")}>
              Voltar ao login
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="perfil-page">
      <header className="dashboard-header">
        <div className="dashboard-left">
          <button
            type="button"
            className="dashboard-logo-button"
            onClick={voltarDashboard}
          >
            <img
              src={logo}
              alt="Hope Barbearia"
              className="dashboard-logo"
            />
          </button>
        </div>

        <div className="dashboard-center">
          <div className="dashboard-title-wrapper">
            <span className="dashboard-line"></span>
            <h2>HOPE BARBEARIA</h2>
            <span className="dashboard-line"></span>
          </div>
          <p>MEU PERFIL</p>
        </div>

        <div className="dashboard-right">
          <div className="dashboard-user-info">
            <strong>{usuario.nome}</strong>
            <span>{usuario.tipo}</span>
          </div>

          <div className="dashboard-avatar">
            {usuario.foto ? (
              <img
                src={`${API}${usuario.foto}`}
                alt="Foto de perfil"
                className="perfil-avatar-imagem"
              />
            ) : (
              usuario.nome.charAt(0).toUpperCase()
            )}
          </div>
        </div>
      </header>


      <div className="perfil-content">
        <div className="perfil-topo">
          <div>
            <span className="heading-label">MINHA CONTA</span>
            <h1>Meu Perfil</h1>
            <p>
              Consulte e atualize suas informações pessoais.
            </p>
          </div>

          <button
            type="button"
            className="btn-cancelar"
            onClick={voltarDashboard}
          >
            Voltar
          </button>
        </div>



        <div className="profile-hero-card">

          <div className="profile-photo-section">

            <div className="perfil-avatar-wrapper">

              <div className="profile-photo">

                {previewFoto || usuario.foto ? (
                  <img
                    src={
                      previewFoto ||
                      `${API}${usuario.foto}`
                    }
                    alt="Foto de perfil"
                    className="perfil-avatar-imagem"
                  />
                ) : (
                  usuario.nome.charAt(0).toUpperCase()
                )}

              </div>

              <label
                htmlFor="perfil-upload-foto"
                className="perfil-camera"
                title="Alterar foto"
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 4H10L8 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-4z" />
                  <circle cx="12" cy="14" r="4" />
                </svg>
              </label>

              <input
                id="perfil-upload-foto"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={selecionarFoto}
                disabled={salvandoFoto || salvandoPerfil}
                hidden
              />

            </div>

            <label
              htmlFor="perfil-upload-foto"
              className="perfil-alterar-foto"
            >
              Alterar foto
            </label>

            <small className="perfil-foto-limite">
              JPG, PNG ou WEBP — até 2 MB
            </small>

            {fotoSelecionada ? (
              <div className="perfil-foto-acoes">

                <button
                  type="button"
                  className="perfil-btn-salvar-foto"
                  onClick={salvarFoto}
                  disabled={salvandoFoto || salvandoPerfil}
                >
                  {salvandoFoto
                    ? "Salvando..."
                    : "Salvar foto"}
                </button>

                <button
                  type="button"
                  className="perfil-btn-cancelar-foto"
                  onClick={() => setFotoSelecionada(null)}
                  disabled={salvandoFoto}
                >
                  Cancelar
                </button>

              </div>
            ) : usuario.foto ? (
              <button
                type="button"
                className="perfil-btn-remover-foto"
                onClick={removerFoto}
                disabled={salvandoFoto || salvandoPerfil}
              >
                Remover foto
              </button>
            ) : null}

          </div>


          <div className="profile-main-info">
            <h2>{usuario.nome}</h2>
            <div className="profile-info-details">
              <p>{usuario.email}</p>
              <span className="user-type-badge">
                {usuario.tipo}
              </span>
            </div>
          </div>
        </div>

        <div className="perfil-grid">
          <div className="perfil-sidebar">
            <section className="card profile-info-card">
              <div className="card-title">
                <span className="card-icon">👤</span>
                <h3>Informações pessoais</h3>
              </div>

              <form
                className="profile-form"
                onSubmit={salvarAlteracoes}
              >
                <div className="form-group">
                  <label htmlFor="perfil-nome">
                    Nome completo
                  </label>
                  <input
                    id="perfil-nome"
                    type="text"
                    name="nome"
                    value={dadosEditados.nome}
                    onChange={alterarCampo}
                    disabled={!editando || salvandoPerfil}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="perfil-email">
                    E-mail
                  </label>
                  <input
                    id="perfil-email"
                    type="email"
                    name="email"
                    value={dadosEditados.email}
                    onChange={alterarCampo}
                    disabled={!editando || salvandoPerfil}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="perfil-telefone">
                    Telefone
                  </label>
                  <input
                    id="perfil-telefone"
                    type="tel"
                    name="telefone"
                    value={dadosEditados.telefone}
                    onChange={alterarCampo}
                    disabled={!editando || salvandoPerfil}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="perfil-nascimento">
                    Data de nascimento
                  </label>
                  <input
                    id="perfil-nascimento"
                    type="date"
                    name="nascimento"
                    value={dadosEditados.nascimento}
                    onChange={alterarCampo}
                    disabled={!editando || salvandoPerfil}
                  />
                </div>

                <div className="profile-actions">
                  {editando ? (
                    <>
                      <button
                        type="button"
                        className="btn-cancelar"
                        onClick={cancelarEdicao}
                        disabled={salvandoPerfil}
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        className="btn-confirmar"
                        disabled={salvandoPerfil}
                      >
                        {salvandoPerfil
                          ? "Salvando..."
                          : "Salvar alterações"}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn-confirmar"
                      onClick={() => setEditando(true)}
                    >
                      Editar perfil
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="card security-card">
              <div className="card-title">
                <span className="security-icon">🔒</span>
                <h3>Segurança</h3>
              </div>

              <p>
                Mantenha sua conta protegida atualizando
                sua senha quando necessário.
              </p>

              <button
                type="button"
                className="btn-security"
                onClick={abrirModalSenha}
              >
                Alterar senha
              </button>
            </section>
          </div>

          <section className="card history-card">
            <div className="card-title">
              <span className="card-icon">📋</span>
              <h3>Resumo da conta</h3>
            </div>

            <div className="profile-summary">
              <div className="profile-summary-item">
                <span>Nome</span>
                <strong>{usuario.nome}</strong>
              </div>

              <div className="profile-summary-item">
                <span>E-mail</span>
                <strong>{usuario.email}</strong>
              </div>

              <div className="profile-summary-item">
                <span>Telefone</span>
                <strong>
                  {usuario.telefone || "Não informado"}
                </strong>
              </div>

              <div className="profile-summary-item">
                <span>Tipo de conta</span>
                <strong>{usuario.tipo}</strong>
              </div>

              <div className="profile-summary-item">
                <span>Situação</span>
                <strong>
                  {usuario.ativo ? "Ativo" : "Inativo"}
                </strong>
              </div>
            </div>
                   </section>
        </div>

        {/* PREFERENCIAS DE NOTIFICACOES */}

        {(usuario.tipoNumero === 2 ||
          usuario.tipoNumero === 3) && (

          <PreferenciasNotificacoes
            key={usuario.id}
            telefone={usuario.telefone}
          />

        )}

      </div>

      {modalSenha && (
        <div className="modal-overlay">
          <div className="modal">
            <button
              type="button"
              className="modal-close"
              onClick={fecharModalSenha}
              disabled={salvandoSenha}
              aria-label="Fechar"
            >
              ×
            </button>

            <div className="modal-icon">🔒</div>

            <h3>Alterar senha</h3>

            <p>
              Informe sua senha atual e escolha
              uma nova senha.
            </p>

            <form
              className="password-form"
              onSubmit={salvarNovaSenha}
            >
              <div className="form-group">
                <label htmlFor="senha-atual">
                  Senha atual
                </label>
                <input
                  id="senha-atual"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Digite sua senha atual"
                  value={senhaAtual}
                  onChange={(event) =>
                    setSenhaAtual(event.target.value)
                  }
                  disabled={salvandoSenha}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="nova-senha">
                  Nova senha
                </label>
                <input
                  id="nova-senha"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Digite sua nova senha"
                  value={novaSenha}
                  onChange={(event) =>
                    setNovaSenha(event.target.value)
                  }
                  disabled={salvandoSenha}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmar-senha">
                  Confirmar nova senha
                </label>
                <input
                  id="confirmar-senha"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirme sua nova senha"
                  value={confirmarSenha}
                  onChange={(event) =>
                    setConfirmarSenha(event.target.value)
                  }
                  disabled={salvandoSenha}
                  required
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-secondary"
                  onClick={fecharModalSenha}
                  disabled={salvandoSenha}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="modal-primary"
                  disabled={salvandoSenha}
                >
                  {salvandoSenha
                    ? "Salvando..."
                    : "Salvar senha"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default Perfil;
