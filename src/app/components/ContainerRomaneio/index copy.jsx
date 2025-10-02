'use client'

import React, { useState } from 'react'
import DataTable from '../DataTable'

export default function ContainerRomaneio({
  lista,
  cabecalho = {} // Permite injetar dados como { auxiliar, placaVeiculo, data, retornoAoEstoque }
}) {
  const [ResponseGetSOInfoAll, setResponseGetSOInfoAll] = useState([])

  const listaParaExibir = lista || []

  const colunasParaRomaneio = [
    'SvcOrderNo',
    'AscJobNo',
    'ReqDate',
    'Model',
    'WarrantyType',
    'CustName',
    'CustCity',
    'ScheduleDate',
    'EngineerName',
    'Remark'
  ]

  if (listaParaExibir.length === 0) {
    return (
      <div className="p-4 bg-white shadow rounded-lg">
        <p className="text-center text-gray-500">Nenhum resultado encontrado para o romaneio.</p>
      </div>
    )
  }

  const dadosAgrupados = listaParaExibir.reduce((acc, item) => {
    const nome = item.EngineerName?.trim() || '[Sem Engenheiro]'
    if (!acc[nome]) acc[nome] = []
    acc[nome].push(item)
    return acc
  }, {})

  return (
    <div className="p-4 bg-white shadow rounded-lg space-y-4">
      {Object.entries(dadosAgrupados).map(([engineer, dados]) => (
        <div key={engineer} className="border border-gray-300 p-4 rounded-md shadow">
          {/* Cabeçalho dinâmico do romaneio */}
          <div className="bg-gray-100 p-4 rounded-md border border-gray-200">
            <h2 className="text-xl font-bold text-gray-800 mb-3 text-center uppercase">
              Técnico {engineer} / Auxiliar {cabecalho.auxiliar || '—'} / Placa do Veículo {cabecalho.placaVeiculo || '—'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-700">
              {cabecalho.data && (
                <p><strong>Data:</strong> {cabecalho.data}</p>
              )}
              {cabecalho.retornoAoEstoque && (
                <p><strong>Retorno ao Estoque:</strong> {cabecalho.retornoAoEstoque}</p>
              )}
            </div>
          </div>

          {/* Tabela com os dados agrupados por técnico */}
          <DataTable
            data={{ EtSvcInfo: { results: dados } }}
            columnsToShow={colunasParaRomaneio}
          />
        </div>
      ))}
    </div>
  )
}