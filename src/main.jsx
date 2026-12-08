import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./css/reset.css";
import "./css/global.css";

import App from "./App.jsx";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
// =====================================================
// REGISTRAR SERVICE WORKER - BARBEARIA HOPE
// =====================================================

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registro = await navigator.serviceWorker.register("/sw.js");

      console.log("[HOPE PUSH] Service Worker registrado:", registro.scope);

      await navigator.serviceWorker.ready;

      console.log("[HOPE PUSH] Service Worker pronto.");
    } catch (error) {
      console.error("[HOPE PUSH] Erro ao registrar Service Worker:", error);
    }
  });
}
