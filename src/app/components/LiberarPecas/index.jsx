 'use client'
import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { atualizarPecaCampos } from '@/app/servicos/apiMysql'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

export default function LiberarPecas() {
  // Estados
  const [romaneio, setRomaneio] = useState([])
  const [tecnicos, setTecnicos] = useState([])
  const [selecionados, setSelecionados] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [verificationCode, setVerificationCode] = useState('')
  const [salvandoStatus, setSalvandoStatus] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [selectedItems, setSelectedItems] = useState([])
  const [emailEnviado, setEmailEnviado] = useState(false)
  const [codigoInput, setCodigoInput] = useState('')
  const [erroCodigo, setErroCodigo] = useState('')
  const [dataConsulta, setDataConsulta] = useState(() => new Date().toISOString().split('T')[0])
  const [filtroTecnico, setFiltroTecnico] = useState('')
  const [filtroSvcOrderNo, setFiltroSvcOrderNo] = useState('')
  const [filtroPartCode, setFiltroPartCode] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [enviandoEmail, setEnviandoEmail] = useState(false)
  
  // Estados para leitor de código de barras
  const [barcodeInput, setBarcodeInput] = useState('')
  const [barcodeTimeout, setBarcodeTimeout] = useState(null)
  const barcodeBufferRef = useRef('')
  const lastKeyTimeRef = useRef(0)

  // Carrega técnicos
  useEffect(() => {
    const carregarTecnicos = async () => {
      try {
        const res = await fetch('/api/tecnicos')
        if (!res.ok) throw new Error('Falha ao carregar técnicos')
        setTecnicos(await res.json())
      } catch (error) {
        console.error('Erro ao carregar técnicos:', error)
        toast.error('Erro ao carregar lista de técnicos')
      }
    }
    carregarTecnicos()
  }, [])

  // Carrega peças com tratamento de erro reforçado
  const carregarPecas = useCallback(async () => {
    setCarregando(true)
    try {
      const res = await fetch(`/api/parts?data=${dataConsulta}`)
      if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`)
      
      const dados = await res.json()
      if (!Array.isArray(dados)) throw new Error('Formato de dados inválido')
      
      console.log('📊 Dados carregados:', dados.length, 'itens')
      if (dados.length > 0) {
        console.log('🔍 Primeiro item:', dados[0])
        if (dados[0].EtPartsInfo && dados[0].EtPartsInfo.length > 0) {
          console.log('🔧 Primeira peça:', dados[0].EtPartsInfo[0])
          console.log('🔧 Status da primeira peça:', dados[0].EtPartsInfo[0].status)
        }
      }
      
      setRomaneio(dados)
    } catch (error) {
      console.error('Falha ao carregar peças:', error)
      toast.error(`Falha ao carregar dados: ${error.message}`)
      setRomaneio([])
    } finally {
      setCarregando(false)
    }
  }, [dataConsulta])

  useEffect(() => {
    carregarPecas()
  }, [carregarPecas])

  // Dados filtrados com tratamento para null/undefined
  const dadosFiltrados = useMemo(() => {
    return romaneio.flatMap((doc) => {
      const tecnico = doc.EsScheInfo?.EngineerName?.toLowerCase() || ''
      const svcOrderNo = doc.SvcOrderNo?.toLowerCase() || ''
      const ascJobNo = doc.EsHeaderInfo?.AscJobNo || ''
      

      
      if (!doc.EtPartsInfo || !Array.isArray(doc.EtPartsInfo)) return []

      return doc.EtPartsInfo
        .map((peca, originalIndex) => ({ peca, originalIndex }))
        .filter(({ peca, originalIndex }) => tecnico.includes(filtroTecnico.toLowerCase()))
        .filter(({ peca, originalIndex }) => svcOrderNo.includes(filtroSvcOrderNo.toLowerCase()))
        .filter(({ peca, originalIndex }) => (peca.PartCode || '').toLowerCase().includes(filtroPartCode.toLowerCase()))
        .filter(({ peca, originalIndex }) => filtroStatus === 'todos' || peca.status === filtroStatus )
        .map(({ peca, originalIndex }) => ({
          _id: `${doc._id}-${originalIndex}`,
          docId: doc._id,
          partIndex: originalIndex,
          PartCode: peca.PartCode || 'N/A',
          PartDesc: peca.PartDesc || 'Descrição não disponível',
          WtyType: peca.WtyType || '',
          status: peca.status || 'pendente',
          SvcOrderNo: svcOrderNo,
          AscJobNo: ascJobNo,
          EngineerName: doc.EsScheInfo?.EngineerName || 'Técnico não especificado',
          Engineer: doc.EsScheInfo?.EngineerCode  || 'Código não especificado',
          PecaId: peca.peca_id || peca.PecaId || peca.id
        }))
    })
  }, [romaneio, filtroTecnico, filtroSvcOrderNo, filtroPartCode, filtroStatus])

  // Função para selecionar peça por código
  const selecionarPecaPorCodigo = useCallback((codigo) => {
    const pecaEncontrada = dadosFiltrados.find(item => 
      item.PartCode.toLowerCase() === codigo.toLowerCase()
    )
    
    if (pecaEncontrada) {
      // Verifica se a peça já está selecionada
      if (!selecionados.includes(pecaEncontrada._id)) {
        toggleSelecionado(pecaEncontrada._id)
        toast.success(`Peça ${codigo} selecionada!`)
      } else {
        toast.info(`Peça ${codigo} já está selecionada`)
      }
    } else {
      toast.error(`Peça com código ${codigo} não encontrada nos filtros atuais`)
    }
  }, [dadosFiltrados, selecionados])

  // Função para processar código de barras
  const processarCodigoBarras = useCallback((codigo) => {
    // Remove espaços em branco e caracteres especiais comuns
    const codigoLimpo = codigo.trim().replace(/[\r\n\t]/g, '').replace('Shift', '').replace('Enter', '').replace('Shift', '').replace('Shift', '')
    
    if (codigoLimpo.length > 0) {
      selecionarPecaPorCodigo(codigoLimpo)
    }
  }, [selecionarPecaPorCodigo])

  // Event listener para capturar entrada de código de barras
  useEffect(() => {
    const handleKeyPress = (event) => {
      const currentTime = Date.now()
      const timeDiff = currentTime - lastKeyTimeRef.current
      
      // Se passou mais de 100ms desde a última tecla, reinicia o buffer
      if (timeDiff > 100) {
        barcodeBufferRef.current = ''
      }
      
      // Adiciona a tecla ao buffer
      barcodeBufferRef.current += event.key
      lastKeyTimeRef.current = currentTime
      
      // Limpa timeout anterior
      if (barcodeTimeout) {
        clearTimeout(barcodeTimeout)
      }
      
      // Define novo timeout para processar o código
      const timeout = setTimeout(() => {
        const codigo = barcodeBufferRef.current.trim()
        if (codigo.length > 0) {
          processarCodigoBarras(codigo)
        }
        barcodeBufferRef.current = ''
      }, 150)
      
      setBarcodeTimeout(timeout)
    }

    // Adiciona o event listener
    document.addEventListener('keydown', handleKeyPress)
    
    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyPress)
      if (barcodeTimeout) {
        clearTimeout(barcodeTimeout)
      }
    }
  }, [barcodeTimeout, processarCodigoBarras])

  // Atualiza itens selecionados com verificação
  useEffect(() => {
    const itensValidos = dadosFiltrados.filter(item => 
      selecionados.includes(item._id) && romaneio.some(doc => doc._id === item.docId)
    )
    setSelectedItems(itensValidos)
  }, [selecionados, dadosFiltrados, romaneio])

  const toggleSelecionado = useCallback((id) => {
    const itemSelecionado = dadosFiltrados.find(item => item._id === id);
    
    if (!itemSelecionado) return;
    
    // Verifica se já há itens selecionados
    if (selecionados.length > 0) {
      // Pega o primeiro item selecionado para comparar o técnico
      const primeiroItemSelecionado = dadosFiltrados.find(item => item._id === selecionados[0]);
      
      if (primeiroItemSelecionado && 
          primeiroItemSelecionado.EngineerName !== itemSelecionado.EngineerName) {
        toast.warning('Você só pode selecionar peças de um único técnico por vez');
        return;
      }
    }

    setSelecionados(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }, [dadosFiltrados, selecionados])

  const abrirModal = () => {
    if (selecionados.length === 0) {
      toast.warning('Selecione pelo menos uma peça válida')
      return
    }
    setShowModal(true)
  }

  const enviarEmail = async () => {
    if (selectedItems.length === 0) return
    
    try {
      setEnviandoEmail(true)
      
      const primeiroItem = selectedItems[0]
      const nomeTecnico = primeiroItem.EngineerName?.toLowerCase()
      
      console.log('📧 Buscando técnico para envio de email:', {
        nomeTecnico,
        totalTecnicos: tecnicos.length,
        tecnicos: tecnicos.map(t => ({ 
          nome: t.nome, 
          engineerName: t.EngineerName, 
          email: t.email 
        }))
      })
      
      const tecnico = tecnicos.find(t => 
        t.EngineerName?.toLowerCase() === nomeTecnico
      )

      console.log('📧 Técnico encontrado:', tecnico)

      if (!tecnico) {
        throw new Error(`Técnico "${primeiroItem.EngineerName}" não encontrado na base de dados`)
      }

      if (!tecnico.email) {
        throw new Error(`Técnico "${primeiroItem.EngineerName}" não possui e-mail cadastrado. Acesse a seção Admin > Técnicos para cadastrar o e-mail.`)
      }

      const code = Math.floor(100000 + Math.random() * 900000).toString()
      setVerificationCode(code)

      const res = await fetch('/api/enviar-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: tecnico.email,
          subject: `Código de Liberação de Peças - Data: ${new Date().toLocaleString()}`,
          text: `Código: ${code}\n\nPeças para liberação:\n${
            selectedItems.map(i => `${i.SvcOrderNo}  -  ${i.PartCode}:  ${i.PartDesc}`).join('\n')
          }\n\nData: ${new Date().toLocaleString()}`
        })
      })

      if (!res.ok) throw new Error('Falha no envio do e-mail')

      setEmailEnviado(true)
      toast.success('Código enviado por e-mail!')
    } catch (error) {
      console.error('Erro ao enviar e-mail:', error)
      toast.error(`Falha: ${error.message}`)
    } finally {
      setEnviandoEmail(false)
    }
  }

  const confirmarCodigo = async () => {
    if (!codigoInput) {
      setErroCodigo('Por favor, insira o código recebido')
      return
    }

    if (codigoInput !== verificationCode) {
      setErroCodigo('Código de verificação incorreto')
      return
    }

    if (selectedItems.length === 0) {
      toast.error('Nenhuma peça válida selecionada')
      return
    }

    setSalvandoStatus(true)
    
    try {
      const itensValidos = selectedItems.filter(item => 
        romaneio.some(doc => doc._id === item.docId)
      )

      if (itensValidos.length === 0) {
        throw new Error('Nenhuma peça válida para atualização')
      }

      console.log('🔄 Iniciando atualização de peças:', itensValidos.map(item => ({
        docId: item.docId,
        partIndex: item.partIndex,
        PartCode: item.PartCode,
        status: item.status
      })))

      const resultados = await Promise.allSettled(
        itensValidos.map(item => {
          console.log(`🔄 Atualizando peça ${item.PartCode} (PecaId: ${item.PecaId}) do atendimento ${item.docId}`)
          return atualizarPecaCampos({
            id: item.docId,
            partCode: item.PartCode,
            pecaId: item.PecaId,
            changes: { status: 'entregue' }
          })
        })
      )

      const atualizacoesComErro = resultados.filter(r => r.status === 'rejected')
      
      if (atualizacoesComErro.length > 0) {
        console.error('Erros em atualizações:', atualizacoesComErro)
        throw new Error(`${atualizacoesComErro.length} de ${itensValidos.length} atualizações falharam`)
      }

      console.log('🔄 Recarregando dados após atualização...')
      await carregarPecas()
      console.log('✅ Dados recarregados com sucesso')
      
      // Enviar e-mail de confirmação ao técnico
      try {
        const primeiroItem = itensValidos[0]
        const nomeTecnico = primeiroItem.EngineerName?.toLowerCase()
        const tecnico = tecnicos.find(t => t.EngineerName?.toLowerCase() === nomeTecnico)

        if (tecnico?.email) {
          const dataStr = new Date().toLocaleDateString('pt-BR')
          const pecasTexto = itensValidos
            .map(i => `${i.SvcOrderNo} - ${i.PartCode}: ${i.PartDesc}`)
            .join('\n')

          const resConf = await fetch('/api/enviar-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: tecnico.email,
              subject: `Confirmação de entrega de peças ${dataStr}`,
              text: `As seguintes peças foram entregues:\n\n${pecasTexto}\n\nData: ${new Date().toLocaleString('pt-BR')}`
            })
          })

          if (!resConf.ok) {
            console.warn('Falha ao enviar e-mail de confirmação ao técnico')
            toast.warn('Peças entregues, mas não foi possível enviar o e-mail de confirmação.')
          }
        } else {
          console.warn('Técnico sem e-mail cadastrado para confirmação de entrega')
        }
      } catch (e) {
        console.error('Erro ao enviar e-mail de confirmação:', e)
        toast.warn('Peças entregues, mas ocorreu um erro ao enviar o e-mail de confirmação.')
      }

      setSelecionados([])
      setShowModal(false)
      setErroCodigo('')
      
      toast.success(`${itensValidos.length} peça(s) atualizada(s) com sucesso!`, { autoClose: 3000 })
    } catch (error) {
      console.error('Erro na liberação:', error)
      setErroCodigo(error.message)
      toast.error(`Falha na liberação: ${error.message}`)
    } finally {
      setSalvandoStatus(false)
    }
  }

  const fecharModal = () => {
    setShowModal(false)
    setEmailEnviado(false)
    setCodigoInput('')
    setErroCodigo('')
  }

  return (
    <div className="p-6 space-y-6 min-h-screen bg-gray-50">
      <ToastContainer position="bottom-right" autoClose={5000} />
      
      {/* Indicador de Leitor de Código de Barras */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
          </div>
          <div>
            <h3 className="text-sm font-medium text-blue-800">Leitor de Código de Barras Ativo</h3>
            <p className="text-xs text-blue-600 mt-1">
              Bipar o código da peça para selecioná-la automaticamente. 
              Apenas peças visíveis nos filtros atuais serão reconhecidas.
            </p>
          </div>
        </div>
      </div>
      
      {/* Seção de Filtros Estilizada */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">Filtrar Peças</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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

          {/* Filtro Ordem de Serviço */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Ordem de Serviço</label>
            <input
              type="text"
              placeholder="Buscar OS..."
              value={filtroSvcOrderNo}
              onChange={(e) => setFiltroSvcOrderNo(e.target.value)}
              className="w-full p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
            />
          </div>

          {/* Filtro Código da Peça */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Código da Peça</label>
            <input
              type="text"
              placeholder="Buscar código..."
              value={filtroPartCode}
              onChange={(e) => setFiltroPartCode(e.target.value)}
              className="w-full p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
            />
          </div>

          {/* Filtro Status */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="w-full p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
            >
              <option value="todos">Todos Status</option>
              <option value="pendente">Pendentes</option>
              <option value="entregue">Entregues</option>
            </select>
          </div>
        </div>
      </div>
      

      {/* Tabela */}
      {carregando ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {['OS', 'Código', 'Descrição', 'Técnico', 'Código de engnheiro', 'Status', 'Selecionar'].map((header) => (
                  <th key={header} className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dadosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    Nenhuma peça encontrada com os filtros atuais
                  </td>
                </tr>
              ) : (
                dadosFiltrados.filter(item => item.status !== 'devolvida').map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.SvcOrderNo}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">{item.PartCode}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{item.PartDesc}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{item.EngineerName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{item.Engineer}</td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        item.status === 'entregue' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {item.status === 'entregue'
                          ? 'Entregue'
                          : item.status === 'devolvida'
                          ? 'Devolvida'
                          : 'Pendente'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <input
                        type="checkbox"
                        checked={selecionados.includes(item._id)}
                        onChange={() => toggleSelecionado(item._id)}
                        disabled={item.status === 'entregue'}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded transition-colors"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Botão de ação */}
      <div className="flex justify-center pt-4">
        <button
          onClick={abrirModal}
          disabled={selecionados.length === 0 || carregando}
          className={`px-6 py-3 rounded-lg text-white font-medium shadow-md ${
            selecionados.length === 0 || carregando
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 transition-colors'
          }`}
        >
          {selecionados.length > 0 
            ? `Liberar ${selecionados.length} peça(s) selecionada(s)`
            : 'Liberar Peças'}
        </button>
        {console.log(selecionados)}
      </div>

      {/* Modal de confirmação */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Confirmar Liberação</h2>
              
              <div className="mb-6">
                <h3 className="font-medium text-gray-700 mb-3">Peças selecionadas:</h3>
                <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
                  <ul className="divide-y divide-gray-200">
                    {selectedItems.map(item => (
                      <li key={item._id} className="py-3">
                        <div className="font-medium text-gray-900">{item.PartCode}</div>
                        <div className="text-sm text-gray-600 mt-1">{item.PartDesc}</div>
                        <div className="text-xs text-gray-500 mt-1">{item.SvcOrderNo}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {!emailEnviado ? (
                <button
                  onClick={enviarEmail}
                  disabled={enviandoEmail}
                  className={`w-full py-3 px-4 rounded-lg text-white font-medium shadow-md ${
                    enviandoEmail 
                      ? 'bg-blue-400 cursor-wait' 
                      : 'bg-blue-600 hover:bg-blue-700 transition-colors'
                  }`}
                >
                  {enviandoEmail ? 'Enviando Código...' : 'Solicitar Código de Liberação'}
                </button>
              ) : (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Código de Verificação
                    </label>
                    <input
                      type="text"
                      value={codigoInput}
                      onChange={(e) => setCodigoInput(e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-300 focus:border-green-400 transition-colors"
                      placeholder="Insira o código de 6 dígitos"
                      maxLength={6}
                    />
                    {erroCodigo && (
                      <p className="mt-2 text-sm text-red-600">{erroCodigo}</p>
                    )}
                  </div>
                  
                  <div className="flex space-x-3">
                    <button
                      onClick={confirmarCodigo}
                      disabled={salvandoStatus || !codigoInput}
                      className={`flex-1 py-3 px-4 rounded-lg text-white font-medium shadow-md ${
                        salvandoStatus || !codigoInput
                          ? 'bg-gray-400 cursor-not-allowed'
                          : 'bg-green-600 hover:bg-green-700 transition-colors'
                      }`}
                    >
                      {salvandoStatus ? 'Processando...' : 'Confirmar Liberação'}
                    </button>
                    
                    <button
                      onClick={fecharModal}
                      className="py-3 px-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) }
     
    </div> 
  )
}