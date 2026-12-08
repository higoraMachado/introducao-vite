const NOME_APP = "Barbearia Hope";

// =====================================================
// INSTALAÇÃO
// =====================================================

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

// =====================================================
// ATIVAÇÃO
// =====================================================

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// =====================================================
// RECEBER NOTIFICAÇÃO PUSH
// =====================================================

self.addEventListener("push", (event) => {
  let dados = {};

  try {
    dados = event.data ? event.data.json() : {};
  } catch (error) {
    dados = {
      body: event.data?.text() || "",
    };
  }

  const titulo = dados.title || dados.titulo || NOME_APP;

  const mensagem =
    dados.body || dados.mensagem || "Você possui uma nova notificação.";

  const opcoes = {
    body: mensagem,

    tag: dados.tag || undefined,

    renotify: false,

    vibrate: [200, 100, 200],

    data: {
      url: dados.url || dados.link || dados.data?.url || "/",
    },

    actions: [
      {
        action: "abrir",
        title: "Abrir Barbearia Hope",
      },
      {
        action: "fechar",
        title: "Fechar",
      },
    ],
  };

  event.waitUntil(self.registration.showNotification(titulo, opcoes));
});

// =====================================================
// CLIQUE NA NOTIFICAÇÃO
// =====================================================

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "fechar") {
    return;
  }

  event.waitUntil(
    (async () => {
      let destino = new URL("/", self.location.origin);

      try {
        const url = new URL(
          event.notification.data?.url || "/",
          self.location.origin,
        );

        if (url.origin === self.location.origin) {
          destino = url;
        }
      } catch (error) {
        console.error("URL da notificação inválida.");
      }

      const janelas = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const janela of janelas) {
        if (janela.url === destino.href && "focus" in janela) {
          return janela.focus();
        }
      }

      return self.clients.openWindow(destino.href);
    })(),
  );
});
