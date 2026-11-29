CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  foto_url TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS desafios (
  id TEXT PRIMARY KEY,
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  dificuldade TEXT NOT NULL DEFAULT 'facil',
  largura INTEGER NOT NULL,
  altura INTEGER NOT NULL,
  inicio_x INTEGER NOT NULL,
  inicio_y INTEGER NOT NULL,
  objetivo_x INTEGER NOT NULL,
  objetivo_y INTEGER NOT NULL,
  obstaculos JSONB NOT NULL DEFAULT '[]'::jsonb,
  comandos JSONB NOT NULL DEFAULT '[]'::jsonb,
  codigo_inicial TEXT NOT NULL DEFAULT 'inicio/fim',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT desafios_largura_valida CHECK (largura > 0 AND largura <= 30),
  CONSTRAINT desafios_altura_valida CHECK (altura > 0 AND altura <= 30),
  CONSTRAINT desafios_inicio_dentro CHECK (
    inicio_x >= 0 AND inicio_x < largura AND inicio_y >= 0 AND inicio_y < altura
  ),
  CONSTRAINT desafios_objetivo_dentro CHECK (
    objetivo_x >= 0 AND objetivo_x < largura AND objetivo_y >= 0 AND objetivo_y < altura
  ),
  CONSTRAINT desafios_dificuldade_valida CHECK (
    dificuldade IN ('facil', 'medio', 'dificil')
  )
);

CREATE TABLE IF NOT EXISTS progresso (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  desafio_id TEXT NOT NULL REFERENCES desafios(id) ON DELETE CASCADE,
  concluido BOOLEAN NOT NULL DEFAULT false,
  concluido_em TIMESTAMPTZ,
  tentativas INTEGER NOT NULL DEFAULT 0,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT progresso_unico_por_usuario_desafio UNIQUE (usuario_id, desafio_id)
);

CREATE INDEX IF NOT EXISTS progresso_usuario_idx ON progresso (usuario_id);
CREATE INDEX IF NOT EXISTS desafios_criado_em_idx ON desafios (criado_em);
