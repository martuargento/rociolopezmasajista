UPDATE "imagenes"
SET "tipo" = CASE "tipo"
  WHEN 'gallery' THEN 'galeria'
  WHEN 'testimonial' THEN 'testimonio'
END
WHERE "tipo" IN ('gallery', 'testimonial');
