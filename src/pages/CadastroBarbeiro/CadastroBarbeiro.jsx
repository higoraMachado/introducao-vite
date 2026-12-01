
import { useEffect, useState } from 'react';
import './CadastroBarbeiro.css';
import logoHope from '../../assets/logo_login.png';

const API_URL = 'http://localhost:3333';

const formularioInicial = {
  nome: '',
  email: '',
  senha: '',
  telefone: '',
  dataNascimento: '',
  especialidade: '',
  foto: null,
};

function CadastroBarbeiro() {
  const [formulario, setFormulario] = useState(formularioInicial);
  const [previewFoto, setPreviewFoto] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [servicos, setServicos] = useState([]);
  const [servicosSelecionados, setServicosSelecionados] = useState([]);
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [erroServicos, setErroServicos] = useState('');
  const [horarios, setHorarios] = useState([
    { dia: 'Segunda', nome: 'Segunda-feira', ativo: true, inicio: '08:00', fim: '18:00' },
    { dia: 'Terca', nome: 'Terça-feira', ativo: true, inicio: '08:00', fim: '18:00' },
    { dia: 'Quarta', nome: 'Quarta-feira', ativo: true, inicio: '08:00', fim: '18:00' },
    { dia: 'Quinta', nome: 'Quinta-feira', ativo: true, inicio: '08:00', fim: '18:00' },
    { dia: 'Sexta', nome: 'Sexta-feira', ativo: true, inicio: '08:00', fim: '18:00' },
    { dia: 'Sabado', nome: 'Sábado', ativo: true, inicio: '08:00', fim: '16:00' },
    { dia: 'Domingo', nome: 'Domingo', ativo: false, inicio: '08:00', fim: '12:00' },
  ]);

  const [intervalo, setIntervalo] = useState(30);


  // Serviços
  const [servicos, setServicos] = useState([]);
  const [servicosSelecionados, setServicosSelecionados] = useState([]);
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [cadastroIncompleto, setCadastroIncompleto] = useState(false);

  // Carrega os serviços existentes na API
  useEffect(() => {
    async function carregarServicos() {
      try {
        const token = localStorage.getItem('token');

        const resposta = await fetch(`${API_URL}/servicos`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const resultado = await resposta.json();

        if (!resposta.ok || resultado.sucesso === false) {
          throw new Error(
            resultado.message || 'Erro ao carregar serviços.'
          );
        }

        const lista = resultado.dados;

        if (!Array.isArray(lista)) {
          throw new Error('A API retornou uma lista de serviços inválida.');
        }

        const ativos = lista.filter(
          servico => Number(servico.servico_ativo) === 1
        );

        setServicos(ativos);

      } catch (error) {
        setErro(error.message);
      } finally {
        setCarregandoServicos(false);
      }
    }

    carregarServicos();
  }, []);

  useEffect(() => {
    return () => {
      if (previewFoto) {
        URL.revokeObjectURL(previewFoto);
      }
    };
  }, [previewFoto]);

  function alterarFormulario(event) {
    const { name, value } = event.target;

    setFormulario(anterior => ({
      ...anterior,
      [name]: value,
    }));

    setErro('');
    setMensagem('');
  }

  // Seleciona ou remove um serviço
  function selecionarServico(id) {
    setServicosSelecionados(anterior =>
      anterior.includes(id)
        ? anterior.filter(item => item !== id)
        : [...anterior, id]
    );

    setErro('');
  }

  function selecionarTodosServicos() {
    setServicosSelecionados(
      servicos.map(servico => servico.servico_id)
    );
  }

  function limparServicos() {
    setServicosSelecionados([]);
  }

  function alterarFoto(event) {
    const arquivo = event.target.files?.[0];

    if (!arquivo) return;

    const formatosPermitidos = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
    ];

    if (!formatosPermitidos.includes(arquivo.type)) {
      setErro('Selecione um arquivo de imagem válido.');
      event.target.value = '';
      return;
    }

    if (arquivo.size > 2 * 1024 * 1024) {
      setErro('A imagem deve ter no máximo 2 MB.');
      event.target.value = '';
      return;
    }

    setFormulario(anterior => ({
      ...anterior,
      foto: arquivo,
    }));

    setPreviewFoto(URL.createObjectURL(arquivo));
    setErro('');
  }

<<<<<<< Updated upstream

  useEffect(() => {
    async function carregarServicos() {
      try {
        setCarregandoServicos(true);
        setErroServicos('');

        const token = localStorage.getItem('token');

        const resposta = await fetch(
          `${API_URL}/servicos`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const resultado = await resposta.json();

        if (!resposta.ok || resultado.sucesso === false) {
          throw new Error('Erro ao carregar serviços.');
        }

        const lista = Array.isArray(resultado.dados)
          ? resultado.dados
          : [];

        setServicos(
          lista.filter(
            (servico) =>
              Number(servico.servico_ativo) === 1
          )
        );

      } catch (error) {
        console.error(error);
        setErroServicos(
          'Não foi possível carregar os serviços.'
        );
      } finally {
        setCarregandoServicos(false);
      }
    }

    carregarServicos();
  }, []);


  function converterFotoParaBase64(arquivo) {
    return new Promise((resolve, reject) => {
      if (!arquivo) {
        resolve(null);
        return;
      }
=======
  function removerFoto() {
    setFormulario(anterior => ({
      ...anterior,
      foto: null,
    }));
>>>>>>> Stashed changes

    setPreviewFoto('');

    const campoFoto = document.getElementById('foto');

    if (campoFoto) {
      campoFoto.value = '';
    }
  }

  async function enviarRequisicao(rota, dados, token) {
    let resposta;

    const multipart = dados instanceof FormData;

    try {
      resposta = await fetch(`${API_URL}${rota}`, {
        method: 'POST',

        headers: {
          Authorization: `Bearer ${token}`,

          ...(!multipart && {
            'Content-Type': 'application/json',
          }),
        },

        body: multipart
          ? dados
          : JSON.stringify(dados),
      });

    } catch {
      throw new Error('Não foi possível conectar à API.');
    }

    let resultado;

    try {
      resultado = await resposta.json();
    } catch {
      throw new Error(
        `A API retornou uma resposta inválida (${resposta.status}).`
      );
    }

    if (!resposta.ok || resultado.sucesso === false) {
      throw new Error(
        resultado.message ||
        resultado.mensagem ||
        resultado.erro ||
        'Ocorreu um erro ao salvar os dados.'
      );
    }

    return resultado;
  }

<<<<<<< Updated upstream
  function alternarServico(servicoId) {
    const id = Number(servicoId);

    setServicosSelecionados((anteriores) =>
      anteriores.includes(id)
        ? anteriores.filter((item) => item !== id)
        : [...anteriores, id]
    );
  }
  if (servicosSelecionados.length === 0) {
    setErro('Selecione pelo menos um serviço.');
    return;
  }

  function alterarHorario(index, campo, valor) {
    setHorarios((anteriores) =>
      anteriores.map((horario, i) =>
        i === index
          ? { ...horario, [campo]: valor }
          : horario
      )
    );
  }



=======
>>>>>>> Stashed changes
  async function cadastrarBarbeiro(event) {
    event.preventDefault();

    if (carregando || cadastroIncompleto) return;

    setErro('');
    setMensagem('');

    const {
      nome,
      email,
      senha,
      telefone,
      dataNascimento,
      especialidade,
      foto,
    } = formulario;

    if (
      !nome.trim() ||
      !email.trim() ||
      !senha ||
      !telefone.trim() ||
      !dataNascimento ||
      !especialidade.trim()
    ) {
      setErro('Preencha todos os campos obrigatórios.');
      return;
    }

    if (servicosSelecionados.length === 0) {
      setErro('Selecione pelo menos um serviço para o barbeiro.');
      return;
    }

    const telefoneLimpo = telefone.replace(/\D/g, '');

    if (
      telefoneLimpo.length < 10 ||
      telefoneLimpo.length > 11
    ) {
      setErro('Informe um telefone válido com 10 ou 11 dígitos.');
      return;
    }

    const token = localStorage.getItem('token');

    if (!token) {
      setErro('Sua sessão expirou. Faça login novamente.');
      return;
    }

    const horariosAtivos = horarios.filter(
      (horario) => horario.ativo
    );

    if (horariosAtivos.length === 0) {
      setErro(
        'Selecione pelo menos um dia de atendimento.'
      );
      return;
    }

    const horarioInvalido = horariosAtivos.find(
      (horario) =>
        !horario.inicio ||
        !horario.fim ||
        horario.inicio >= horario.fim
    );

    if (horarioInvalido) {
      setErro(
        `Verifique os horários de ${horarioInvalido.nome}.`
      );
      return;
    }

    if (![10, 15, 20, 30, 40, 60].includes(intervalo)) {
      setErro('Selecione um intervalo válido.');
      return;
    }


    setCarregando(true);

    let usuarioCriadoId = null;
    let barbeiroCriado = false;
    let quantidadeVinculada = 0;

    try {
      // 1. Cria o usuário
      const respostaUsuario = await enviarRequisicao(
        '/usuarios',
        {
          usuario_nome: nome.trim(),
          usuario_email: email.trim().toLowerCase(),
          usuario_senha: senha,
          usuario_tipo: 2,
          usuario_telefone: telefoneLimpo,
          usuario_dt_nascimento: dataNascimento,
        },
        token
      );

      const usuarioId = respostaUsuario.dados?.usuario_id;

      if (!usuarioId) {
        setCadastroIncompleto(true);

        throw new Error(
          'A API não retornou o ID do usuário. Verifique o cadastro antes de tentar novamente.'
        );
      }

      usuarioCriadoId = usuarioId;

      // 2. Prepara os dados do barbeiro
      const formData = new FormData();

      formData.append('usuario_id', usuarioId);

      formData.append(
        'barbeiro_especialidade',
        especialidade.trim()
      );

      if (foto) {
        formData.append('foto', foto);
      }

      // 3. Cadastra o barbeiro
      await enviarRequisicao(
        '/barbeiros',
        formData,
        token
      );

<<<<<<< Updated upstream
      // 4. Vincula os serviços selecionados ao barbeiro
=======
      barbeiroCriado = true;

      // 4. Vincula os serviços selecionados
>>>>>>> Stashed changes
      for (const servicoId of servicosSelecionados) {
        await enviarRequisicao(
          '/barbeiros_servicos',
          {
            usuario_id: usuarioId,
            servico_id: servicoId,
          },
          token
        );
<<<<<<< Updated upstream
      }

      // Cadastra os horários de trabalho do barbeiro
      for (const horario of horariosAtivos) {
        await enviarRequisicao(
          '/horarios_disponiveis',
          {
            usuario_id: usuarioId,

            horario_disponivel_dia_semana:
              horario.dia,

            horario_disponivel_hora_inicio:
              `${horario.inicio}:00`,

            horario_disponivel_hora_fim:
              `${horario.fim}:00`,

            horario_disponivel_intervalo:
              intervalo,
          },
          token
        );
      }

      setMensagem(
        'Barbeiro cadastrado com sucesso! Serviços e horários configurados.'
=======

        quantidadeVinculada++;
      }

      setMensagem(
        `Barbeiro cadastrado com sucesso! ${quantidadeVinculada} serviço(s) vinculado(s).`
>>>>>>> Stashed changes
      );

      setFormulario({ ...formularioInicial });
      setServicosSelecionados([]);
      setPreviewFoto('');
<<<<<<< Updated upstream
      setServicosSelecionados([]);
=======

      const campoFoto = document.getElementById('foto');

      if (campoFoto) {
        campoFoto.value = '';
      }

>>>>>>> Stashed changes
    } catch (error) {
      console.error('Erro ao cadastrar barbeiro:', error);

      if (usuarioCriadoId) {
        setCadastroIncompleto(true);

        if (barbeiroCriado) {
          setErro(
            `O barbeiro ID ${usuarioCriadoId} foi cadastrado, mas somente ${quantidadeVinculada} serviço(s) foram vinculados. ${error.message}. Não cadastre novamente o mesmo usuário.`
          );
        } else {
          setErro(
            `O usuário ID ${usuarioCriadoId} foi criado, mas o cadastro do barbeiro não foi concluído: ${error.message}.`
          );
        }
      } else {
        setErro(error.message);
      }

    } finally {
      setCarregando(false);
    }
  }

  function voltar() {
    window.history.back();
  }

  return (
    <main className="cadastro-barbeiro-page">

      <header className="cadastro-barbeiro-header">

        <div className="cadastro-barbeiro-logo">
          <img src={logoHope} alt="Hope Barbearia" />
        </div>

        <div className="cadastro-barbeiro-title">
          <h1>Cadastro de barbeiro</h1>
          <p>Gerenciamento de barbeiros</p>
        </div>

      </header>

      <section className="cadastro-barbeiro-content">

        <div className="cadastro-barbeiro-heading">
          <div>
            <span className="heading-label">
              ÁREA ADMINISTRATIVA
            </span>

            <h2>Cadastrar barbeiro</h2>

            <p>
              Preencha os dados e selecione os serviços
              realizados pelo profissional.
            </p>
          </div>
        </div>

        <section className="cadastro-barbeiro-card">

          <div className="card-header">
            <div>
              <span className="card-label">
                NOVO BARBEIRO
              </span>

              <h3>Dados do barbeiro</h3>
            </div>
          </div>

          {erro && (
            <div className="cadastro-alerta erro" role="alert">
              {erro}
            </div>
          )}

          {mensagem && (
            <div className="cadastro-alerta sucesso" role="status">
              {mensagem}
            </div>
          )}

          <form
            className="cadastro-barbeiro-form"
            onSubmit={cadastrarBarbeiro}
          >

            <div className="form-grid">

              <div className="form-group">
                <label htmlFor="nome">Nome *</label>

                <input
                  id="nome"
                  type="text"
                  name="nome"
                  placeholder="Digite o nome do barbeiro"
                  value={formulario.nome}
                  onChange={alterarFormulario}
                  disabled={carregando || cadastroIncompleto}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">E-mail *</label>

                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Digite o e-mail"
                  value={formulario.email}
                  onChange={alterarFormulario}
                  disabled={carregando || cadastroIncompleto}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="senha">Senha *</label>

                <input
                  id="senha"
                  type="password"
                  name="senha"
                  placeholder="Digite uma senha"
                  value={formulario.senha}
                  onChange={alterarFormulario}
                  disabled={carregando || cadastroIncompleto}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="telefone">Telefone *</label>

                <input
                  id="telefone"
                  type="tel"
                  name="telefone"
                  placeholder="(00) 00000-0000"
                  value={formulario.telefone}
                  onChange={alterarFormulario}
                  disabled={carregando || cadastroIncompleto}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="dataNascimento">
                  Data de nascimento *
                </label>

                <input
                  id="dataNascimento"
                  type="date"
                  name="dataNascimento"
                  value={formulario.dataNascimento}
                  onChange={alterarFormulario}
                  disabled={carregando || cadastroIncompleto}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="especialidade">
                  Especialidade *
                </label>

                <input
                  id="especialidade"
                  type="text"
                  name="especialidade"
                  placeholder="Ex.: Cortes masculinos"
                  value={formulario.especialidade}
                  onChange={alterarFormulario}
                  disabled={carregando || cadastroIncompleto}
                  required
                />
              </div>

<<<<<<< Updated upstream
              {/* SERVIÇOS DO BARBEIRO */}
              <div className="form-group form-full">

                <label>Serviços realizados *</label>

                <p className="servicos-descricao">
                  Selecione os serviços que este barbeiro realiza.
                </p>

                {carregandoServicos ? (
                  <p>Carregando serviços...</p>
                ) : erroServicos ? (
                  <p role="alert">{erroServicos}</p>
                ) : servicos.length === 0 ? (
                  <p>Nenhum serviço ativo cadastrado.</p>
                ) : (
                  <div className="servicos-selecao">

                    {servicos.map((servico) => {
                      const id = Number(servico.servico_id);
                      const selecionado =
                        servicosSelecionados.includes(id);

                      return (
                        <label
                          key={id}
                          className={`servico-opcao ${selecionado ? 'selecionado' : ''
                            }`}
                        >
                          <input
                            type="checkbox"
                            checked={selecionado}
                            onChange={() => alternarServico(id)}
                            disabled={carregando}
                          />

                          <div className="servico-informacoes">
                            <strong>
                              {servico.servico_nome}
                            </strong>

                            <span>
                              {Number(
                                servico.servico_preco
                              ).toLocaleString('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              })}
                            </span>
                          </div>

                        </label>
                      );
                    })}
=======
              {/* SERVIÇOS VINCULADOS */}

              <div className="cadastro-servicos">

                <div className="cadastro-servicos-header">
                  <div>
                    <h3>Serviços realizados *</h3>

                    <p>
                      Selecione os serviços que este
                      barbeiro poderá realizar.
                    </p>
                  </div>

                  <span className="contador-servicos">
                    {servicosSelecionados.length} selecionado(s)
                  </span>
                </div>

                <div className="cadastro-servicos-acoes">

                  <button
                    type="button"
                    onClick={selecionarTodosServicos}
                    disabled={
                      carregando ||
                      carregandoServicos ||
                      cadastroIncompleto
                    }
                  >
                    Selecionar todos
                  </button>

                  <button
                    type="button"
                    onClick={limparServicos}
                    disabled={carregando || cadastroIncompleto}
                  >
                    Limpar seleção
                  </button>

                </div>

                {carregandoServicos ? (
                  <p>Carregando serviços...</p>
                ) : servicos.length === 0 ? (
                  <p>Nenhum serviço ativo disponível.</p>
                ) : (
                  <div className="cadastro-servicos-grid">

                    {servicos.map(servico => (
                      <label
                        key={servico.servico_id}
                        className={`cadastro-servico-item ${
                          servicosSelecionados.includes(
                            servico.servico_id
                          )
                            ? 'selecionado'
                            : ''
                        }`}
                      >

                        <input
                          type="checkbox"
                          checked={servicosSelecionados.includes(
                            servico.servico_id
                          )}
                          onChange={() =>
                            selecionarServico(servico.servico_id)
                          }
                          disabled={carregando || cadastroIncompleto}
                        />

                        <div className="cadastro-servico-info">

                          <strong>
                            {servico.servico_nome}
                          </strong>

                          <span>
                            {Number(
                              servico.servico_preco
                            ).toLocaleString('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            })}
                          </span>

                          <small>
                            Duração: {servico.servico_duracao}
                          </small>

                        </div>

                      </label>
                    ))}
>>>>>>> Stashed changes

                  </div>
                )}

<<<<<<< Updated upstream
                <small className="servicos-contador">
                  {servicosSelecionados.length} serviço(s) selecionado(s)
                </small>

              </div>

              {/* HORÁRIOS DE TRABALHO */}
              <div className="form-group form-full">

                <label>Horários de trabalho *</label>

                <p className="horarios-descricao">
                  Configure os dias e horários de atendimento.
                </p>

                <div className="horarios-configuracao">

                  <div className="horarios-cabecalho">
                    <span>Dia da semana</span>
                    <span>Entrada</span>
                    <span>Saída</span>
                  </div>

                  {horarios.map((horario, index) => (
                    <div
                      key={horario.dia}
                      className={`horario-linha ${horario.ativo ? 'ativo' : 'inativo'
                        }`}
                    >
                      <label className="horario-dia">
                        <input
                          type="checkbox"
                          checked={horario.ativo}
                          disabled={carregando}
                          onChange={(e) =>
                            alterarHorario(
                              index,
                              'ativo',
                              e.target.checked
                            )
                          }
                        />

                        <span>{horario.nome}</span>
                      </label>

                      <input
                        type="time"
                        aria-label={`Entrada ${horario.nome}`}
                        value={horario.inicio}
                        disabled={!horario.ativo || carregando}
                        onChange={(e) =>
                          alterarHorario(
                            index,
                            'inicio',
                            e.target.value
                          )
                        }
                      />

                      <input
                        type="time"
                        aria-label={`Saída ${horario.nome}`}
                        value={horario.fim}
                        disabled={!horario.ativo || carregando}
                        onChange={(e) =>
                          alterarHorario(
                            index,
                            'fim',
                            e.target.value
                          )
                        }
                      />

                    </div>
                  ))}

                </div>

                <div className="horario-intervalo">
                  <label>Intervalo entre horários</label>

                  <select
                    value={intervalo}
                    disabled={carregando}
                    onChange={(e) =>
                      setIntervalo(Number(e.target.value))
                    }
                  >
                    <option value={10}>10 minutos</option>
                    <option value={15}>15 minutos</option>
                    <option value={20}>20 minutos</option>
                    <option value={30}>30 minutos</option>
                    <option value={40}>40 minutos</option>
                    <option value={60}>60 minutos</option>
                  </select>

                  <small>
                    Define a frequência dos horários disponíveis
                    para agendamento.
                  </small>
                </div>

                <p className="horarios-contador">
                  {horarios.filter((h) => h.ativo).length}
                  {' '}dias de atendimento por semana
                </p>

              </div>



=======
              </div>

>>>>>>> Stashed changes
              {/* FOTO */}

              <div className="cadastro-foto">

                <label htmlFor="foto">
                  Foto do barbeiro
                </label>

                <div className="cadastro-foto-area">

                  <div className="cadastro-foto-preview">

                    {previewFoto ? (
                      <img
                        src={previewFoto}
                        alt="Foto do barbeiro"
                      />
                    ) : (
                      <span>Sem foto</span>
                    )}

                  </div>

                  <div className="cadastro-foto-acoes">

                    <input
                      id="foto"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={alterarFoto}
                      disabled={carregando || cadastroIncompleto}
                    />

                    <small>
                      JPG, PNG ou WEBP. Máximo de 2 MB.
                    </small>

                    {previewFoto && (
                      <button
                        type="button"
                        onClick={removerFoto}
                        disabled={carregando || cadastroIncompleto}
                      >
                        Remover foto
                      </button>
                    )}

                  </div>

                </div>

              </div>

            </div>

            <div className="form-footer">

              <button
                type="button"
                className="btn-cancelar"
                onClick={voltar}
                disabled={carregando}
              >
                Voltar
              </button>

              <button
                type="submit"
                className="btn-cadastrar"
                disabled={
                  carregando ||
                  carregandoServicos ||
                  cadastroIncompleto ||
                  servicos.length === 0
                }
              >
                {carregando
                  ? 'Cadastrando...'
                  : 'Cadastrar barbeiro'}
              </button>

            </div>

          </form>

        </section>

      </section>

    </main>
  );
}

export default CadastroBarbeiro;
