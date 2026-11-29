const DIFFICULTY_LABELS = {
  facil: "Fácil",
  medio: "Médio",
  dificil: "Difícil"
};

export function renderChallengeList(container, { challenges, activeId, onSelect }) {
  container.replaceChildren();

  for (const challenge of challenges) {
    const card = document.createElement("article");
    card.className = "challenge-card";
    card.dataset.challengeId = challenge.id;

    if (challenge.id === activeId) {
      card.classList.add("challenge-card--active");
    }

    if (challenge.completed) {
      card.classList.add("challenge-card--completed");
    }

    const heading = document.createElement("h3");
    heading.className = "challenge-card__title";
    heading.textContent = challenge.title;

    const meta = document.createElement("p");
    meta.className = "challenge-card__meta";
    meta.textContent =
      `${DIFFICULTY_LABELS[challenge.difficulty] ?? challenge.difficulty}` +
      ` · ${challenge.width} × ${challenge.height}`;

    const description = document.createElement("p");
    description.className = "challenge-card__description";
    description.textContent = challenge.description;

    const badge = document.createElement("span");
    badge.className = challenge.completed
      ? "challenge-card__badge challenge-card__badge--done"
      : "challenge-card__badge challenge-card__badge--pending";
    badge.textContent = challenge.completed ? "Concluído" : "Pendente";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button--primary challenge-card__button";
    button.dataset.challengeId = challenge.id;
    button.textContent = challenge.completed ? "Jogar novamente" : "Jogar";
    button.addEventListener("click", () => onSelect(challenge.id));

    card.append(heading, meta, description, badge, button);
    container.appendChild(card);
  }
}
