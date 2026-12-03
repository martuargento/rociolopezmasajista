const multer = require('multer')

const subidaImagenes = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    const tiposAdmitidos = ['image/jpeg', 'image/png', 'image/webp']
    if (!tiposAdmitidos.includes(file.mimetype)) {
      callback(Object.assign(new Error('Usá una imagen JPG, PNG o WebP.'), { statusCode: 415 }))
      return
    }
    callback(null, true)
  },
})

function coincideFirmaImagen(buffer, tipoMime) {
  if (tipoMime === 'image/jpeg') {
    return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (tipoMime === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  }
  if (tipoMime === 'image/webp') {
    return buffer.toString('ascii', 0, 4) === 'RIFF'
      && buffer.toString('ascii', 8, 12) === 'WEBP'
  }
  return false
}

module.exports = { coincideFirmaImagen, subidaImagenes }
