ALTER TABLE "opiniones"
  ADD COLUMN "auth_user_id" UUID,
  ADD COLUMN "terminos_version" TEXT;

CREATE INDEX "opiniones_auth_user_id_idx" ON "opiniones"("auth_user_id");

CREATE TABLE "denuncias_opiniones" (
  "id" SERIAL NOT NULL,
  "opinion_id" INTEGER NOT NULL,
  "reporter_user_id" UUID,
  "reported_user_id" UUID,
  "tipo" TEXT NOT NULL DEFAULT 'content',
  "motivo" TEXT NOT NULL,
  "detalle" TEXT,
  "estado" TEXT NOT NULL DEFAULT 'pending',
  "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "actualizado_en" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "denuncias_opiniones_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "denuncias_opiniones_opinion_id_fkey"
    FOREIGN KEY ("opinion_id") REFERENCES "opiniones"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "denuncias_opiniones_estado_creado_en_idx"
  ON "denuncias_opiniones"("estado", "creado_en");

CREATE TABLE "bloqueos_opinion" (
  "id" SERIAL NOT NULL,
  "bloqueador_user_id" UUID NOT NULL,
  "bloqueado_user_id" UUID,
  "bloqueada_opinion_id" INTEGER,
  "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bloqueos_opinion_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "bloqueos_opinion_bloqueada_opinion_id_fkey"
    FOREIGN KEY ("bloqueada_opinion_id") REFERENCES "opiniones"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "bloqueos_opinion_un_objetivo_check"
    CHECK (("bloqueado_user_id" IS NOT NULL AND "bloqueada_opinion_id" IS NULL)
      OR ("bloqueado_user_id" IS NULL AND "bloqueada_opinion_id" IS NOT NULL))
);

CREATE UNIQUE INDEX "bloqueos_opinion_bloqueador_usuario_key"
  ON "bloqueos_opinion"("bloqueador_user_id", "bloqueado_user_id");

CREATE UNIQUE INDEX "bloqueos_opinion_bloqueador_opinion_key"
  ON "bloqueos_opinion"("bloqueador_user_id", "bloqueada_opinion_id");

CREATE INDEX "bloqueos_opinion_bloqueado_usuario_idx"
  ON "bloqueos_opinion"("bloqueado_user_id");

CREATE INDEX "analiticas_creado_en_idx" ON "analiticas"("creado_en");
