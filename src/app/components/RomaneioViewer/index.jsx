'use client'
import React, { useEffect, useState } from 'react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

export default function RomaneioViewer() {
  const [romaneio, setRomaneio] = useState([])
  const [editando, setEditando] = useState({})
  const [carregando, setCarregando] = useState(true)
  const [dataConsulta, setDataConsulta] = useState(() => {
    const hoje = new Date()
    return hoje.toISOString().split('T')[0]
  })
  const [filtroTecnico, setFiltroTecnico] = useState('')
  const [filtroPartCode, setFiltroPartCode] = useState('')
  const [filtroSvcOrder, setFiltroSvcOrder] = useState('')

  // Função para formatar data para DD/MM/AA
  const formatarData = (data) => {
    if (!data) return '-'
    
    try {
      // Se a data já está no formato YYYY-MM-DD (string), converter para DD/MM/AA
      if (typeof data === 'string' && data.includes('-') && !data.includes('T')) {
        const [ano, mes, dia] = data.split('-')
        return `${dia}/${mes}/${ano.slice(-2)}`
      }
      
      // Se é um objeto Date ou string ISO, converter
      const dataObj = new Date(data)
      if (isNaN(dataObj.getTime())) {
        return '-'
      }
      
      const dia = String(dataObj.getDate()).padStart(2, '0')
      const mes = String(dataObj.getMonth() + 1).padStart(2, '0')
      const ano = String(dataObj.getFullYear()).slice(-2)
      
      return `${dia}/${mes}/${ano}`
    } catch (error) {
      console.error('❌ Erro ao formatar data:', error, 'Data original:', data)
      return '-'
    }
  }

  useEffect(() => {
    const carregarDados = async () => {
      setCarregando(true)
      try {
        const res = await fetch(`/api/parts?data=${dataConsulta}`)
        if (!res.ok) throw new Error('Falha ao carregar dados')
        const dados = await res.json()
        
        console.log('📊 Dados carregados do romaneio:', dados)
        console.log('📋 Estrutura do primeiro item:', dados[0])
        if (dados[0]?.EtPartsInfo) {
          console.log('🔧 EtPartsInfo do primeiro item:', dados[0].EtPartsInfo)
        }
        
        setRomaneio(dados)
      } catch (err) {
        console.error('Erro ao carregar romaneio:', err)
        toast.error('Erro ao carregar dados do romaneio')
      } finally {
        setCarregando(false)
      }
    }

    carregarDados()
  }, [dataConsulta])

  const editarCampo = async (id, campo, valor, index) => {
    try {
      console.log('🎨 Editando campo:', { id, campo, valor, index })
      
      const itemOriginal = romaneio.find((item) => item._id === id)
      if (!itemOriginal) {
        console.error('❌ Item original não encontrado:', id)
        toast.error('Erro: item não encontrado')
        return
      }

      const partCode = itemOriginal?.EtPartsInfo?.[index]?.PartCode
      console.log('🔍 PartCode encontrado:', partCode)

      // Obter a linha já editada ou criar uma nova baseada no original
      const linhaAtual = editando[id] || { ...itemOriginal }
      let novaLinha = { ...linhaAtual }

      if (campo === 'corLinha') {
        console.log('🎨 Atualizando cor da linha para:', valor)
        
        // Criar nova EtPartsInfo com a cor atualizada
        const novaEtPartsInfo = itemOriginal.EtPartsInfo?.map((parte, idx) => {
          if (idx === index) {
            return { ...parte, corLinha: valor }
          }
          return parte
        }) || []

        novaLinha = {
          ...linhaAtual,
          EtPartsInfo: novaEtPartsInfo,
        }
        
        console.log('📝 Nova EtPartsInfo:', novaEtPartsInfo)
      } else {
        novaLinha = {
          ...linhaAtual,
          [campo]: valor,
        }
      }

      // Atualizar estado local imediatamente
      setEditando((prev) => ({
        ...prev,
        [id]: novaLinha,
      }))

      // Preparar payload para API
      let payload
      if (campo === 'corLinha') {
        payload = { EtPartsInfo: novaLinha.EtPartsInfo }
        console.log('📤 Payload para API (corLinha):', payload)
      } else {
        payload = { [campo]: valor }
        console.log('📤 Payload para API:', payload)
      }

      // Converter ID para número se necessário
      const idNumerico = typeof id === 'string' ? parseInt(id, 10) : id
      if (isNaN(idNumerico)) {
        console.error('❌ ID não é um número válido:', id)
        toast.error('Erro: ID inválido')
        return
      }

      const response = await fetch(`/api/parts/${idNumerico}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      console.log('📡 Resposta da API:', response.status, response.statusText)

      if (!response.ok) {
        let errorData
        try {
          errorData = await response.json()
          console.error('❌ Erro da API (JSON):', errorData)
        } catch (parseError) {
          console.error('❌ Erro ao fazer parse da resposta:', parseError)
          const textResponse = await response.text()
          console.error('❌ Resposta como texto:', textResponse)
          errorData = { erro: textResponse || 'Erro desconhecido' }
        }
        
        console.error('❌ Status da resposta:', response.status)
        console.error('❌ Headers da resposta:', Object.fromEntries(response.headers.entries()))
        
        throw new Error(errorData.erro || `Erro ao salvar (${response.status})`)
      }

      const responseData = await response.json()
      console.log('✅ Resposta de sucesso:', responseData)

      // Atualizar estado principal
      setRomaneio((prev) =>
        prev.map((item) => {
          if (item._id === id) {
            if (campo === 'corLinha') {
              return { ...item, EtPartsInfo: novaLinha.EtPartsInfo }
            } else {
              return { ...item, [campo]: valor }
            }
          }
          return item
        })
      )

      // Limpar estado de edição para esta linha
      setEditando((prev) => {
        const newState = { ...prev }
        delete newState[id]
        return newState
      })

      toast.success('Alteração salva com sucesso!', { autoClose: 1500 })
    } catch (erro) {
      console.error('❌ Erro ao salvar:', erro)
      console.error('❌ Stack trace:', erro.stack)
      toast.error(`Falha ao salvar: ${erro.message}`)
    }
  }

  const dadosFiltrados = romaneio.filter((item) => {
    const tecnico = item.EngineerName ?? item.EsScheInfo?.EngineerName ?? ''
    const partCode = item.PartCode ?? item.EtPartsInfo?.[0]?.PartCode ?? ''
    const svcOrder = item.SvcOrderNo ?? ''

    return (
      tecnico.toLowerCase().includes(filtroTecnico.toLowerCase()) &&
      partCode.toLowerCase().includes(filtroPartCode.toLowerCase()) &&
      svcOrder.toLowerCase().includes(filtroSvcOrder.toLowerCase())
    )
  })

  return (
    <div className="p-6 space-y-6 min-h-screen bg-gray-50">
      <ToastContainer position="bottom-right" autoClose={3000} />
      
      {/* Seção de Filtros Estilizada */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">Visualização e Edição do Romaneio</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Filtro Data */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
            <input
              type="date"
              value={dataConsulta}
              onChange={(e) => setDataConsulta(e.target.value)}
              className="w-full p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
              //max={new Date().toISOString().split('T')[0]}
            />
          </div>

          {/* Filtro Técnico */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Técnico</label>
            <input
              type="text"
              placeholder="Buscar técnico..."
              value={filtroTecnico}
              onChange={(e) => setFiltroTecnico(e.target.value)}
              className="w-full p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
            />
          </div>

          {/* Filtro PartCode */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">PartCode</label>
            <input
              type="text"
              placeholder="Buscar PartCode"
              value={filtroPartCode}
              onChange={(e) => setFiltroPartCode(e.target.value)}
              className="w-full p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
            />
          </div>

          {/* Filtro SvcOrder */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">SvcOrder</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Buscar SvcOrder"
                value={filtroSvcOrder}
                onChange={(e) => setFiltroSvcOrder(e.target.value)}
                className="flex-1 p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
              />
              <button
                onClick={() => {
                  setFiltroTecnico('')
                  setFiltroPartCode('')
                  setFiltroSvcOrder('')
                }}
                className="bg-gray-200 hover:bg-gray-300 px-3 py-2 text-sm rounded-lg shadow-sm transition-colors"
              >
                Limpar
              </button>
            </div>
          </div>
        </div>
      </div>

      {carregando ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      ) : (
        
        <div className="overflow-x-auto bg-white rounded-lg shadow border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['SvcOrderNo', 'PartCode', 'PartDesc', 'Técnico', 'Nota Fiscal', 'MDF-e', 'OS', 'NF Retorno', 'Data Saída', 'Data Retorno', 'Motorista', 'Cor'].map((header) => (
                  <th 
                    key={header} 
                    className="px-4 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dadosFiltrados.flatMap((item) =>
                item.EtPartsInfo?.map((peca, index) => {
                  const edit = editando[item._id] || {}
                  const corDaLinha = edit.EtPartsInfo?.[index]?.corLinha ?? peca.corLinha ?? ''
                  
                  console.log('🎨 Renderizando linha:', { 
                    itemId: item._id, 
                    index, 
                    corDaLinha, 
                    pecaCor: peca.corLinha,
                    editCor: edit.EtPartsInfo?.[index]?.corLinha
                  })
                  
                  return (
                    <tr 
                      key={`${item._id}-${index}`}
                      style={{ backgroundColor: corDaLinha || 'transparent' }}
                      className="hover:bg-opacity-90 transition-colors"
                    >
                      {[
                        ['SvcOrderNo', item.SvcOrderNo],
                        ['PartCode', peca.PartCode],
                        ['PartDesc', peca.PartDesc],
                        ['EngineerName', item.EngineerName ?? item.EsScheInfo?.EngineerName],
                        ['notaFiscal', item.notaFiscal],
                        ['mdfe', item.mdfe],
                        ['os', item.os],
                        ['nfRetorno', item.nfRetorno],
                        ['dataSaida', formatarData(item.dataSaida)],
                        ['dataRetorno', formatarData(item.dataRetorno)],
                        ['motorista', item.motorista],
                      ].map(([campo, valor]) => (
                        <td key={campo} className="px-4 py-2 whitespace-nowrap">
                          <div 
                            className="w-full p-2 text-sm border border-gray-200 rounded-md"
                            style={{ backgroundColor: corDaLinha || '#f9fafb' }}
                          >
                            {valor || '-'}
                          </div>
                        </td>
                      ))}

                      <td className="px-4 py-2 whitespace-nowrap">
                        <select
                          value={corDaLinha}
                          onChange={(e) => editarCampo(item._id, 'corLinha', e.target.value, index)}
                          className="w-full p-2 text-sm border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
                          style={{ backgroundColor: corDaLinha || '#f9fafb' }}
                        >
                          <option value="">-</option>
                          <option value="#10B981">Verde (Grandes)</option>
                          <option value="#00FF00">Verde Claro (Pequenas)</option>
                          <option value="#FACC15">Amarelo (Telas)</option>
                          <option value="#8B5CF6">Roxo (Coletas)</option>
                          <option value="#EF4444">Vermelho (Problemas)</option>
                          <option value="#9CA3AF">Cinza</option>
                        </select>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}