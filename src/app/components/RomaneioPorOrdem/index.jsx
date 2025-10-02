
'use client'

import React, { useEffect, useState } from 'react'
import ContainerRomaneio from './ContainerRomaneio'
import { GetSOInfoAll } from '@/app/servicos/ipass' // ajuste o caminho conforme sua estrutura

export default function RomaneioPorOrdem({ svcOrderNo }) {
  const [dados, setDados] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    async function buscarDados() {
      try {
        const resposta = await GetSOInfoAll(svcOrderNo)
        // A API retorna um único objeto, então colocamos em array para o ContainerRomaneio
        setDados([resposta])
      } catch (err) {
        console.error('Erro ao buscar dados da ordem:', err)
        setErro('Erro ao buscar dados da ordem de serviço.')
      } finally {
        setCarregando(false)
      }
    }

    if (svcOrderNo) {
      buscarDados()
    }
  }, [svcOrderNo])

  if (carregando) {
    return <p className="text-gray-500">Carregando dados do romaneio...</p>
  }

  if (erro) {
    return <p className="text-red-500">{erro}</p>
  }

  return (
    <ContainerRomaneio
      lista={dados}
      cabecalho={{
        auxiliar: '—',
        placaVeiculo: '—',
        data: new Date().toLocaleDateString('pt-BR'),
        retornoAoEstoque: '—'
      }}
    />
  )
}