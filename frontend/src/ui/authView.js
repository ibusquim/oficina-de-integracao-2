export function createAuthView({ authProvider, onSignedIn, onSignedOut }) {
  const loginView = document.getElementById("login-view");
  const appRoot = document.getElementById("app-root");
  const userArea = document.getElementById("user-area");
  const userName = document.getElementById("user-name");
  const userPhoto = document.getElementById("user-photo");
  const signOutButton = document.getElementById("sign-out-button");
  const googleButton = document.getElementById("google-sign-in");
  const devForm = document.getElementById("dev-sign-in-form");
  const devName = document.getElementById("dev-name");
  const devEmail = document.getElementById("dev-email");
  const authError = document.getElementById("auth-error");
  const devHint = document.getElementById("dev-mode-hint");

  let currentSession = null;

  function showError(message) {
    authError.textContent = message;
    authError.hidden = false;
  }

  function clearError() {
    authError.textContent = "";
    authError.hidden = true;
  }

  const isDevMode = authProvider.mode === "dev";

  googleButton.hidden = isDevMode;
  devForm.hidden = !isDevMode;
  devHint.hidden = !isDevMode;

  function renderSession(session) {
    const isSignedIn = Boolean(session);

    loginView.hidden = isSignedIn;
    appRoot.hidden = !isSignedIn;
    userArea.hidden = !isSignedIn;

    if (!isSignedIn) {
      return;
    }

    userName.textContent = session.name || session.email || "Usuário";

    if (session.photoUrl) {
      userPhoto.src = session.photoUrl;
      userPhoto.alt = `Foto de ${userName.textContent}`;
      userPhoto.hidden = false;
    } else {
      userPhoto.removeAttribute("src");
      userPhoto.alt = "";
      userPhoto.hidden = true;
    }
  }

  googleButton.addEventListener("click", async () => {
    clearError();
    googleButton.disabled = true;

    try {
      await authProvider.signIn();
    } catch (error) {
      showError(error?.message ?? "Não foi possível entrar com o Google.");
    } finally {
      googleButton.disabled = false;
    }
  });

  devForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();

    const email = devEmail.value.trim();
    const name = devName.value.trim();

    if (!email.includes("@")) {
      showError("Informe um e-mail válido para entrar no modo dev.");
      devEmail.focus();
      return;
    }

    try {
      await authProvider.signIn({ email, name });
    } catch (error) {
      showError(error?.message ?? "Não foi possível entrar.");
    }
  });

  signOutButton.addEventListener("click", async () => {
    clearError();

    try {
      await authProvider.signOut();
    } catch (error) {
      console.error("Falha ao sair:", error);
    }
  });

  authProvider.subscribe((session) => {
    const wasSignedIn = Boolean(currentSession);

    currentSession = session;
    renderSession(session);

    if (session && !wasSignedIn) {
      onSignedIn(session);
    }

    if (!session && wasSignedIn) {
      onSignedOut();
    }
  });
}
