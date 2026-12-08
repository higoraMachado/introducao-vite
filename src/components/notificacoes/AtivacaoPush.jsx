import { useEffect, useState } from "react";

import {

    suportaPush,

    verificarPush,

    ativarPush,

    desativarPush

} from "./pushService";

// =====================================================
// COMPONENTE DE ATIVACAO PUSH
// =====================================================

export default function AtivacaoPush({
    habilitado = false
}) {

    const [suportado, setSuportado] =
        useState(false);

    const [ativo, setAtivo] =
        useState(false);

    const [permissao, setPermissao] =
        useState("default");

    const [carregando, setCarregando] =
        useState(true);

    const [processando, setProcessando] =
        useState(false);

    const [erro, setErro] =
        useState("");

    const [sucesso, setSucesso] =
        useState("");

    // =================================================
    // VERIFICAR DISPOSITIVO
    // =================================================

    useEffect(() => {

        let cancelado = false;

        async function verificar() {

            try {

                const dados =
                    await verificarPush();

                if (cancelado) return;

                setSuportado(dados.suportado);

                setAtivo(dados.ativo);

                setPermissao(dados.permissao);

            } catch {

                if (cancelado) return;

                setSuportado(suportaPush());

                setErro(

                    "Não foi possível verificar o dispositivo."

                );

            } finally {

                if (!cancelado) {

                    setCarregando(false);

                }

            }

        }

        verificar();

        return () => {

            cancelado = true;

        };

    }, []);

    // =================================================
    // ATIVAR DISPOSITIVO
    // =================================================

    async function ativar() {

        if (
            processando ||
            !habilitado
        ) return;

        setProcessando(true);

        setErro("");

        setSucesso("");

        try {

            const resultado =
                await ativarPush();

            setAtivo(true);

            setPermissao("granted");

            setSucesso(
                resultado.mensagem
            );

        } catch (error) {

            setErro(error.message);

            if ("Notification" in window) {

                setPermissao(
                    Notification.permission
                );

            }

        } finally {

            setProcessando(false);

        }

    }

    // =================================================
    // DESATIVAR DISPOSITIVO
    // =================================================

    async function desativar() {

        if (processando) return;

        setProcessando(true);

        setErro("");

        setSucesso("");

        try {

            const resultado =
                await desativarPush();

            setAtivo(false);

            setSucesso(

                resultado.mensagem ||

                "Dispositivo desativado."

            );

        } catch (error) {

            setErro(error.message);

        } finally {

            setProcessando(false);

        }

    }

    // =================================================
    // INTERFACE
    // =================================================

    return (

        <div className="hope-push-card">

            <div className="hope-push-header">

                <div className="hope-push-icone">
                    📱
                </div>

                <div className="hope-push-info">

                    <strong>

                        Notificações neste dispositivo

                    </strong>

                    <p>

                        Autorize este navegador a
                        receber avisos da Barbearia Hope.

                    </p>

                </div>

            </div>

            {carregando ? (

                <p className="hope-push-descricao">

                    Verificando dispositivo...

                </p>

            ) : !suportado ? (

                <div className="hope-pref-aviso">

                    Este navegador ou dispositivo
                    não suporta notificações Push
                    neste ambiente.

                    Utilize HTTPS ou localhost.

                </div>

            ) : (

                <>

                    <div className="hope-push-status">

                        <span>

                            Status do navegador

                        </span>

                        <strong
                            className={
                                ativo && habilitado
                                    ? "hope-push-ativo"
                                    : "hope-push-inativo"
                            }
                        >

                            {!habilitado

                                ? "Canal desativado"

                                : ativo

                                    ? "Inscrição local existente"

                                    : "Não ativado"

                            }

                        </strong>

                    </div>

                    {!habilitado && (

                        <div className="hope-pref-aviso">

                            Ative a opção Notificações Push
                            e clique em Salvar preferências
                            antes de ativar este dispositivo.

                        </div>

                    )}

                    {permissao === "denied" && (

                        <div className="hope-pref-aviso">

                            As notificações estão bloqueadas
                            pelo navegador.

                            Abra as configurações de
                            permissões do site e permita
                            o recebimento de notificações.

                        </div>

                    )}

                    <div className="hope-push-acoes">

                        <button
                            type="button"
                            className="hope-pref-btn-salvar"
                            onClick={ativar}
                            disabled={

                                processando ||

                                !habilitado ||

                                permissao === "denied"

                            }
                        >

                            {processando

                                ? "Processando..."

                                : ativo

                                    ? "Vincular a esta conta"

                                    : "Ativar neste dispositivo"

                            }

                        </button>

                        {ativo && (

                            <button
                                type="button"
                                className="hope-pref-btn-cancelar"
                                onClick={desativar}
                                disabled={processando}
                            >

                                Desativar neste dispositivo

                            </button>

                        )}

                    </div>

                </>

            )}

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

        </div>

    );

}