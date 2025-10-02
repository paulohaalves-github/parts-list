// app/components/Header.tsx
'use client'

import Link from 'next/link'

export default function Header() {
  return (
    <header className="w-full bg-black text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/" className="text-2xl font-bold">
          Parts List
        </Link>
        <nav className="space-x-6 text-sm font-medium">
          <Link href="/" className="hover:underline">
            Início
          </Link>
          <Link href="/pages/separar-pecas" className="hover:underline">
            Separação de peças
          </Link>
          <Link href="/pages/liberar-pecas" className="hover:underline">
            Liberação de peças
          </Link>
          <Link href="/pages/devolver-pecas" className="hover:underline">
            Devolução de peças
          </Link>
        </nav>
      </div>
    </header>
  );
}
