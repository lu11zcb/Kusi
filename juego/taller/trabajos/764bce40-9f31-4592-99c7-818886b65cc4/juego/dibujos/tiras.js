export function prepararTira(escena, clave, lado = 768) {
  if (!escena.textures.exists(clave)) return false
  const textura = escena.textures.get(clave)
  const fuente = textura.getSourceImage()
  if (fuente.width !== 3 * lado || fuente.height !== lado) return false
  for (let i = 0; i < 3; i++) {
    if (!textura.has(String(i))) textura.add(String(i), 0, i * lado, 0, lado, lado)
  }
  return true
}
