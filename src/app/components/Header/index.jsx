// app/components/Header.tsx
'use client'
import dynamic from 'next/dynamic'

// Importar o header dinamicamente para evitar problemas de SSR
const DynamicHeader = dynamic(() => import('./DynamicHeader'), {
  ssr: false,
  loading: () => (
    <header className="w-full bg-black text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="text-2xl font-bold">Parts List</div>
        <nav className="space-x-6 text-sm font-medium">
          <div className="hover:underline">Início</div>
        </nav>
      </div>
    </header>
  )
})

export default function Header() {
  return <DynamicHeader />
}
