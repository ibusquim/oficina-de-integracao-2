import { createAuthProvider } from "./services/authProvider.js";
import { createApiClient } from "./services/apiClient.js";
import { createAuthView } from "./ui/authView.js";
import { renderChallengeList } from "./ui/challengeListView.js";
import { initializeController } from "./ui/controller.js";
import { parseProgram } from "./core/interpreter.js";
import { executeProgram } from "./core/engine.js";

export async function bootstrapApp() {
  const listContainer = document.getElementById("challenge-list");
  const progressSummary = document.getElementById("progress-summary");
  const listStatus = document.getElementById("challenges-status");
  const scenarioPanel = document.getElementById("scenario-panel");

  const authProvider = await createAuthProvider();
  const apiClient = createApiClient({
    getToken: () => authProvider.getToken()
  });

  let currentChallenges = [];
  let activeChallengeId = null;
  let signedIn = false;

  const controller = initializeController({
    services: { parseProgram, executeProgram },
    onCompleted: async ({ challenge }) => {
      try {
        await apiClient.saveProgress({
          challengeId: challenge.id,
          completed: true
        });
      } catch (error) {
        console.error("Não foi possível registrar o progresso:", error);
        listStatus.textContent =
          `Desafio concluído, mas o progresso não foi salvo: ${error.message}`;
      }

      await refreshChallenges(challenge.id);
    }
  });

  function renderList() {
    renderChallengeList(listContainer, {
      challenges: currentChallenges,
      activeId: activeChallengeId,
      onSelect: (challengeId) => {
        void selectChallenge(challengeId);
      }
    });

    const completed = currentChallenges.filter((item) => item.completed).length;

    progressSummary.textContent =
      `${completed} de ${currentChallenges.length} desafios concluídos`;
  }

  async function refreshChallenges(activeId = activeChallengeId) {
    listStatus.textContent = "Carregando desafios...";

    try {
      currentChallenges = await apiClient.listChallenges();
      activeChallengeId = activeId;

      listStatus.textContent =
        currentChallenges.length === 0
          ? "Nenhum desafio cadastrado ainda."
          : "";

      renderList();
    } catch (error) {
      listStatus.textContent =
        `Não foi possível carregar os desafios: ${error.message}`;
    }
  }

  async function selectChallenge(challengeId) {
    try {
      const challenge = await apiClient.getChallenge(challengeId);

      activeChallengeId = challengeId;
      controller.loadChallenge(challenge);
      renderList();

      scenarioPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      listStatus.textContent =
        `Não foi possível abrir o desafio: ${error.message}`;
    }
  }

  async function handleSignedIn() {
    if (signedIn) {
      return;
    }

    signedIn = true;

    try {
      if (apiClient.mode === "api") {
        await apiClient.createSession();
      }
    } catch (error) {
      console.error("Falha ao criar a sessão na API:", error);
    }

    await refreshChallenges(null);

    if (currentChallenges.length > 0) {
      await selectChallenge(currentChallenges[0].id);
    }
  }

  function handleSignedOut() {
    signedIn = false;
    currentChallenges = [];
    activeChallengeId = null;

    listContainer.replaceChildren();
    listStatus.textContent = "";
    progressSummary.textContent = "0 de 0 desafios concluídos";
  }

  createAuthView({
    authProvider,
    onSignedIn: () => {
      void handleSignedIn();
    },
    onSignedOut: handleSignedOut
  });
}
