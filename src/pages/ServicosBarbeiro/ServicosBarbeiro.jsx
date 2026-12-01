
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import logoHope from '../../assets/logo_login.png';
import './ServicosBarbeiro.css';

const API_URL = 'http://localhost:3333';

export default function ServicosBarbeiro() {
    const navigate = useNavigate();
    const { id } = useParams();

    const usuario = JSON.parse(
        localStorage.getItem('usuario') || '{}'
    );

    const administrador =
        Number(usuario.usuario_tipo) === 1;

    const barbeiroId = administrador
        ? Number(id)
        : Number(usuario.usuario_id);

    const [servicos, setServicos] = useState([]);
    const [selecionados, setSelecionados] = useState([]);
    const [originais, setOriginais] = useState([]);

    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [pronto, setPronto] = useState(false);

    const [erro, setErro] = useState('');
    const [mensagem, setMensagem] = useState('');
    const [pesquisa, setPesquisa] = useState('');

    const rota =
        `${API_URL}/barbeiros/${barbeiroId}/servicos`;

    async function requisicao(method = 'GET', body) {
        const token = localStorage.getItem('token');

        if (!token) {
            throw new Error(
                'Sessão expirada. Faça login novamente.'
            );
        }

        const resposta = await fetch(rota, {
            method,

            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            },

            ...(body !== undefined && {
                body: JSON.stringify(body)
            })
        });

        const resultado = await resposta.json();

        if (!resposta.ok || resultado.sucesso === false) {
            throw new Error(
                resultado.message ||
                'Não foi possível concluir a operação.'
            );
        }

        return resultado.dados;
    }

    function atualizarLista(lista) {
        if (!Array.isArray(lista)) {
            throw new Error('Lista de serviços inválida.');
        }

        const ids = lista
            .filter(item =>
                Number(item.selecionado) === 1 &&
                Number(item.servico_ativo) === 1
            )
            .map(item => Number(item.servico_id));

        setServicos(lista);
        setSelecionados(ids);
        setOriginais(ids);
        setPronto(true);
    }

    useEffect(() => {
        async function carregar() {
            setCarregando(true);
            setPronto(false);
            setErro('');
            setMensagem('');

            try {
                const lista = await requisicao();

                atualizarLista(lista);

            } catch (error) {
                setErro(error.message);

            } finally {
                setCarregando(false);
            }
        }

        carregar();
    }, [barbeiroId]);

    function alternarServico(idServico) {
        const id = Number(idServico);

        setSelecionados(anterior =>
            anterior.includes(id)
                ? anterior.filter(item => item !== id)
                : [...anterior, id]
        );

        setMensagem('');
        setErro('');
    }

    function selecionarTodos() {
        setSelecionados(
            servicos
                .filter(item =>
                    Number(item.servico_ativo) === 1
                )
                .map(item => Number(item.servico_id))
        );

        setMensagem('');
    }

    function limparSelecao() {
        setSelecionados([]);
        setMensagem('');
    }

    async function salvar() {
        if (salvando || !pronto) return;

        if (selecionados.length === 0) {
            const confirmar = window.confirm(
                'O barbeiro ficará sem serviços disponíveis para novos agendamentos. Deseja continuar?'
            );

            if (!confirmar) return;
        }

        setSalvando(true);
        setErro('');
        setMensagem('');

        try {
            const lista = await requisicao('PUT', {
                servicos: selecionados
            });

            atualizarLista(lista);

            setMensagem(
                'Serviços atualizados com sucesso!'
            );

        } catch (error) {
            setErro(error.message);

        } finally {
            setSalvando(false);
        }
    }

    function voltar() {
        navigate(
            administrador
                ? '/barbeiros'
                : '/dashboardBarbeiro'
        );
    }

    const servicosFiltrados = servicos.filter(item =>
        item.servico_nome
            .toLowerCase()
            .includes(pesquisa.toLowerCase())
    );

    const alterado =
        selecionados.length !== originais.length ||
        selecionados.some(id => !originais.includes(id));

    return (
        <main className="sb-page">

            <header className="sb-header">

                <img
                    src={logoHope}
                    alt="Barbearia Hope"
                />

                <div>
                    <h1>Barbearia Hope</h1>

                    <p>Gerenciamento de serviços</p>
                </div>

                <button
                    className="sb-btn-outline"
                    onClick={voltar}
                    disabled={salvando}
                >
                    ← Voltar
                </button>

            </header>

            <section className="sb-content">

                <div className="sb-heading">

                    <span className="sb-tag">
                        {administrador
                            ? 'ÁREA ADMINISTRATIVA'
                            : 'ÁREA DO BARBEIRO'}
                    </span>

                    <h2>
                        {administrador
                            ? 'Serviços do barbeiro'
                            : 'Meus serviços'}
                    </h2>

                    <p>
                        Escolha os serviços que estarão
                        disponíveis para agendamento.
                    </p>

                </div>

                {erro && (
                    <div className="sb-alert erro">
                        {erro}
                    </div>
                )}

                {mensagem && (
                    <div className="sb-alert sucesso">
                        {mensagem}
                    </div>
                )}

                {carregando ? (
                    <div className="sb-card">
                        Carregando serviços...
                    </div>
                ) : !pronto ? (
                    <div className="sb-card">
                        Não foi possível carregar os serviços.
                    </div>
                ) : (
                    <>
                        <div className="sb-resumo">

                            <div className="sb-resumo-item">
                                <span>Serviços cadastrados</span>
                                <strong>
                                    {servicos.length}
                                </strong>
                            </div>

                            <div className="sb-resumo-item">
                                <span>Serviços selecionados</span>
                                <strong>
                                    {selecionados.length}
                                </strong>
                            </div>

                            <div className="sb-resumo-item">
                                <span>Serviços não selecionados</span>
                                <strong>
                                    {
                                        servicos.length -
                                        selecionados.length
                                    }
                                </strong>
                            </div>

                        </div>

                        <section className="sb-card">

                            <div className="sb-card-header">

                                <div>
                                    <h3>Serviços disponíveis</h3>

                                    <p>
                                        Marque os serviços realizados
                                        pelo profissional.
                                    </p>
                                </div>

                            </div>

                            <input
                                className="sb-pesquisa"
                                type="search"
                                placeholder="Pesquisar serviço..."
                                value={pesquisa}
                                onChange={e =>
                                    setPesquisa(e.target.value)
                                }
                            />

                            <div className="sb-acoes">

                                <button
                                    className="sb-btn-outline"
                                    onClick={selecionarTodos}
                                    disabled={salvando}
                                >
                                    Selecionar todos
                                </button>

                                <button
                                    className="sb-btn-outline"
                                    onClick={limparSelecao}
                                    disabled={salvando}
                                >
                                    Limpar seleção
                                </button>

                            </div>

                            <div className="sb-grid">

                                {servicosFiltrados.map(servico => {
                                    const id = Number(
                                        servico.servico_id
                                    );

                                    const ativo =
                                        Number(
                                            servico.servico_ativo
                                        ) === 1;

                                    const selecionado =
                                        selecionados.includes(id);

                                    return (
                                        <label
                                            key={id}
                                            className={
                                                `sb-servico ${
                                                    selecionado
                                                        ? 'selecionado'
                                                        : ''
                                                } ${
                                                    !ativo
                                                        ? 'inativo'
                                                        : ''
                                                }`
                                            }
                                        >

                                            <input
                                                type="checkbox"
                                                checked={selecionado}
                                                disabled={
                                                    salvando ||
                                                    !ativo
                                                }
                                                onChange={() =>
                                                    alternarServico(id)
                                                }
                                            />

                                            <div className="sb-info">

                                                <strong>
                                                    {servico.servico_nome}
                                                </strong>

                                                <span className="sb-preco">
                                                    {Number(
                                                        servico.servico_preco
                                                    ).toLocaleString(
                                                        'pt-BR',
                                                        {
                                                            style: 'currency',
                                                            currency: 'BRL'
                                                        }
                                                    )}
                                                </span>

                                                <small>
                                                    Duração: {
                                                        servico.servico_duracao
                                                    }
                                                </small>

                                                <small className={
                                                    selecionado
                                                        ? 'sb-vinculado'
                                                        : ''
                                                }>
                                                    {!ativo
                                                        ? 'Serviço inativo'
                                                        : selecionado
                                                            ? 'Vinculado'
                                                            : 'Não vinculado'}
                                                </small>

                                            </div>

                                        </label>
                                    );
                                })}

                            </div>

                            {!servicosFiltrados.length && (
                                <p>Nenhum serviço encontrado.</p>
                            )}

                            <div className="sb-footer">

                                <button
                                    className="sb-btn-outline"
                                    disabled={salvando || !alterado}
                                    onClick={() =>
                                        setSelecionados([...originais])
                                    }
                                >
                                    Descartar alterações
                                </button>

                                <button
                                    className="sb-btn-primary"
                                    disabled={salvando || !alterado}
                                    onClick={salvar}
                                >
                                    {salvando
                                        ? 'Salvando...'
                                        : 'Salvar serviços'}
                                </button>

                            </div>

                        </section>
                    </>
                )}

            </section>

        </main>
    );
}
