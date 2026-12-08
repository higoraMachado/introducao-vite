// =====================================================
// SERVICE WORKER - BARBEARIA HOPE
// =====================================================

self.addEventListener("install", event => {

    event.waitUntil(
        self.skipWaiting()
    );

});

self.addEventListener("activate", event => {

    event.waitUntil(
        self.clients.claim()
    );

});

// =====================================================
// RECEBER NOTIFICACOES PUSH
// =====================================================

self.addEventListener("push", event => {

    let dados = {};

    if (event.data) {

        try {

            dados = event.data.json();

        } catch {

            dados = {
                mensagem: event.data.text()
            };

        }

    }

    const titulo =
        dados.titulo || "Barbearia Hope";

    const opcoes = {

        body:
            dados.mensagem ||
            "Você possui uma nova notificação.",

        tag:
            dados.tag || "hope-notificacao",

        renotify: false,

        data: {

            url: dados.url || "/",

            id: dados.id || null

        },

        actions: [

            {
                action: "abrir",
                title: "Abrir Barbearia Hope"
            }

        ]

    };

    event.waitUntil(

        self.registration.showNotification(

            titulo,

            opcoes

        )

    );

});

// =====================================================
// CLICAR NA NOTIFICACAO
// =====================================================

self.addEventListener(
    "notificationclick",
    event => {

        event.notification.close();

        event.waitUntil(

            (async () => {

                let destino = new URL(
                    "/",
                    self.location.origin
                );

                try {

                    const url = new URL(

                        event.notification.data?.url || "/",

                        self.location.origin

                    );

                    if (
                        url.origin ===
                        self.location.origin
                    ) {

                        destino = url;

                    }

                } catch {

                    // Utilizar a pagina inicial.

                }

                const janelas =
                    await self.clients.matchAll({

                        type: "window",

                        includeUncontrolled: true

                    });

                for (const janela of janelas) {

                    if (
                        new URL(janela.url).origin ===
                        self.location.origin
                    ) {

                        return janela.focus();

                    }

                }

                return self.clients.openWindow(
                    destino.href
                );

            })()

        );

    }
);