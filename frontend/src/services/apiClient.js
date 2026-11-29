import { appEnv } from "./env.js";
import { challenges as localChallenges } from "../data/challenge.js";

const LOCAL_PROGRESS_KEY = "movecode.progress";

function createHttpClient({ baseUrl, getToken }) {
  async function request(path, { method = "GET", body } = {}) {
    const token = await getToken();
    const headers = { Accept: "application/json" };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch (cause) {
      const error = new Error(
        "Não foi possível falar com o servidor. Verifique se a API está no ar."
      );
      error.status = 0;
      error.code = "NETWORK_ERROR";
      error.cause = cause;
      throw error;
    }

    if (response.status === 204) {
      return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const error = new Error(
        data?.error?.message ?? `Falha na requisição (${response.status}).`
      );
      error.status = response.status;
      error.code = data?.error?.code ?? "HTTP_ERROR";
      error.details = data?.error?.details ?? [];
      throw error;
    }

    return data;
  }

  return {
    mode: "api",

    async createSession() {
      const data = await request("/auth/session", { method: "POST", body: {} });
      return data.user;
    },

    async listChallenges() {
      const data = await request("/challenges");
      return data.challenges ?? [];
    },

    async getChallenge(id) {
      const data = await request(`/challenges/${encodeURIComponent(id)}`);
      return data.challenge;
    },

    async saveProgress({ challengeId, completed }) {
      const data = await request("/progress", {
        method: "POST",
        body: { challengeId, completed }
      });
      return data.progress;
    },

    async listProgress() {
      return request("/progress");
    }
  };
}

function createLocalClient() {
  function readProgress() {
    try {
      return JSON.parse(window.localStorage.getItem(LOCAL_PROGRESS_KEY) ?? "{}");
    } catch (error) {
      console.warn("Progresso local inválido; reiniciando.", error);
      return {};
    }
  }

  function writeProgress(progress) {
    window.localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progress));
  }

  function withProgress(challenge, progress) {
    return {
      ...challenge,
      completed: Boolean(progress[challenge.id]?.completed)
    };
  }

  return {
    mode: "local",

    async createSession() {
      return { id: "usuario-local", email: "local@movecode" };
    },

    async listChallenges() {
      const progress = readProgress();
      return localChallenges.map((challenge) => withProgress(challenge, progress));
    },

    async getChallenge(id) {
      const progress = readProgress();
      const challenge = localChallenges.find((item) => item.id === id);

      if (!challenge) {
        const error = new Error(`Desafio não encontrado: ${id}`);
        error.status = 404;
        error.code = "NOT_FOUND";
        throw error;
      }

      return withProgress(challenge, progress);
    },

    async saveProgress({ challengeId, completed }) {
      const progress = readProgress();
      const current = progress[challengeId] ?? {
        completed: false,
        completedAt: null,
        attempts: 0
      };

      const next = {
        completed: current.completed || Boolean(completed),
        completedAt:
          current.completedAt ?? (completed ? new Date().toISOString() : null),
        attempts: current.attempts + 1
      };

      progress[challengeId] = next;
      writeProgress(progress);

      return { challengeId, ...next };
    },

    async listProgress() {
      const progress = readProgress();
      const entries = localChallenges.map((challenge) => ({
        challengeId: challenge.id,
        challengeTitle: challenge.title,
        completed: Boolean(progress[challenge.id]?.completed),
        completedAt: progress[challenge.id]?.completedAt ?? null,
        attempts: progress[challenge.id]?.attempts ?? 0
      }));

      return {
        progress: entries,
        summary: {
          total: localChallenges.length,
          completed: entries.filter((entry) => entry.completed).length
        }
      };
    }
  };
}

export function createApiClient({ getToken }) {
  return appEnv.apiMode === "api"
    ? createHttpClient({ baseUrl: appEnv.apiUrl, getToken })
    : createLocalClient();
}
