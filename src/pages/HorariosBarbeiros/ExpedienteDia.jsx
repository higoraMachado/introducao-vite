import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ExpedienteDia.css';

export default function ExpedienteDia({
    barbeiroId,
    resumido = false
}) {

    const navigate = useNavigate();

    const [data, setData] = useState(
        () => new Date().toLocaleDateString('en-CA')
    );

    const [r, setR] = useState(null);
    const [erro, setErro] = useState('');
    const [extra, setExtra] = useState(10);
    const [busy, setBusy] = useState(false);
    const [versao, setVersao] = useState(0);
    const [msg, setMsg] = useState('');

    const url =
        `http://localhost:3333/expediente-dia?usuario_id=${barbeiroId}&data=${data}`;

    /* ==========================================
       COMUNICAÇÃO COM A API
    ========================================== */

    async function req(
        method = 'GET',
        body,
        signal
    ) {

        const res = await fetch(url, {

            method,
            signal,

            headers: {

                Authorization:
                    `Bearer ${localStorage.getItem('token')}`,

                'Content-Type': 'application/json'
            },

            ...(body
                ? { body: JSON.stringify(body) }
                : {})
        });

        const j = await res.json();

        if (!res.ok) {
            throw new Error(j.message);
        }

        return j.dados;
    }

    /* ==========================================
       CONSULTAR EXPEDIENTE
    ========================================== */

    useEffect(() => {

        const c = new AbortController();

        setR(null);
        setErro('');
        setMsg('');

        req('GET', null, c.signal)

            .then(v => {

                if (!c.signal.aborted) {
                    setR(v);
                }

            })

            .catch(e => {

                if (!c.signal.aborted) {
                    setErro(e.message);
                }

            });

        return () => c.abort();

    }, [url, versao]);

    /* ==========================================
       CALCULAR NOVO HORÁRIO
    ========================================== */

    const total = r?.fim

        ? Number(r.fim.slice(0, 2)) * 60
        + Number(r.fim.slice(3, 5))
        + extra

        : 0;

    const novo =
        `${String(Math.floor(total / 60))
            .padStart(2, '0')}:${String(total % 60)
            .padStart(2, '0')}`;

    /* ==========================================
       SALVAR EXTENSÃO
    ========================================== */

    async function salvar() {

        setBusy(true);
        setErro('');

        try {

            setR(
                await req('PUT', {
                    fim: novo
                })
            );

            setMsg(
                'Expediente atualizado somente neste dia.'
            );

        } catch (e) {

            setErro(e.message);

        } finally {

            setBusy(false);
        }
    }

    /* ==========================================
       INTERFACE
    ========================================== */

    return (

        <section className="hope-expediente">

            <header>

                <small>MEU EXPEDIENTE</small>

                <h3>
                    {resumido
                        ? 'Disponibilidade de hoje'
                        : 'Disponibilidade por dia'}
                </h3>

            </header>

            {/* SELECIONAR DATA */}

            {!resumido && (

                <label>

                    Escolha a data

                    <input
                        type="date"
                        value={data}
                        disabled={busy}
                        onChange={e =>
                            setData(e.target.value)
                        }
                    />

                </label>
            )}

            {/* MENSAGENS */}

            {erro && (

                <p role="alert">

                    {erro}

                    <button
                        onClick={() =>
                            setVersao(v => v + 1)
                        }
                    >
                        Tentar novamente
                    </button>

                </p>
            )}

            {msg && (
                <p role="status">
                    {msg}
                </p>
            )}

            {!r && !erro && (
                <p>Consultando expediente...</p>
            )}

            {r && !r.periodos.length && (

                <p>
                    Nenhum expediente cadastrado
                    neste dia.
                </p>

            )}

            {/* RESUMO DO EXPEDIENTE */}

            {r?.periodos.length > 0 && (

                <>

                    <div className="hope-exp-grid">

                        <div>

                            <small>
                                Fim do expediente
                            </small>

                            <strong>
                                {r.fim}
                            </strong>

                        </div>

                        <div>

                            <small>
                                Último serviço termina
                            </small>

                            <strong>
                                {r.ultimoAtendimento ||
                                    'Sem agendamentos'}
                            </strong>

                        </div>

                        <div>

                            <small>
                                Tempo livre no final
                            </small>

                            <strong>
                                {r.restante} min
                            </strong>

                        </div>

                    </div>

                    {/* GERENCIAMENTO COMPLETO */}

                    {!resumido && (

                        <>

                            <h4>Intervalos livres</h4>

                            {r.livres.length

                                ? r.livres.map(l => (

                                    <p key={l.inicio}>

                                        {l.inicio}
                                        {' – '}
                                        {l.fim}
                                        {' · '}
                                        {l.minutos} min

                                    </p>

                                ))

                                : <p>
                                    Sem intervalos livres.
                                </p>
                            }

                            <h4>
                                Quer atender mais clientes?
                            </h4>

                            <p>
                                Acrescente tempo somente
                                neste dia.
                            </p>

                            {/* BOTÕES DE EXTENSÃO */}

                            <div className="hope-exp-options">

                                {[10, 20, 30, 40, 60]
                                    .map(n => (

                                        <button

                                            key={n}

                                            disabled={busy}

                                            aria-pressed={
                                                extra === n
                                            }

                                            onClick={() =>
                                                setExtra(n)
                                            }
                                        >
                                            +{n} min
                                        </button>

                                    ))}

                            </div>

                            {/* NOVO ENCERRAMENTO */}

                            <p>

                                Novo encerramento:

                                {' '}

                                <strong>
                                    {novo}
                                </strong>

                            </p>

                            {/* SERVIÇOS DISPONÍVEIS */}

                            <h4>
                                Serviços que cabem no final
                                do expediente após a extensão
                            </h4>

                            {r.servicos.map((s, i) => (

                                <p key={i}>

                                    {s.nome}

                                    {' '}

                                    ({s.duracao} min)

                                    {' — '}

                                    {r.restante + extra
                                        >= s.duracao

                                        ? 'Pode atender'

                                        : 'Não cabe'}

                                </p>

                            ))}

                            {/* SALVAR ALTERAÇÕES */}

                            <button

                                className="hope-exp-primary"

                                disabled={
                                    busy || total >= 1440
                                }

                                onClick={salvar}
                            >

                                {busy

                                    ? 'Salvando...'

                                    : 'Salvar horário deste dia'}

                            </button>

                        </>

                    )}

                </>

            )}

            {/* ACESSO PELO DASHBOARD */}

            {resumido && (

                <button

                    className="hope-exp-primary"

                    onClick={() =>
                        navigate('/meusHorarios')
                    }
                >

                    Gerenciar meus horários

                </button>

            )}

        </section>
    );
}