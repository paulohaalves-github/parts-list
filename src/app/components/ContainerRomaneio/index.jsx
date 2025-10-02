'use client'

import React, { useEffect, useState } from 'react'
import { GetSOInfoAll } from '@/app/servicos/ipass'

export default function ContainerRomaneio({ lista }) {
  const [todasAsPartes, setTodasAsPartes] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [edits, setEdits] = useState({})
  const listaParaExibir = lista || []

  /* ───────────────────────────────────────────
     1. Carrega as peças para cada SvcOrderNo
  ──────────────────────────────────────────── */
  useEffect(() => {
    if (listaParaExibir.length === 0) return

    const carregarPartes = async () => {
      setCarregando(true)
      const listaUnificada = []

      for (const item of listaParaExibir) {
        const svcOrderNo = item.SvcOrderNo

        try {
          const retornoDaApi  = await GetSOInfoAll(svcOrderNo)
          const EtPartsInfo   = retornoDaApi.EtPartsInfo
          const EsHeaderInfo  = retornoDaApi.Return.EsHeaderInfo
          const EsScheInfo    = retornoDaApi.Return.EsScheInfo

          listaUnificada.push({
            SvcOrderNo: svcOrderNo,
            EtPartsInfo: EtPartsInfo?.results || [],
            EsHeaderInfo,
            EsScheInfo,
          })
        } catch (e) {
          console.error(`Falha em ${svcOrderNo}`, e)
        }
      }

      setTodasAsPartes(listaUnificada)
      setCarregando(false)
    }

    carregarPartes()
  }, [listaParaExibir])

  /* ───────────────────────────────────────────
     2. Edição in-line do técnico
  ──────────────────────────────────────────── */
  const handleChangeTecnico = (index, novoNome) => {
    setEdits({ ...edits, [index]: novoNome })
  }

  const handleSalvarTecnico = (index) => {
    const novoNome = edits[index]
    if (!novoNome) return

    setTodasAsPartes((prev) => {
      const novaLista = [...prev]
      const linha     = novaLista[index]

      if (!linha.EsScheInfo) linha.EsScheInfo = {}
      linha.EsScheInfo.EngineerName = novoNome

      return novaLista
    })

    setEdits((prev) => {
      const novo = { ...prev }
      delete novo[index]
      return novo
    })
  }

  /* ───────────────────────────────────────────
     3. Salvar romaneio (evita duplicidade)
  ──────────────────────────────────────────── */
const salvarRomaneio = async () => {
  try {
    // 1. Criar um Map para eliminar duplicados por SvcOrderNo
    const partesUnicas = new Map()

    todasAsPartes.forEach((item) => {
      // Garante que o primeiro SvcOrderNo encontrado será mantido
      if (!partesUnicas.has(item.SvcOrderNo)) {
        partesUnicas.set(item.SvcOrderNo, item)
      }
    })

    // 2. Converter de volta para array
    const listaFinal = Array.from(partesUnicas.values())

    const totalEnviar = listaFinal.length
    const totalOriginal = todasAsPartes.length
    const duplicados = totalOriginal - totalEnviar

    // 3. Enviar somente os únicos
    const resposta = await fetch('/api/parts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(listaFinal),
    })

    const resultado = await resposta.json()

    if (resposta.ok) {
      const inseridos = resultado.inseridos || 0
      const jaExistiam = totalEnviar - inseridos

      alert(
        `✔️ ${inseridos} novas OS foram gravadas.\n` +
        (jaExistiam > 0
          ? `⚠️ ${jaExistiam} OS já existiam no banco e foram ignoradas.\n`
          : '') +
        (duplicados > 0
          ? `🧹 ${duplicados} duplicatas foram removidas antes do envio.`
          : '')
      )
    } else {
      alert('Erro ao salvar: ' + resultado.erro)
    }
  } catch (erro) {
    console.error('Erro ao salvar romaneio:', erro)
    alert('Erro ao se comunicar com o servidor.')
  }
}

  /* ───────────────────────────────────────────
     4. Agrupa por Engenheiro para renderização
  ──────────────────────────────────────────── */
  const agrupadoPorEngenheiro = todasAsPartes.reduce((acc, linha, idx) => {
    const nome = linha.EsScheInfo?.EngineerName || 'Engenheiro Desconhecido'
    if (!acc[nome]) acc[nome] = []
    acc[nome].push({ ...linha, _index: idx })
    return acc
  }, {})

  if (listaParaExibir.length === 0) {
    return (
      <div className="p-4 bg-white shadow rounded-lg">
        <p className="text-center text-gray-500">
          Nenhum resultado encontrado para o romaneio.
        </p>
      </div>
    )
  }

  /* ───────────────────────────────────────────
     5. JSX
  ──────────────────────────────────────────── */
  return (
    <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-100 space-y-6">
      <h2 className="text-lg font-semibold text-center">
        Relatório Geral de Peças (com edição de técnico)
      </h2>

      {carregando ? (
        <div className="w-full bg-gray-200 rounded-lg h-4 overflow-hidden">
          <div className="bg-blue-600 h-4 animate-pulse w-full rounded-lg" />
        </div>
      ) : (
        Object.entries(agrupadoPorEngenheiro).map(([tecnico, linhas]) => (
          <div key={tecnico} className="border border-gray-200 p-6 bg-gray-50 rounded-xl shadow-sm">
            <h3 className="text-md font-bold mb-3 text-blue-700">
              Engenheiro: {tecnico}
            </h3>

            <table className="min-w-full table-auto border border-gray-300 mb-4 rounded-lg overflow-hidden">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-3 py-1 border">SvcOrderNo</th>
                  <th className="px-3 py-1 border">AscJobNo</th>
                  <th className="px-3 py-1 border">PartCode</th>
                  <th className="px-3 py-1 border">PartDesc</th>
                  <th className="px-3 py-1 border">WtyType</th>
                  <th className="px-3 py-1 border">Técnico</th>
                  <th className="px-3 py-1 border">Ação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((linha) =>
                  linha.EtPartsInfo && linha.EtPartsInfo.length > 0 ? (
                    linha.EtPartsInfo.map((part, j) => (
                      <tr key={`${linha._index}-${j}`} className="text-center hover:bg-white">
                        <td className="px-2 py-1 border">{linha.SvcOrderNo}</td>
                        <td className="px-2 py-1 border">
                          {linha.EsHeaderInfo?.AscJobNo || 'null'}
                        </td>
                        <td className="px-2 py-1 border">{part.PartCode}</td>
                        <td className="px-2 py-1 border">{part.PartDesc}</td>
                        <td className="px-2 py-1 border">{part.WtyType}</td>
                        <td className="px-2 py-1 border">
                          <input
                            type="text"
                            value={edits[linha._index] ?? linha.EsScheInfo?.EngineerName ?? ''}
                            onChange={(e) =>
                              handleChangeTecnico(linha._index, e.target.value)
                            }
                            className="border border-gray-300 px-2 py-1 text-sm rounded-lg w-full focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
                          />
                        </td>
                        <td className="px-2 py-1 border">
                          <button
                            onClick={() => handleSalvarTecnico(linha._index)}
                            className="bg-blue-600 text-white px-2 py-1 rounded-lg text-sm hover:bg-blue-700 transition-colors shadow-sm"
                          >
                            Salvar
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr key={`vazio-${linha._index}`} className="text-center text-gray-500">
                      <td className="border px-2 py-1">{linha.SvcOrderNo}</td>
                      <td className="border px-2 py-1">
                        {linha.EsHeaderInfo?.AscJobNo || 'null'}
                      </td>
                      <td className="border px-2 py-1">null</td>
                      <td className="border px-2 py-1">Nenhuma inserida da OS</td>
                      <td className="border px-2 py-1">null</td>
                      <td className="border px-2 py-1">
                        <input
                          type="text"
                          value={edits[linha._index] ?? linha.EsScheInfo?.EngineerName ?? ''}
                          onChange={(e) =>
                            handleChangeTecnico(linha._index, e.target.value)
                          }
                          className="border px-2 py-1 text-sm rounded w-full"
                        />
                      </td>
                      <td className="border px-2 py-1">
                        <button
                          onClick={() => handleSalvarTecnico(linha._index)}
                          className="bg-blue-600 text-white px-2 py-1 rounded-lg text-sm hover:bg-blue-700 transition-colors shadow-sm"
                        >
                          Salvar
                        </button>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        ))
      )}

      <div className="text-center mt-6">
        <button
          onClick={salvarRomaneio}
          className="bg-green-600 text-white px-6 py-2 rounded-lg shadow-sm hover:bg-green-700 transition-colors"
        >
          SALVAR ROMANEIO
        </button>
      </div>
    </div>
  )
}