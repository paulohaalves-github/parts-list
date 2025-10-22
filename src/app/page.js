'use client'

import { useState } from 'react'
import FiltroComBusca from './components/FiltrosPaginaPrincipal'
import ContainerRomaneio from './components/ContainerRomaneio'
import ProtectedRoute from './components/ProtectedRoute'

export default function Home() {
  //const [listaDeOs, setListaDeOs] = useState([])
  const [ordensDeServico, setOrdensDeServico] = useState([])

  return (
    <ProtectedRoute allowedRoles={['administrativo','estoque','superadmin']}>
        <div className="p-6 space-y-6 min-h-screen bg-gray-50">
            <FiltroComBusca onResultado={setOrdensDeServico} lista={ordensDeServico}/>
            <ContainerRomaneio lista={ordensDeServico} />
        </div>
    </ProtectedRoute>

  )
}