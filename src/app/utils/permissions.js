// src/app/utils/permissions.js
// Sistema de permissões baseado em roles

// Definir permissões para cada role
export const ROLE_PERMISSIONS = {
  administrativo: [
    '/',                    // Início
    '/dashboard',           // Dashboard
    '/romaneio'             // Romaneio
  ],
  estoque: [
    '/pages/liberar-pecas', // Liberação de peças
    '/pages/devolver-pecas', // Devolução de peças
    '/pages/separar-pecas'  // Separação de peças
  ],
  superadmin: [
    '/',                    // Início
    '/dashboard',           // Dashboard
    '/romaneio',            // Romaneio
    '/pages/liberar-pecas', // Liberação de peças
    '/pages/devolver-pecas', // Devolução de peças
    '/pages/separar-pecas', // Separação de peças
    '/admin/tecnicos',      // Admin Técnicos
    '/pages/users'          // Usuários
  ]
}

// Função para verificar se um usuário tem permissão para acessar uma rota
export function hasPermission(userRole, route) {
  if (!userRole || !ROLE_PERMISSIONS[userRole]) {
    return false
  }
  
  return ROLE_PERMISSIONS[userRole].includes(route)
}

// Função para obter todas as rotas permitidas para um role
export function getAllowedRoutes(userRole) {
  if (!userRole || !ROLE_PERMISSIONS[userRole]) {
    return []
  }
  
  return ROLE_PERMISSIONS[userRole]
}

// Função para obter menus baseados no role
export function getMenusForRole(userRole) {
  const menus = [
    { href: '/', label: 'Início' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/romaneio', label: 'Romaneio' },
    { href: '/pages/separar-pecas', label: 'Separação de peças' },
    { href: '/pages/liberar-pecas', label: 'Liberação de peças' },
    { href: '/pages/devolver-pecas', label: 'Devolução de peças' },
    { href: '/admin/tecnicos', label: 'Admin Técnicos' },
    { href: '/pages/users', label: 'Usuários' }
  ]

  console.log('getMenusForRole - userRole:', userRole)
  console.log('getMenusForRole - ROLE_PERMISSIONS:', ROLE_PERMISSIONS)
  
  if (!userRole || !ROLE_PERMISSIONS[userRole]) {
    console.log('getMenusForRole - retornando array vazio')
    return []
  }

  const allowedRoutes = ROLE_PERMISSIONS[userRole]
  console.log('getMenusForRole - allowedRoutes:', allowedRoutes)
  
  const filteredMenus = menus.filter(menu => allowedRoutes.includes(menu.href))
  console.log('getMenusForRole - filteredMenus:', filteredMenus)
  
  return filteredMenus
}

// Função para verificar se um role pode acessar uma funcionalidade específica
export function canAccess(userRole, functionality) {
  const permissions = {
    administrativo: ['dashboard', 'romaneio'],
    estoque: ['separar-pecas', 'liberar-pecas', 'devolver-pecas'],
    superadmin: ['dashboard', 'romaneio', 'separar-pecas', 'liberar-pecas', 'devolver-pecas', 'admin-tecnicos', 'users']
  }

  if (!userRole || !permissions[userRole]) {
    return false
  }

  return permissions[userRole].includes(functionality)
}











