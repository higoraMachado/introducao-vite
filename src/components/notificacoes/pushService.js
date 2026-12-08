const API_URL = (

    import.meta.env.VITE_API_URL ||

    "http://localhost:3333"

).replace(/\/$/, "");

// =====================================================
// VERIFICAR COMPATIBILIDADE
// =====================================================

export function suportaPush() {

    return (

        window.isSecureContext &&

        "serviceWorker" in navigator &&

        "PushManager" in window &&

        "Notification" in window

    );

}

// =====================================================
// REQUISICOES AUTENTICADAS
// =====================================================

async function requisicao(
    caminho,
    metodo = "GET",
    dados = null
) {

    const token =
        localStorage.getItem("token");

    if (!token) {

        throw new Error(
            "Usuário não autenticado."
        );

    }

    const resposta = await fetch(

        `${API_URL}${caminho}`,

        {

            method: metodo,

            headers: {

                Authorization: `Bearer ${token}`,

                "Content-Type": "application/json"

            },

            ...(dados !== null

                ? {
                    body: JSON.stringify(dados)
                }

                : {}

            )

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

            "Erro ao acessar o serviço Push."

        );

    }

    return resultado.dados;

}

// =====================================================
// CONVERTER CHAVE VAPID
// =====================================================

function converterChavePublica(chave) {

    const padding = "=".repeat(

        (4 - chave.length % 4) % 4

    );

    const base64 = (chave + padding)

        .replace(/-/g, "+")

        .replace(/_/g, "/");

    const dados = window.atob(base64);

    const resultado =
        new Uint8Array(dados.length);

    for (
        let i = 0;
        i < dados.length;
        i++
    ) {

        resultado[i] =
            dados.charCodeAt(i);

    }

    return resultado;

}

// =====================================================
// REGISTRAR SERVICE WORKER
// =====================================================

async function registrarServiceWorker() {

    if (!suportaPush()) {

        throw new Error(

            "Este navegador não suporta notificações Push ou não está utilizando HTTPS."

        );

    }

    await navigator.serviceWorker.register(
        "/sw.js"
    );

    return navigator.serviceWorker.ready;

}

// =====================================================
// IDENTIFICAR NAVEGADOR
// =====================================================

function identificarDispositivo() {

    const agente = navigator.userAgent;

    let navegador = "Navegador";

    if (/Edg\//i.test(agente)) {

        navegador = "Microsoft Edge";

    } else if (/Firefox/i.test(agente)) {

        navegador = "Firefox";

    } else if (/Chrome|CriOS/i.test(agente)) {

        navegador = "Google Chrome";

    } else if (/Safari/i.test(agente)) {

        navegador = "Safari";

    }

    let dispositivo = "Computador";

    if (/Android/i.test(agente)) {

        dispositivo = "Android";

    } else if (/iPhone|iPad/i.test(agente)) {

        dispositivo = "iOS";

    }

    return `${navegador} - ${dispositivo}`;

}

// =====================================================
// VERIFICAR INSCRICAO LOCAL
// =====================================================

export async function verificarPush() {

    if (!suportaPush()) {

        return {

            suportado: false,

            ativo: false,

            permissao: "indisponivel"

        };

    }

    const registro =
        await navigator.serviceWorker
            .getRegistration("/");

    const inscricao = registro

        ? await registro.pushManager
            .getSubscription()

        : null;

    return {

        suportado: true,

        ativo: Boolean(

            inscricao &&

            Notification.permission === "granted"

        ),

        permissao: Notification.permission

    };

}

// =====================================================
// ATIVAR NOTIFICACOES PUSH
// =====================================================

export async function ativarPush() {

    if (!suportaPush()) {

        throw new Error(

            "Seu dispositivo não suporta notificações Push."

        );

    }

    if (
        Notification.permission === "denied"
    ) {

        throw new Error(

            "As notificações estão bloqueadas. Libere a permissão nas configurações do navegador."

        );

    }

    // Solicitar permissao a partir do clique.

    const permissao =
        await Notification.requestPermission();

    if (permissao !== "granted") {

        throw new Error(

            "Você precisa autorizar as notificações no navegador."

        );

    }

    const registro =
        await registrarServiceWorker();

    const dados = await requisicao(

        "/notificacoes/push/chave-publica"

    );

    if (!dados?.publicKey) {

        throw new Error(

            "A chave pública Push não foi configurada na API."

        );

    }

    let inscricao =
        await registro.pushManager
            .getSubscription();

    let novaInscricao = false;

    if (!inscricao) {

        inscricao =
            await registro.pushManager.subscribe({

                userVisibleOnly: true,

                applicationServerKey:
                    converterChavePublica(
                        dados.publicKey
                    )

            });

        novaInscricao = true;

    }

    try {

        await requisicao(

            "/notificacoes/push/cadastrar",

            "POST",

            {

                subscription:
                    inscricao.toJSON(),

                dispositivo:
                    identificarDispositivo()

            }

        );

    } catch (error) {

        if (novaInscricao) {

            await inscricao
                .unsubscribe()
                .catch(() => {});

        }

        throw error;

    }

    return {

        ativo: true,

        mensagem:
            "Notificações Push ativadas neste dispositivo!"

    };

}

// =====================================================
// DESATIVAR NOTIFICACOES NESTE DISPOSITIVO
// =====================================================

export async function desativarPush() {

    if (!suportaPush()) {

        return {
            ativo: false
        };

    }

    const registro =
        await navigator.serviceWorker
            .getRegistration("/");

    if (!registro) {

        return {
            ativo: false
        };

    }

    const inscricao =
        await registro.pushManager
            .getSubscription();

    if (inscricao) {

        await requisicao(

            "/notificacoes/push/desativar",

            "POST",

            {

                endpoint:
                    inscricao.endpoint

            }

        );

        const removida =
            await inscricao.unsubscribe();

        if (!removida) {

            throw new Error(

                "O dispositivo foi desativado na API, mas não foi possível remover a inscrição local."

            );

        }

    }

    return {

        ativo: false,

        mensagem:
            "Notificações desativadas neste dispositivo."

    };

}