import { appEnv } from "./env.js";

const DEV_SESSION_KEY = "movecode.dev.session";

function createDevAuthProvider() {
  const listeners = new Set();

  function readSession() {
    try {
      const raw = window.localStorage.getItem(DEV_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn("Sessão dev inválida; descartando.", error);
      window.localStorage.removeItem(DEV_SESSION_KEY);
      return null;
    }
  }

  function notify(session) {
    for (const listener of listeners) {
      listener(session);
    }
  }

  return {
    mode: "dev",

    subscribe(listener) {
      listeners.add(listener);
      listener(readSession());
      return () => listeners.delete(listener);
    },

    async signIn({ email, name } = {}) {
      const safeEmail = String(email ?? "").trim().toLowerCase();

      if (!safeEmail.includes("@")) {
        throw new Error("Informe um e-mail válido para entrar no modo dev.");
      }

      const uid = safeEmail.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      const displayName = String(name ?? "").trim() || "Aluno MoveCode";

      const session = {
        uid,
        email: safeEmail,
        name: displayName,
        photoUrl: null,
        provider: "dev",
        token: `dev:${uid}:${encodeURIComponent(safeEmail)}:${encodeURIComponent(displayName)}`
      };

      window.localStorage.setItem(DEV_SESSION_KEY, JSON.stringify(session));
      notify(session);
      return session;
    },

    async signOut() {
      window.localStorage.removeItem(DEV_SESSION_KEY);
      notify(null);
    },

    async getToken() {
      const session = readSession();
      return session?.token ?? null;
    }
  };
}

async function createFirebaseAuthProvider() {
  const { initializeApp, getApps, getApp } = await import("firebase/app");
  const {
    getAuth,
    GoogleAuthProvider,
    onAuthStateChanged,
    signInWithPopup,
    signOut: firebaseSignOut
  } = await import("firebase/auth");

  const app = getApps().length > 0 ? getApp() : initializeApp(appEnv.firebase);
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();

  function mapUser(user) {
    if (!user) {
      return null;
    }

    return {
      uid: user.uid,
      email: user.email ?? "",
      name: user.displayName ?? user.email ?? "Aluno MoveCode",
      photoUrl: user.photoURL ?? null,
      provider: "google"
    };
  }

  return {
    mode: "firebase",

    subscribe(listener) {
      return onAuthStateChanged(auth, (user) => listener(mapUser(user)));
    },

    async signIn() {
      const result = await signInWithPopup(auth, provider);
      return mapUser(result.user);
    },

    async signOut() {
      await firebaseSignOut(auth);
    },

    async getToken() {
      const user = auth.currentUser;
      return user ? user.getIdToken() : null;
    }
  };
}

export async function createAuthProvider() {
  if (appEnv.authMode === "firebase") {
    try {
      return await createFirebaseAuthProvider();
    } catch (error) {
      console.error(
        "Falha ao iniciar o Firebase Auth; usando o modo dev.",
        error
      );
      return createDevAuthProvider();
    }
  }

  return createDevAuthProvider();
}
