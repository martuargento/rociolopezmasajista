ALTER TABLE "opiniones"
  ADD COLUMN "avatar_url" TEXT,
  ADD COLUMN "proveedor_autenticacion" TEXT,
  ADD COLUMN "cuenta_autenticada" BOOLEAN NOT NULL DEFAULT false;

UPDATE "servicios" SET "orden" = 1 WHERE "slug" = 'ritual-profundo';
UPDATE "servicios" SET "orden" = 2 WHERE "slug" = 'pausa-alivio';
