

export function getRoleRedirectPath(role: string): string {
  switch (role?.trim().toLowerCase()) {
    case 'mteja':
      return '/mteja'

    case 'muuzaji':
    case 'mhazini':
      return '/muuzaji'

    case 'mmiliki':
      return '/mmiliki'

    case 'admin':
      return '/admin'

    default:
      return '/'
  }
}