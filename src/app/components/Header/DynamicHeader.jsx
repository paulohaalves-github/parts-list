// app/components/Header/DynamicHeader.jsx
'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { getMenusForRole } from '@/app/utils/permissions'

export default function DynamicHeader() {
  const { user, loading, logout } = useAuth()
  const [activeDropdown, setActiveDropdown] = useState(null)
  
  // Debug: log para verificar o estado
  console.log('DynamicHeader - loading:', loading, 'user:', user)
  
  // Se ainda está carregando, mostrar loading
  if (loading) {
    return (
      <header className="w-full bg-black text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold">
            Parts List
          </Link>
          <nav className="space-x-6 text-sm font-medium">
            <span className="text-gray-400">Carregando...</span>
          </nav>
        </div>
      </header>
    )
  }
  
  // Se não há usuário logado, mostrar menu básico
  if (!user) {
    return (
      <header className="w-full bg-black text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold">
            Parts List
          </Link>
          <nav className="space-x-6 text-sm font-medium">
            <Link href="/login" className="hover:underline">
              Login
            </Link>
          </nav>
        </div>
      </header>
    )
  }
  
  const userRole = user?.role || null
  const allowedMenus = getMenusForRole(userRole)

  // Debug: log para verificar menus
  console.log('DynamicHeader - userRole:', userRole, 'allowedMenus:', allowedMenus)

  const handleLogout = () => {
    logout()
    window.location.href = '/login'
  }

  // Organizar menus por seções com dropdowns
  const getGroupedMenus = (userRole) => {
    const sections = {
      administrativo: {
        'Administrativo': [
          { href: '/', label: 'Início' },
          { href: '/romaneio', label: 'Romaneio' }
        ]
      },
      estoque: {
        'Estoque': [
          { href: '/pages/separar-pecas', label: 'Separação de peças' },
          { href: '/pages/liberar-pecas', label: 'Liberação de peças' },
          { href: '/pages/devolver-pecas', label: 'Devolução de peças' }
        ]
      },
      superadmin: {
        'Administrativo': [
          { href: '/', label: 'Início' },
          { href: '/romaneio', label: 'Romaneio' }
        ],
        'Estoque': [
          { href: '/pages/separar-pecas', label: 'Separação de peças' },
          { href: '/pages/liberar-pecas', label: 'Liberação de peças' },
          { href: '/pages/devolver-pecas', label: 'Devolução de peças' }
        ],
        'Administração': [
          { href: '/admin/tecnicos', label: 'Técnicos' },
          { href: '/pages/users', label: 'Usuários' }
        ]
      }
    }

    return sections[userRole] || {}
  }

  const groupedMenus = getGroupedMenus(userRole)

  return (
    <header className="w-full bg-gradient-to-r from-gray-900 to-black text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-white hover:text-blue-300 transition-colors">
            Parts List
          </Link>
          
          <div className="flex items-center space-x-6">
            <nav className="flex items-center space-x-6">
              {Object.entries(groupedMenus).map(([sectionName, menus]) => (
                <div key={sectionName} className="relative">
                  <button
                    className="flex items-center space-x-1 px-4 py-2 text-sm font-medium text-gray-300 hover:text-white hover:bg-gray-800 rounded-md transition-all duration-200"
                    onMouseEnter={() => setActiveDropdown(sectionName)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <span>{sectionName}</span>
                    <svg 
                      className={`w-4 h-4 transition-transform duration-200 ${activeDropdown === sectionName ? 'rotate-180' : ''}`}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {activeDropdown === sectionName && (
                    <div 
                      className="absolute top-full left-0 mt-1 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50"
                      onMouseEnter={() => setActiveDropdown(sectionName)}
                      onMouseLeave={() => setActiveDropdown(null)}
                    >
                      {menus.map((menu) => (
                        <Link
                          key={menu.href}
                          href={menu.href}
                          className="block px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                        >
                          {menu.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </nav>
            
            {/* Informações do usuário e botão de logout */}
            <div className="flex items-center space-x-4 pl-4 border-l border-gray-600">
              <div className="text-sm">
                <span className="text-gray-300">Usuário:</span>
                <span className="ml-1 font-medium">{user?.email}</span>
              </div>
              <div className="text-xs text-gray-400">
                <span className="bg-gray-700 px-2 py-1 rounded">
                  {user?.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm font-medium transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

