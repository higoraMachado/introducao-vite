
import { useEffect, useState } from 'react';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';
import './checkoutOnline.css';

const key = import.meta.env.VITE_MP_PUBLIC_KEY?.trim();

if (key) {
    initMercadoPago(key, { locale: 'pt-BR' });
}

function Icon({ name, size = 24 }) {
    const icons = {
        cartao: (
            <>
                <rect x="2" y="5" width="20" height="14" rx="3" />
                <path d="M2 10h20M6 15h4" />
            </>
        ),
        pix: (
            <>
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <path d="M14 14h3v3h4v4h-7z" />
            </>
        ),
        dinheiro: (
            <>
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <circle cx="12" cy="12" r="3" />
                <path d="M6 12h.01M18 12h.01" />
            </>
        ),
        seguro: (
            <>
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                <path d="m9 12 2 2 4-4" />
            </>
        ),
        fechar: <path d="m6 6 12 12M18 6 6 18" />,
        seta: <path d="M4 12h16m-6-6 6 6-6 6" />,
        voltar: <path d="M20 12H4m6-6-6 6 6 6" />,
        check: <path d="m5 12 4 4L19 6" />,
        carteira: (
            <>
                <rect x="3" y="5" width="18" height="15" rx="3" />
                <path d="M3 8V5l14-3v3M16 11h5v5h-5a2.5 2.5 0 0 1 0-5z" />
            </>
        )
    };

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {icons[name]}
        </svg>
    );
}

const formasPagamento = [
    {
        id: 'cartao',
        titulo: 'Cartão de crédito',
        descricao: 'Pague com segurança pelo seu cartão'
    },
    {
        id: 'pix',
        titulo: 'Pix',
        descricao: 'Aprovação rápida via QR Code'
    },
    {
        id: 'dinheiro',
        titulo: 'Dinheiro na barbearia',
        descricao: 'Pague presencialmente após o serviço'
    }
];

export default function CheckoutOnline({
    reserva,
    api,
    headers,
    onClose,
    onApproved
}) {
    const [metodo, setMetodo] = useState('');
    const [etapa, setEtapa] = useState('selecao');
    const [resultado, setResultado] = useState(null);
    const [erro, setErro] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [tentou, setTentou] = useState(false);
    const [copiado, setCopiado] = useState(false);

    const valor = Number(reserva.valor);

    const valorFormatado = valor.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

    const status = resultado?.status;

    const encerrado = [
        'rejected',
        'cancelled',
        'expired'
    ].includes(status);

    async function request(path, body) {
        const response = await fetch(
            `${api}/checkout/${reserva.id}${path}`,
            {
                headers: headers(),
                ...(body
                    ? {
                        method: 'POST',
                        body: JSON.stringify(body)
                    }
                    : {})
            }
        );

        const dados = await response.json();

        if (!response.ok) {
            throw new Error(
                dados.message || 'Falha no pagamento.'
            );
        }

        return dados;
    }

    function atualizar(dados) {
        setResultado(dados);

        if (
            ['approved', 'presencial'].includes(dados.status)
        ) {
            onApproved();
        }
    }

    useEffect(() => {
        if (!tentou || encerrado) return;

        let ativo = true;

        const timer = setInterval(async () => {
            try {
                const dados = await request('');

                if (ativo) atualizar(dados);
            } catch {
                // Continua consultando o pagamento.
            }
        }, 5000);

        return () => {
            ativo = false;
            clearInterval(timer);
        };
    }, [tentou, reserva.id, encerrado]);

    async function confirmarDinheiro() {
        if (enviando) return;

        setEnviando(true);
        setErro('');

        try {
            const dados = await request('/dinheiro', {});
            atualizar(dados);
        } catch (error) {
            setErro(error.message);
        } finally {
            setEnviando(false);
        }
    }

    async function enviarPagamento({ formData }) {
        if (enviando || tentou) return;

        setEnviando(true);
        setTentou(true);
        setErro('');

        try {
            const dados = await request('/pagar', formData);
            atualizar(dados);
        } catch (error) {
            setErro(error.message);
        } finally {
            setEnviando(false);
        }
    }

    async function copiarPix() {
        try {
            await navigator.clipboard.writeText(
                resultado.qr_code
            );

            setCopiado(true);
        } catch {
            setErro('Copie manualmente o código Pix.');
        }
    }

    function continuar() {
        if (!metodo) return;

        setErro('');

        if (metodo !== 'dinheiro' && !key) {
            setErro(
                'A chave pública do Mercado Pago não foi configurada.'
            );
            return;
        }

        setEtapa('pagamento');
    }

    function renderMetodo(item) {
        return (
            <button
                key={item.id}
                type="button"
                aria-pressed={metodo === item.id}
                className={
                    `hope-metodo-card ${metodo === item.id ? 'selecionado' : ''
                    }`
                }
                onClick={() => {
                    setMetodo(item.id);
                    setErro('');
                }}
            >
                <span className="hope-metodo-icon">
                    <Icon name={item.id} />
                </span>

                <span className="hope-metodo-info">
                    <strong>{item.titulo}</strong>
                    <span>{item.descricao}</span>
                </span>

                <span className="hope-radio">
                    {metodo === item.id && (
                        <Icon name="check" size={14} />
                    )}
                </span>
            </button>
        );
    }

    return (
        <div className="hope-checkout-overlay">
            <section
                className="hope-checkout"
                role="dialog"
                aria-modal="true"
                aria-label="Finalizar pagamento"
            >
                <header className="hope-checkout-header">
                    <div className="hope-header-icon">
                        <Icon name="carteira" size={28} />
                    </div>

                    <div className="hope-header-text">
                        <span>BARBEARIA HOPE</span>
                        <h2>Finalizar pagamento</h2>
                    </div>

                    <button
                        type="button"
                        className="hope-checkout-close"
                        onClick={onClose}
                        disabled={enviando}
                        aria-label="Fechar pagamento"
                    >
                        <Icon name="fechar" size={20} />
                    </button>
                </header>

                <div className="hope-resumo">
                    <div className="hope-resumo-top">
                        <div>
                            <span>Resumo do agendamento</span>
                            <strong>Total do serviço</strong>
                        </div>

                        <h3>{valorFormatado}</h3>
                    </div>

                    <div className="hope-resumo-status">
                        <Icon name="check" size={16} />
                        Serviço e horário selecionados
                    </div>
                </div>

                {etapa === 'selecao' && !tentou && (
                    <>
                        <div className="hope-section-title">
                            <h3>Como deseja pagar?</h3>
                            <p>
                                Selecione a forma de pagamento
                                de sua preferência.
                            </p>
                        </div>

                        <div className="hope-metodos">
                            <span className="hope-group-label">
                                PAGAMENTO ONLINE
                            </span>

                            {formasPagamento
                                .filter(
                                    item => item.id !== 'dinheiro'
                                )
                                .map(renderMetodo)}

                            <span className="hope-group-label">
                                PAGAMENTO PRESENCIAL
                            </span>

                            {formasPagamento
                                .filter(
                                    item => item.id === 'dinheiro'
                                )
                                .map(renderMetodo)}
                        </div>

                        <button
                            type="button"
                            className="hope-btn-primary"
                            disabled={!metodo}
                            onClick={continuar}
                        >
                            {metodo === 'dinheiro'
                                ? 'Continuar agendamento'
                                : 'Continuar pagamento'}

                            <Icon name="seta" size={20} />
                        </button>
                    </>
                )}

                {etapa === 'pagamento' && (
                    <div className="hope-payment-content">

                        {!tentou && !enviando && (
                            <button
                                type="button"
                                className="hope-btn-voltar"
                                onClick={() => {
                                    setEtapa('selecao');
                                    setErro('');
                                }}
                            >
                                <Icon name="voltar" size={18} />
                                Alterar forma de pagamento
                            </button>
                        )}

                        <div className="hope-payment-title">
                            <Icon name={metodo} />
                            <h3>
                                {formasPagamento.find(
                                    item => item.id === metodo
                                )?.titulo}
                            </h3>
                        </div>

                        {metodo === 'dinheiro' && !tentou && (
                            <div className="hope-dinheiro">
                                <Icon name="dinheiro" size={42} />

                                <h3>Pagamento presencial</h3>

                                <p>
                                    Você poderá pagar diretamente
                                    na barbearia após a realização
                                    do serviço.
                                </p>

                                <button
                                    type="button"
                                    className="hope-btn-primary"
                                    disabled={enviando}
                                    onClick={confirmarDinheiro}
                                >
                                    {enviando
                                        ? 'Confirmando...'
                                        : 'Confirmar agendamento'}
                                </button>
                            </div>
                        )}

                        {key &&
                            !tentou &&
                            ['pix', 'cartao'].includes(metodo) && (
                                <div className="hope-payment-brick">
                                    <Payment
                                        key={metodo}
                                        initialization={{
                                            amount: valor
                                        }}
                                        customization={{
                                            paymentMethods:
                                                metodo === 'pix'
                                                    ? {
                                                        bankTransfer: ['pix']
                                                    }
                                                    : {
                                                        creditCard: 'all',
                                                        maxInstallments: 1
                                                    },
                                            visual: {
                                                style: {
                                                    theme: 'dark'
                                                }
                                            }
                                        }}
                                        onSubmit={enviarPagamento}
                                        onError={() =>
                                            setErro(
                                                'Não foi possível carregar o pagamento.'
                                            )
                                        }
                                    />
                                </div>
                            )}

                        {resultado?.qr_code_base64 &&
                            status === 'pending' && (
                                <div className="hope-pix-box">
                                    <h3>Escaneie o QR Code</h3>

                                    <p>
                                        Abra o aplicativo do seu
                                        banco para realizar o Pix.
                                    </p>

                                    <img
                                        alt="QR Code Pix"
                                        src={
                                            'data:image/png;base64,' +
                                            resultado.qr_code_base64
                                        }
                                    />

                                    <textarea
                                        readOnly
                                        value={resultado.qr_code || ''}
                                        aria-label="Pix copia e cola"
                                    />

                                    <button
                                        type="button"
                                        className="hope-btn-primary"
                                        onClick={copiarPix}
                                    >
                                        {copiado
                                            ? 'Código copiado!'
                                            : 'Copiar código Pix'}
                                    </button>
                                </div>
                            )}

                        {enviando && (
                            <div className="hope-status-box">
                                <span className="hope-spinner" />
                                Processando pagamento...
                            </div>
                        )}

                        {tentou && !enviando && (
                            <div className="hope-status-box">
                                {!encerrado && (
                                    <span className="hope-spinner" />
                                )}

                                {encerrado
                                    ? 'Pagamento não aprovado. Feche e selecione outro horário.'
                                    : 'Aguardando confirmação do Mercado Pago. Não pague novamente.'}
                            </div>
                        )}
                    </div>
                )}

                {erro && (
                    <div className="hope-erro" role="alert">
                        {erro}
                    </div>
                )}

                <footer className="hope-checkout-footer">
                    <Icon name="seguro" size={26} />

                    <div>
                        <strong>Ambiente seguro</strong>
                        <p>
                            Pagamentos online processados pelo
                            Mercado Pago. Não armazenamos os
                            dados do seu cartão.
                        </p>
                    </div>
                </footer>
            </section>
        </div>
    );
}
