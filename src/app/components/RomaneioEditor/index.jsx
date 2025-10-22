'use client'
import React, { useEffect, useState } from 'react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import ProtectedRoute from '../ProtectedRoute/index.jsx'

export default function RomaneioEditor() {
  const [romaneio, setRomaneio] = useState([])
  const [tecnicos, setTecnicos] = useState([])
  const [editando, setEditando] = useState({})
  const [carregando, setCarregando] = useState(true)
  const [dataConsulta, setDataConsulta] = useState(() => {
    const hoje = new Date()
    return hoje.toISOString().split('T')[0]
  })
  const [filtroTecnico, setFiltroTecnico] = useState('')
  const [filtroPartCode, setFiltroPartCode] = useState('')
  const [filtroSvcOrder, setFiltroSvcOrder] = useState('')
  
  // Estados para controle de edição manual
  const [linhasAlteradas, setLinhasAlteradas] = useState({})
  const [salvandoLinha, setSalvandoLinha] = useState({})

  // Carregar técnicos
  useEffect(() => {
    const carregarTecnicos = async () => {
      try {
        console.log('🔍 Iniciando carregamento de técnicos...')
        const res = await fetch('/api/tecnicos')
        console.log('📡 Response status:', res.status, 'OK:', res.ok)
        
        if (!res.ok) {
          const errorText = await res.text()
          console.error('❌ Erro na resposta:', errorText)
          throw new Error('Falha ao carregar técnicos')
        }
        
        const dados = await res.json()
        console.log('✅ Técnicos recebidos:', dados)
        console.log('📊 Quantidade de técnicos:', dados.length)
        
        setTecnicos(dados)
        
        if (dados.length === 0) {
          toast.warn('Nenhum técnico cadastrado encontrado. Acesse Admin Técnicos para cadastrar.')
        } else {
          console.log('✅ Técnicos carregados no estado:', dados.map(t => t.nome || t.EngineerName))
        }
      } catch (error) {
        console.error('❌ Erro ao carregar técnicos:', error)
        toast.error('Erro ao carregar lista de técnicos')
      }
    }
    carregarTecnicos()
  }, [])

  // Carregar dados do romaneio
  useEffect(() => {
    const carregarDados = async () => {
      setCarregando(true)
      try {
        const res = await fetch(`/api/parts?data=${dataConsulta}`)
        if (!res.ok) throw new Error('Falha ao carregar dados')
        const dados = await res.json()
        console.log('📊 Dados carregados do romaneio:', dados)
        console.log('📋 Estrutura do primeiro item:', dados[0])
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

  // Função para salvar toda a linha
  const salvarLinha = async (id) => {
    try {
      console.log('🚀 Iniciando salvamento da linha:', id)
      setSalvandoLinha(prev => ({ ...prev, [id]: true }))
      
      const linhaEditada = editando[id]
      if (!linhaEditada) {
        console.warn('⚠️ Nenhuma alteração encontrada para salvar')
        toast.warn('Nenhuma alteração encontrada para salvar')
        setSalvandoLinha(prev => ({ ...prev, [id]: false }))
        return
      }

      const itemOriginal = romaneio.find((item) => item._id === id)
      if (!itemOriginal) {
        console.error('❌ Item original não encontrado:', id)
        console.error('📋 IDs disponíveis:', romaneio.map(item => item._id))
        toast.error('Erro: item não encontrado')
        setSalvandoLinha(prev => ({ ...prev, [id]: false }))
        return
      }

      // Verificar se o ID é válido para a API
      if (!id || (typeof id !== 'string' && typeof id !== 'number')) {
        console.error('❌ ID inválido:', id, typeof id)
        toast.error('Erro: ID inválido')
        setSalvandoLinha(prev => ({ ...prev, [id]: false }))
        return
      }

      // Converter ID para número se necessário (a API espera número)
      const idNumerico = typeof id === 'string' ? parseInt(id, 10) : id
      if (isNaN(idNumerico)) {
        console.error('❌ ID não é um número válido:', id)
        toast.error('Erro: ID não é um número válido')
        setSalvandoLinha(prev => ({ ...prev, [id]: false }))
        return
      }

      console.log('📝 Linha editada:', linhaEditada)
      console.log('📄 Item original:', itemOriginal)
      
      const updateData = {}

      // Verificar quais campos foram alterados
      if (linhaEditada.EsScheInfo?.EngineerName !== itemOriginal.EsScheInfo?.EngineerName) {
        // Encontrar o técnico selecionado para obter o Engineer code
        const tecnicoSelecionado = tecnicos.find(t => 
          (t.nome || t.EngineerName) === linhaEditada.EsScheInfo.EngineerName
        )
        
        // Estruturar corretamente para a API
        if (!updateData.EsScheInfo) {
          updateData.EsScheInfo = {}
        }
        updateData.EsScheInfo.EngineerName = linhaEditada.EsScheInfo.EngineerName
        
        if (tecnicoSelecionado && tecnicoSelecionado.Engineer) {
          updateData.EsScheInfo.EngineerCode = tecnicoSelecionado.Engineer
          console.log(`✅ Atualizando técnico: ${linhaEditada.EsScheInfo.EngineerName} (Engineer: ${tecnicoSelecionado.Engineer})`)
        } else {
          console.warn(`⚠️ Técnico não encontrado ou sem Engineer code: ${linhaEditada.EsScheInfo.EngineerName}`)
        }
      }
      
      const camposExtras = ['notaFiscal', 'mdfe', 'os', 'nfRetorno', 'dataSaida', 'dataRetorno', 'motorista']
      camposExtras.forEach(campo => {
        if (linhaEditada[campo] !== itemOriginal[campo]) {
          updateData[campo] = linhaEditada[campo] || ''
        }
      })

      if (Object.keys(updateData).length === 0) {
        toast.info('Nenhuma alteração encontrada')
        setSalvandoLinha(prev => ({ ...prev, [id]: false }))
        return
      }

      console.log('📤 Enviando dados para API:', updateData)
      console.log('🔗 URL da API:', `/api/parts/${idNumerico}`)
      
      const response = await fetch(`/api/parts/${idNumerico}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      })

      console.log('📡 Resposta da API:', response.status, response.statusText)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ erro: 'Erro desconhecido' }))
        console.error('❌ Erro da API:', errorData)
        console.error('❌ Status da resposta:', response.status)
        throw new Error(errorData.erro || `Erro ao salvar alterações (${response.status})`)
      }

      const responseData = await response.json()
      console.log('✅ Resposta de sucesso:', responseData)

      // Atualizar o estado principal com os dados salvos
      setRomaneio((prev) =>
        prev.map((item) => {
          if (item._id === id) {
            let itemAtualizado = { ...item }
            
            if (updateData.EsScheInfo?.EngineerName) {
              itemAtualizado.EsScheInfo = { 
                ...itemAtualizado.EsScheInfo, 
                EngineerName: updateData.EsScheInfo.EngineerName,
                Engineer: updateData.EsScheInfo.EngineerCode || itemAtualizado.EsScheInfo.Engineer
              }
            }
            
            camposExtras.forEach(campo => {
              if (updateData[campo] !== undefined) {
                itemAtualizado[campo] = updateData[campo]
              }
            })
            
            return itemAtualizado
          }
          return item
        })
      )

      // Limpar o estado de edição para esta linha
      setEditando(prev => {
        const newState = { ...prev }
        delete newState[id]
        return newState
      })
      
      setLinhasAlteradas(prev => {
        const newState = { ...prev }
        delete newState[id]
        return newState
      })

      toast.success('Linha salva com sucesso!', { autoClose: 2000 })
    } catch (error) {
      console.error('❌ Erro ao salvar linha:', error)
      console.error('❌ Stack trace:', error.stack)
      toast.error(`Erro ao salvar: ${error.message}`)
    } finally {
      setSalvandoLinha(prev => ({ ...prev, [id]: false }))
    }
  }

  // Função para editar campos (sem debounce, apenas atualiza estado local)
  const editarCampo = (id, campo, valor) => {
    const itemOriginal = romaneio.find((item) => item._id === id)
    
    // Obter a linha já editada ou criar uma nova baseada no original
    const linhaAtual = editando[id] || { ...itemOriginal }
    let novaLinha = { ...linhaAtual }

    // Atualizar estado local imediatamente, preservando outras edições
    if (campo === 'EngineerName') {
      novaLinha = {
        ...linhaAtual,
        EsScheInfo: {
          ...linhaAtual.EsScheInfo,
          EngineerName: valor
        }
      }
    } else {
      novaLinha[campo] = valor
    }

    setEditando((prev) => ({
      ...prev,
      [id]: novaLinha,
    }))

    // Marcar linha como alterada
    setLinhasAlteradas(prev => ({ ...prev, [id]: true }))
  }

  // Função para cancelar edições de uma linha
  const cancelarEdicao = (id) => {
    setEditando(prev => {
      const newState = { ...prev }
      delete newState[id]
      return newState
    })
    
    setLinhasAlteradas(prev => {
      const newState = { ...prev }
      delete newState[id]
      return newState
    })
    
    toast.info('Edições canceladas')
  }

  // Filtrar dados
  const dadosFiltrados = romaneio.filter((item) => {
    const tecnicoMatch = !filtroTecnico || 
      (item.EsScheInfo?.EngineerName || '').toLowerCase().includes(filtroTecnico.toLowerCase())
    
    const partCodeMatch = !filtroPartCode || 
      (item.EtPartsInfo?.[0]?.PartCode || '').toLowerCase().includes(filtroPartCode.toLowerCase())
    
    const svcOrderMatch = !filtroSvcOrder || 
      (item.SvcOrderNo || '').toLowerCase().includes(filtroSvcOrder.toLowerCase())

    return tecnicoMatch && partCodeMatch && svcOrderMatch
  })

  if (carregando) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <ProtectedRoute requiredRoute="/romaneio">
      <div className="container mx-auto p-2 sm:p-4 max-w-full">
        <ToastContainer position="top-right" autoClose={3000} />
      
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edição de Romaneio</h1>
        <p className="text-gray-600 mb-2">Gerencie técnicos e informações adicionais do romaneio</p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">Salvamento Manual</h3>
              <div className="text-sm text-blue-700">
                <p>• Faça suas alterações nos campos desejados</p>
                <p>• Clique no botão "Salvar" ao final da linha para confirmar</p>
                <p>• Use "Cancelar" para descartar alterações não salvas</p>
                <p>• Linhas com alterações ficam destacadas em amarelo</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="mb-4 sm:mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
          <input
            type="date"
            value={dataConsulta}
            onChange={(e) => setDataConsulta(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Técnico</label>
          <input
            type="text"
            placeholder="Filtrar por técnico..."
            value={filtroTecnico}
            onChange={(e) => setFiltroTecnico(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Código da Peça</label>
          <input
            type="text"
            placeholder="Filtrar por código..."
            value={filtroPartCode}
            onChange={(e) => setFiltroPartCode(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Ordem de Serviço</label>
          <input
            type="text"
            placeholder="Filtrar por SvcOrderNo..."
            value={filtroSvcOrder}
            onChange={(e) => setFiltroSvcOrder(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <div className="overflow-x-auto overflow-y-auto max-h-screen">
          <table className="min-w-full divide-y divide-gray-200 text-xs sm:text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                  SvcOrderNo
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                  Código da Peça
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">
                  Técnico
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px] hidden sm:table-cell">
                  Nota Fiscal
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[80px] hidden lg:table-cell">
                  MDF-e
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[80px] hidden lg:table-cell">
                  OS
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px] hidden xl:table-cell">
                  NF Retorno
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px] hidden sm:table-cell">
                  Data Saída
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px] hidden md:table-cell">
                  Data Retorno
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px] hidden lg:table-cell">
                  Motorista
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dadosFiltrados.map((item) => {
                const itemEditado = editando[item._id] || item
                const linhaAlterada = linhasAlteradas[item._id]
                const salvando = salvandoLinha[item._id]
                
                // Se não há peças, mostrar uma linha vazia
                if (!item.EtPartsInfo || item.EtPartsInfo.length === 0) {
                  const corLinha = 'transparent'
                  const linhaAlteradaClass = linhaAlterada ? 'bg-yellow-50 border-l-4 border-yellow-400' : ''
                  
                  return (
                    <tr 
                      key={`${item._id}-empty`} 
                      style={{ backgroundColor: corLinha }}
                      className={`hover:bg-opacity-90 transition-colors ${linhaAlterada ? linhaAlteradaClass : ''}`}
                    >
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-gray-900 font-medium">
                        {item.SvcOrderNo}
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-gray-900">
                        N/A
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap">
                        <select
                          value={itemEditado.EsScheInfo?.EngineerName || ''}
                          onChange={(e) => editarCampo(item._id, 'EngineerName', e.target.value)}
                          className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">Selecionar técnico...</option>
                          {tecnicos.length > 0 ? (
                            tecnicos.map((tecnico) => {
                              const nomeExibicao = tecnico.nome || tecnico.EngineerName || 'Sem nome'
                              const valorSelecao = tecnico.nome || tecnico.EngineerName
                              return (
                                <option key={tecnico._id} value={valorSelecao}>
                                  {nomeExibicao}
                                </option>
                              )
                            })
                          ) : (
                            <option value="" disabled>Nenhum técnico encontrado</option>
                          )}
                        </select>
                      </td>
                      {/* Resto das colunas com campos vazios */}
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden sm:table-cell">
                        <input
                          type="text"
                          value={itemEditado.notaFiscal || ''}
                          onChange={(e) => editarCampo(item._id, 'notaFiscal', e.target.value)}
                          className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="NF..."
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden lg:table-cell">
                        <input
                          type="text"
                          value={itemEditado.mdfe || ''}
                          onChange={(e) => editarCampo(item._id, 'mdfe', e.target.value)}
                          className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="MDF-e..."
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden lg:table-cell">
                        <input
                          type="text"
                          value={itemEditado.os || ''}
                          onChange={(e) => editarCampo(item._id, 'os', e.target.value)}
                          className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="OS..."
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden xl:table-cell">
                        <input
                          type="text"
                          value={itemEditado.nfRetorno || ''}
                          onChange={(e) => editarCampo(item._id, 'nfRetorno', e.target.value)}
                          className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="NF Retorno..."
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden sm:table-cell">
                        <input
                          type="date"
                          value={itemEditado.dataSaida || ''}
                          onChange={(e) => editarCampo(item._id, 'dataSaida', e.target.value)}
                          className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden md:table-cell">
                        <input
                          type="date"
                          value={itemEditado.dataRetorno || ''}
                          onChange={(e) => editarCampo(item._id, 'dataRetorno', e.target.value)}
                          className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden lg:table-cell">
                        <input
                          type="text"
                          value={itemEditado.motorista || ''}
                          onChange={(e) => editarCampo(item._id, 'motorista', e.target.value)}
                          className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Motorista..."
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm font-medium">
                        <div className="flex flex-col sm:flex-row space-y-1 sm:space-y-0 sm:space-x-2">
                          {linhaAlterada && (
                            <>
                              <button
                                onClick={() => salvarLinha(item._id)}
                                disabled={salvando}
                                className="bg-green-600 text-white px-2 sm:px-3 py-1 rounded text-xs hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1"
                              >
                                {salvando ? (
                                  <>
                                    <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    <span className="hidden sm:inline">Salvando...</span>
                                  </>
                                ) : (
                                  <>
                                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span className="hidden sm:inline">Salvar</span>
                                  </>
                                )}
                              </button>
                              <button
                                onClick={() => cancelarEdicao(item._id)}
                                disabled={salvando}
                                className="bg-gray-500 text-white px-2 sm:px-3 py-1 rounded text-xs hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1"
                              >
                                <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                <span className="hidden sm:inline">Cancelar</span>
                              </button>
                            </>
                          )}
                          {!linhaAlterada && (
                            <span className="text-gray-400 text-xs text-center">Sem alterações</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                }
                
                // Mostrar uma linha para cada peça
                return item.EtPartsInfo.map((peca, pecaIndex) => {
                  const corLinha = peca.corLinha || 'transparent'
                  const linhaAlteradaClass = linhaAlterada ? 'bg-yellow-50 border-l-4 border-yellow-400' : ''
                  const isFirstPeca = pecaIndex === 0
                  
                  return (
                    <tr 
                      key={`${item._id}-${pecaIndex}`} 
                      style={{ backgroundColor: corLinha }}
                      className={`hover:bg-opacity-90 transition-colors ${linhaAlterada ? linhaAlteradaClass : ''}`}
                    >
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-gray-900 font-medium">
                        {item.SvcOrderNo}
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-gray-900">
                        {peca.PartCode}
                      </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap">
                      <select
                        value={itemEditado.EsScheInfo?.EngineerName || ''}
                        onChange={(e) => editarCampo(item._id, 'EngineerName', e.target.value)}
                        className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Selecionar técnico...</option>
                        {tecnicos.length > 0 ? (
                          tecnicos.map((tecnico) => {
                            const nomeExibicao = tecnico.nome || tecnico.EngineerName || 'Sem nome'
                            const valorSelecao = tecnico.nome || tecnico.EngineerName
                            return (
                              <option key={tecnico._id} value={valorSelecao}>
                                {nomeExibicao}
                              </option>
                            )
                          })
                        ) : (
                          <option value="" disabled>Nenhum técnico encontrado</option>
                        )}
                      </select>
                    </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden sm:table-cell">
                      <input
                        type="text"
                        value={itemEditado.notaFiscal || ''}
                        onChange={(e) => editarCampo(item._id, 'notaFiscal', e.target.value)}
                        className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="NF..."
                      />
                    </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden lg:table-cell">
                      <input
                        type="text"
                        value={itemEditado.mdfe || ''}
                        onChange={(e) => editarCampo(item._id, 'mdfe', e.target.value)}
                        className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="MDF-e..."
                      />
                    </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden lg:table-cell">
                      <input
                        type="text"
                        value={itemEditado.os || ''}
                        onChange={(e) => editarCampo(item._id, 'os', e.target.value)}
                        className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="OS..."
                      />
                    </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden xl:table-cell">
                      <input
                        type="text"
                        value={itemEditado.nfRetorno || ''}
                        onChange={(e) => editarCampo(item._id, 'nfRetorno', e.target.value)}
                        className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="NF Retorno..."
                      />
                    </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden sm:table-cell">
                      <input
                        type="date"
                        value={itemEditado.dataSaida || ''}
                        onChange={(e) => editarCampo(item._id, 'dataSaida', e.target.value)}
                        className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden md:table-cell">
                      <input
                        type="date"
                        value={itemEditado.dataRetorno || ''}
                        onChange={(e) => editarCampo(item._id, 'dataRetorno', e.target.value)}
                        className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap hidden lg:table-cell">
                      <input
                        type="text"
                        value={itemEditado.motorista || ''}
                        onChange={(e) => editarCampo(item._id, 'motorista', e.target.value)}
                        className="w-full p-1 sm:p-2 text-xs sm:text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Motorista..."
                      />
                    </td>
                    <td className="px-2 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm font-medium">
                      <div className="flex flex-col sm:flex-row space-y-1 sm:space-y-0 sm:space-x-2">
                        {linhaAlterada && (
                          <>
                            <button
                              onClick={() => salvarLinha(item._id)}
                              disabled={salvando}
                              className="bg-green-600 text-white px-2 sm:px-3 py-1 rounded text-xs hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1"
                            >
                              {salvando ? (
                                <>
                                  <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                  <span className="hidden sm:inline">Salvando...</span>
                                </>
                              ) : (
                                <>
                                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                  <span className="hidden sm:inline">Salvar</span>
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => cancelarEdicao(item._id)}
                              disabled={salvando}
                              className="bg-gray-500 text-white px-2 sm:px-3 py-1 rounded text-xs hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1"
                            >
                              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                              <span className="hidden sm:inline">Cancelar</span>
                            </button>
                          </>
                        )}
                        {!linhaAlterada && (
                          <span className="text-gray-400 text-xs text-center">Sem alterações</span>
                        )}
                      </div>
                    </td>
                    {/* Seção de campos extras para telas pequenas */}
                    <td className="sm:hidden">
                      <div className="px-2 py-2 bg-gray-50">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="font-medium text-gray-600">Nota Fiscal:</span>
                            <input
                              type="text"
                              value={itemEditado.notaFiscal || ''}
                              onChange={(e) => editarCampo(item._id, 'notaFiscal', e.target.value)}
                              className="w-full p-1 text-xs border border-gray-300 rounded mt-1"
                              placeholder="NF..."
                            />
                          </div>
                          <div>
                            <span className="font-medium text-gray-600">MDF-e:</span>
                            <input
                              type="text"
                              value={itemEditado.mdfe || ''}
                              onChange={(e) => editarCampo(item._id, 'mdfe', e.target.value)}
                              className="w-full p-1 text-xs border border-gray-300 rounded mt-1"
                              placeholder="MDF-e..."
                            />
                          </div>
                          <div>
                            <span className="font-medium text-gray-600">OS:</span>
                            <input
                              type="text"
                              value={itemEditado.os || ''}
                              onChange={(e) => editarCampo(item._id, 'os', e.target.value)}
                              className="w-full p-1 text-xs border border-gray-300 rounded mt-1"
                              placeholder="OS..."
                            />
                          </div>
                          <div>
                            <span className="font-medium text-gray-600">NF Retorno:</span>
                            <input
                              type="text"
                              value={itemEditado.nfRetorno || ''}
                              onChange={(e) => editarCampo(item._id, 'nfRetorno', e.target.value)}
                              className="w-full p-1 text-xs border border-gray-300 rounded mt-1"
                              placeholder="NF Retorno..."
                            />
                          </div>
                          <div>
                            <span className="font-medium text-gray-600">Data Saída:</span>
                            <input
                              type="date"
                              value={itemEditado.dataSaida || ''}
                              onChange={(e) => editarCampo(item._id, 'dataSaida', e.target.value)}
                              className="w-full p-1 text-xs border border-gray-300 rounded mt-1"
                            />
                          </div>
                          <div>
                            <span className="font-medium text-gray-600">Data Retorno:</span>
                            <input
                              type="date"
                              value={itemEditado.dataRetorno || ''}
                              onChange={(e) => editarCampo(item._id, 'dataRetorno', e.target.value)}
                              className="w-full p-1 text-xs border border-gray-300 rounded mt-1"
                            />
                          </div>
                          <div className="col-span-2">
                            <span className="font-medium text-gray-600">Motorista:</span>
                            <input
                              type="text"
                              value={itemEditado.motorista || ''}
                              onChange={(e) => editarCampo(item._id, 'motorista', e.target.value)}
                              className="w-full p-1 text-xs border border-gray-300 rounded mt-1"
                              placeholder="Motorista..."
                            />
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )
                })
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contador de linhas */}
      {dadosFiltrados.length > 0 && (
        <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              <span className="font-medium">Total de linhas exibidas:</span>
              <span className="ml-2 text-lg font-bold text-gray-900">{dadosFiltrados.length}</span>
            </div>
            <div className="text-xs text-gray-500">
              {dadosFiltrados.length === 1 ? 'linha' : 'linhas'}
            </div>
          </div>
        </div>
      )}

      {dadosFiltrados.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">Nenhum item encontrado para os filtros aplicados.</p>
        </div>
      )}
      </div>
    </ProtectedRoute>
  )
}