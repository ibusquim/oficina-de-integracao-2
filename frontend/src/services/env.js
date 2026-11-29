const rawEnv = import.meta.env ?? {};

// Os testes End-to-End injetam `window.__MOVECODE_ENV__` antes da aplicação
// carregar. Isso torna os modos determinísticos e independentes do arquivo
// .env, porque o Vite dá precedência ao .env sobre variáveis do processo.
function readInjectedConfig() {
  if (typeof window === "undefined") {
    return {};
  }

  return window.__MOVECODE_ENV__ ?? {};
}

const injected = readInjectedConfig();

const firebaseConfig = injected.firebase ?? {
  apiKey: rawEnv.VITE_FIREBASE_API_KEY ?? "",
  authDomain: rawEnv.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: rawEnv.VITE_FIREBASE_PROJECT_ID ?? "",
  appId: rawEnv.VITE_FIREBASE_APP_ID ?? ""
};

const hasFirebaseConfig = Object.values(firebaseConfig).every(
  (value) => typeof value === "string" && value.length > 0
);

function resolveAuthMode() {
  const requested = injected.authMode ?? rawEnv.VITE_AUTH_MODE ?? "auto";

  if (requested === "dev") {
    return "dev";
  }

  if (requested === "firebase") {
    return hasFirebaseConfig ? "firebase" : "dev";
  }

  return hasFirebaseConfig ? "firebase" : "dev";
}

function resolveApiMode() {
  const requested = injected.apiMode ?? rawEnv.VITE_API_MODE ?? "local";
  return requested === "api" ? "api" : "local";
}

export const appEnv = {
  apiMode: resolveApiMode(),
  apiUrl: injected.apiUrl ?? rawEnv.VITE_API_URL ?? "/api",
  authMode: resolveAuthMode(),
  firebase: firebaseConfig
};
