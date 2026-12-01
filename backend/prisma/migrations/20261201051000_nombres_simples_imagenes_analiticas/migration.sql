ALTER TABLE "galeria" RENAME TO "imagenes";
ALTER TABLE "eventos_analiticos" RENAME TO "analiticas";

ALTER TABLE "imagenes" RENAME CONSTRAINT "galeria_pkey" TO "imagenes_pkey";
ALTER TABLE "analiticas" RENAME CONSTRAINT "eventos_analiticos_pkey" TO "analiticas_pkey";

ALTER INDEX "galeria_tipo_visible_orden_idx" RENAME TO "imagenes_tipo_visible_orden_idx";
ALTER INDEX "eventos_analiticos_fecha_nombre_idx" RENAME TO "analiticas_fecha_nombre_idx";
