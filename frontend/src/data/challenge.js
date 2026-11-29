export const challenges = [
  {
    id: "introducao-01",
    title: "Primeiros movimentos",
    description:
      "Leve o robô do início até a bandeira. Cada comando move o personagem uma célula.",
    difficulty: "facil",
    width: 7,
    height: 5,
    start: { x: 0, y: 4 },
    goal: { x: 4, y: 1 },
    obstacles: [
      { x: 1, y: 0 },
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 5, y: 3 }
    ],
    commands: [
      { name: "frente()", description: "Uma célula para cima." },
      { name: "tras()", description: "Uma célula para baixo." },
      { name: "direita()", description: "Uma célula para a direita." },
      { name: "esquerda()", description: "Uma célula para a esquerda." }
    ],
    initialCode: [
      "inicio",
      "    frente()",
      "    frente()",
      "    frente()",
      "    direita()",
      "    direita()",
      "    direita()",
      "    direita()",
      "fim"
    ].join("\n")
  },
  {
    id: "desvio-01",
    title: "Desvio de obstáculos",
    description:
      "Contorne a escada de blocos e alcance a bandeira no canto superior direito.",
    difficulty: "medio",
    width: 7,
    height: 5,
    start: { x: 0, y: 4 },
    goal: { x: 6, y: 0 },
    obstacles: [
      { x: 2, y: 4 },
      { x: 3, y: 3 },
      { x: 4, y: 2 },
      { x: 5, y: 1 }
    ],
    commands: [
      { name: "frente()", description: "Uma célula para cima." },
      { name: "tras()", description: "Uma célula para baixo." },
      { name: "direita()", description: "Uma célula para a direita." },
      { name: "esquerda()", description: "Uma célula para a esquerda." }
    ],
    initialCode: ["inicio", "    frente()", "fim"].join("\n")
  },
  {
    id: "corredor-01",
    title: "Corredor estreito",
    description:
      "Atravesse o labirinto: existe apenas uma passagem até a bandeira e " +
      "todos os outros caminhos terminam em becos sem saída.",
    difficulty: "dificil",
    width: 9,
    height: 7,
    start: { x: 0, y: 6 },
    goal: { x: 8, y: 0 },
    obstacles: [
      { x: 1, y: 0 },
      { x: 1, y: 1 }, { x: 3, y: 1 }, { x: 5, y: 1 }, { x: 6, y: 1 }, { x: 7, y: 1 },
      { x: 1, y: 2 }, { x: 3, y: 2 }, { x: 5, y: 2 },
      { x: 1, y: 3 }, { x: 3, y: 3 }, { x: 5, y: 3 }, { x: 6, y: 3 }, { x: 7, y: 3 },
      { x: 1, y: 4 }, { x: 3, y: 4 }, { x: 7, y: 4 },
      { x: 1, y: 5 }, { x: 2, y: 5 }, { x: 3, y: 5 }, { x: 4, y: 5 },
      { x: 5, y: 5 }, { x: 7, y: 5 },
      { x: 7, y: 6 }
    ],
    commands: [
      { name: "frente()", description: "Uma célula para cima." },
      { name: "tras()", description: "Uma célula para baixo." },
      { name: "direita()", description: "Uma célula para a direita." },
      { name: "esquerda()", description: "Uma célula para a esquerda." }
    ],
    initialCode: ["inicio", "    frente()", "fim"].join("\n")
  }
];

export const challenge = challenges[0];
