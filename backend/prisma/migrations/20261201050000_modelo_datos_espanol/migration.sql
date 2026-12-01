ALTER TABLE "resenas" RENAME TO "opiniones";

ALTER TABLE "administradores" RENAME COLUMN "username" TO "usuario";
ALTER TABLE "administradores" RENAME COLUMN "passwordHash" TO "contrasena_hash";
ALTER TABLE "administradores" RENAME COLUMN "createdAt" TO "creado_en";
ALTER TABLE "administradores" RENAME COLUMN "updatedAt" TO "actualizado_en";

ALTER TABLE "servicios" RENAME COLUMN "name" TO "nombre";
ALTER TABLE "servicios" RENAME COLUMN "durationMinutes" TO "duracion_minutos";
ALTER TABLE "servicios" RENAME COLUMN "description" TO "descripcion";
ALTER TABLE "servicios" RENAME COLUMN "priceArs" TO "precio_ars";
ALTER TABLE "servicios" RENAME COLUMN "active" TO "activo";
ALTER TABLE "servicios" RENAME COLUMN "sortOrder" TO "orden";
ALTER TABLE "servicios" RENAME COLUMN "createdAt" TO "creado_en";
ALTER TABLE "servicios" RENAME COLUMN "updatedAt" TO "actualizado_en";

ALTER TABLE "opiniones" RENAME COLUMN "displayName" TO "nombre_visible";
ALTER TABLE "opiniones" RENAME COLUMN "rating" TO "calificacion";
ALTER TABLE "opiniones" RENAME COLUMN "comment" TO "comentario";
ALTER TABLE "opiniones" RENAME COLUMN "hidden" TO "oculta";
ALTER TABLE "opiniones" RENAME COLUMN "createdAt" TO "creado_en";
ALTER TABLE "opiniones" RENAME COLUMN "updatedAt" TO "actualizado_en";

ALTER TABLE "galeria" RENAME COLUMN "type" TO "tipo";
ALTER TABLE "galeria" RENAME COLUMN "category" TO "categoria";
ALTER TABLE "galeria" RENAME COLUMN "caption" TO "descripcion";
ALTER TABLE "galeria" RENAME COLUMN "source" TO "origen";
ALTER TABLE "galeria" RENAME COLUMN "imageUrl" TO "url_imagen";
ALTER TABLE "galeria" RENAME COLUMN "storageKey" TO "clave_almacenamiento";
ALTER TABLE "galeria" RENAME COLUMN "sortOrder" TO "orden";
ALTER TABLE "galeria" RENAME COLUMN "createdAt" TO "creado_en";
ALTER TABLE "galeria" RENAME COLUMN "updatedAt" TO "actualizado_en";

ALTER TABLE "eventos_analiticos" RENAME COLUMN "name" TO "nombre";
ALTER TABLE "eventos_analiticos" RENAME COLUMN "dayKey" TO "fecha";
ALTER TABLE "eventos_analiticos" RENAME COLUMN "createdAt" TO "creado_en";

ALTER TABLE "administradores" RENAME CONSTRAINT "AdminUser_pkey" TO "administradores_pkey";
ALTER TABLE "servicios" RENAME CONSTRAINT "Service_pkey" TO "servicios_pkey";
ALTER TABLE "opiniones" RENAME CONSTRAINT "Review_pkey" TO "opiniones_pkey";
ALTER TABLE "galeria" RENAME CONSTRAINT "ContentItem_pkey" TO "galeria_pkey";
ALTER TABLE "eventos_analiticos" RENAME CONSTRAINT "AnalyticsEvent_pkey" TO "eventos_analiticos_pkey";

ALTER INDEX "AdminUser_username_key" RENAME TO "administradores_usuario_key";
ALTER INDEX "Service_slug_key" RENAME TO "servicios_slug_key";
ALTER INDEX "Review_hidden_createdAt_idx" RENAME TO "opiniones_oculta_creado_en_idx";
ALTER INDEX "ContentItem_type_visible_sortOrder_idx" RENAME TO "galeria_tipo_visible_orden_idx";
ALTER INDEX "AnalyticsEvent_dayKey_name_idx" RENAME TO "eventos_analiticos_fecha_nombre_idx";
