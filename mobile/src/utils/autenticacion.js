export function obtenerNombreUsuario(usuario) {
  const proveedor = usuario.app_metadata?.provider || usuario.identities?.[0]?.provider
  return usuario.user_metadata?.full_name
    || usuario.user_metadata?.name
    || usuario.user_metadata?.preferred_username
    || usuario.user_metadata?.user_name
    || `Cuenta ${proveedor === 'google' ? 'Google' : 'Facebook'}`
}

export function obtenerNombreProveedor(usuario) {
  const proveedor = usuario?.app_metadata?.provider || usuario?.identities?.[0]?.provider
  return proveedor === 'google' ? 'Google' : proveedor === 'facebook' ? 'Facebook' : 'verificada'
}
