import { pathToFileURL } from "node:url";
import { pool } from "./pool.js";

const DEFAULT_COMMANDS = [
  { name: "frente()", description: "Uma célula para cima." },
  { name: "tras()", description: "Uma célula para baixo." },
  { name: "direita()", description: "Uma célula para a direita." },
  { name: "esquerda()", description: "Uma célula para a esquerda." }
];

export const SEED_CHALLENGES = [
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
    commands: DEFAULT_COMMANDS,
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
    commands: DEFAULT_COMMANDS,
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
    commands: DEFAULT_COMMANDS,
    initialCode: ["inicio", "    frente()", "fim"].join("\n")
  }
];

export async function seedChallenges(challenges = SEED_CHALLENGES, db = pool) {
  for (const challenge of challenges) {
    await db.query(
      `INSERT INTO desafios
         (id, titulo, descricao, dificuldade, largura, altura,
          inicio_x, inicio_y, objetivo_x, objetivo_y,
          obstaculos, comandos, codigo_inicial)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       ON CONFLICT (id) DO UPDATE SET
         titulo = EXCLUDED.titulo,
         descricao = EXCLUDED.descricao,
         dificuldade = EXCLUDED.dificuldade,
         largura = EXCLUDED.largura,
         altura = EXCLUDED.altura,
         inicio_x = EXCLUDED.inicio_x,
         inicio_y = EXCLUDED.inicio_y,
         objetivo_x = EXCLUDED.objetivo_x,
         objetivo_y = EXCLUDED.objetivo_y,
         obstaculos = EXCLUDED.obstaculos,
         comandos = EXCLUDED.comandos,
         codigo_inicial = EXCLUDED.codigo_inicial,
         atualizado_em = now()`,
      [
        challenge.id,
        challenge.title,
        challenge.description,
        challenge.difficulty ?? "facil",
        challenge.width,
        challenge.height,
        challenge.start.x,
        challenge.start.y,
        challenge.goal.x,
        challenge.goal.y,
        JSON.stringify(challenge.obstacles ?? []),
        JSON.stringify(challenge.commands ?? DEFAULT_COMMANDS),
        challenge.initialCode ?? "inicio\n    frente()\nfim"
      ]
    );
  }

  console.log(`Seed concluído: ${challenges.length} desafio(s) sincronizado(s).`);
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  try {
    await seedChallenges();
  } catch (error) {
    console.error("Falha ao executar o seed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
