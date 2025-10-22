'use client'
import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { atualizarPecaCampos } from '@/app/servicos/apiMysql'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

export default function DevolverPecas() {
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
  const [filtroEstadoPeca, setFiltroEstadoPeca] = useState('todos')
  const [filtroStatusPeca, setFiltroStatusPeca] = useState('todos')
  const [enviandoEmail, setEnviandoEmail] = useState(false)
  const [statusPecas, setStatusPecas] = useState({})
  const [estadoPecas, setEstadoPecas] = useState({})
  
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

  // Carrega peças com tratamento de erro
  const carregarPecas = useCallback(async () => {
    console.log('🔄 Carregando peças para devolução...')
    setCarregando(true)
    try {
      const res = await fetch(`/api/parts?data=${dataConsulta}`)
      if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`)
      
      const dados = await res.json()
      console.log('📊 Dados brutos carregados:', dados.length, 'itens')
      
      if (!Array.isArray(dados)) throw new Error('Formato de dados inválido')
      
      const dadosFiltrados = dados.filter(doc => 
        doc.EtPartsInfo?.some(peca => peca.status === 'entregue' || peca.status === 'devolvida')
      )
      console.log('📊 Dados filtrados (entregue/devolvida):', dadosFiltrados.length, 'itens')
      
      // Log detalhado do primeiro item para debug
      if (dadosFiltrados.length > 0) {
        console.log('🔧 Primeiro item filtrado:', dadosFiltrados[0])
        if (dadosFiltrados[0].EtPartsInfo && dadosFiltrados[0].EtPartsInfo.length > 0) {
          console.log('🔧 Primeira peça:', dadosFiltrados[0].EtPartsInfo[0])
          console.log('🔧 Status da primeira peça:', dadosFiltrados[0].EtPartsInfo[0].status)
          console.log('🔧 StatusPeca da primeira peça:', dadosFiltrados[0].EtPartsInfo[0].statusPeca)
          console.log('🔧 EstadoPeca da primeira peça:', dadosFiltrados[0].EtPartsInfo[0].estadoPeca)
        }
      }
      
      setRomaneio(dadosFiltrados)
    } catch (error) {
      console.error('❌ Falha ao carregar peças:', error)
      toast.error(`Falha ao carregar dados: ${error.message}`)
      setRomaneio([])
    } finally {
      setCarregando(false)
    }
  }, [dataConsulta])

  useEffect(() => {
    carregarPecas()
  }, [carregarPecas])

  // Dados filtrados
  const dadosFiltrados = useMemo(() => {
    console.log('🔍 Processando dados filtrados...')
    console.log('🔍 Romaneio atual:', romaneio.length, 'itens')
    console.log('🔍 Filtros ativos:', {
      filtroStatus,
      filtroTecnico,
      filtroSvcOrderNo,
      filtroPartCode,
      filtroStatusPeca,
      filtroEstadoPeca
    })
    
    const resultado = romaneio.flatMap((doc) => {
      const tecnico = doc.EsScheInfo?.EngineerName?.toLowerCase() || ''
      const svcOrderNo = doc.SvcOrderNo?.toLowerCase() || ''
      
      if (!doc.EtPartsInfo || !Array.isArray(doc.EtPartsInfo)) {
        console.log('🔍 Documento sem EtPartsInfo:', doc._id)
        return []
      }

      console.log(`🔍 Processando documento ${doc._id} com ${doc.EtPartsInfo.length} peças`)
      
      return doc.EtPartsInfo
        .filter(peca => {
          const statusMatch = filtroStatus === 'entregue' ? peca.status === 'entregue' :
                            filtroStatus === 'devolvida' ? peca.status === 'devolvida' : true
          
          if (!statusMatch) {
            console.log(`🔍 Peça ${peca.PartCode} filtrada por status: ${peca.status} (filtro: ${filtroStatus})`)
          }
          
          return statusMatch
        })
        .filter(peca => {
          const tecnicoMatch = tecnico.includes(filtroTecnico.toLowerCase())
          if (!tecnicoMatch && filtroTecnico) {
            console.log(`🔍 Peça ${peca.PartCode} filtrada por técnico: ${tecnico} (filtro: ${filtroTecnico})`)
          }
          return tecnicoMatch
        })
        .filter(peca => {
          const svcMatch = svcOrderNo.includes(filtroSvcOrderNo.toLowerCase())
          if (!svcMatch && filtroSvcOrderNo) {
            console.log(`🔍 Peça ${peca.PartCode} filtrada por OS: ${svcOrderNo} (filtro: ${filtroSvcOrderNo})`)
          }
          return svcMatch
        })
        .filter(peca => {
          const partMatch = (peca.PartCode || '').toLowerCase().includes(filtroPartCode.toLowerCase())
          if (!partMatch && filtroPartCode) {
            console.log(`🔍 Peça ${peca.PartCode} filtrada por código: ${peca.PartCode} (filtro: ${filtroPartCode})`)
          }
          return partMatch
        })
        .map((peca, idx) => {
          const itemId = `${doc._id}-${idx}`
          const item = {
            _id: itemId,
            docId: doc._id,
            partIndex: idx,
            PartCode: peca.PartCode || 'N/A',
            PartDesc: peca.PartDesc || 'Descrição não disponível',
            status: peca.status,
            SvcOrderNo: svcOrderNo,
            EngineerName: doc.EsScheInfo?.EngineerName || 'Técnico não especificado',
            // id primário da peça quando disponível no payload do GET
            PecaId: peca.peca_id || peca.PecaId || peca.id,
            statusPeca: statusPecas[itemId] || peca.statusPeca || 'NOVA',
            estadoPeca: estadoPecas[itemId] || peca.estadoPeca || 'BOA'
          }
          
          console.log(`🔍 Item criado: ${item.PartCode} - Status: ${item.status}, StatusPeca: ${item.statusPeca}, EstadoPeca: ${item.estadoPeca}`)
          
          return item
        })
        .filter(item => {
          const statusPecaMatch = filtroStatusPeca !== 'todos' ? item.statusPeca === filtroStatusPeca : true
          if (!statusPecaMatch) {
            console.log(`🔍 Item ${item.PartCode} filtrado por statusPeca: ${item.statusPeca} (filtro: ${filtroStatusPeca})`)
          }
          return statusPecaMatch
        })
        .filter(item => {
          const estadoPecaMatch = filtroEstadoPeca !== 'todos' ? item.estadoPeca === filtroEstadoPeca : true
          if (!estadoPecaMatch) {
            console.log(`🔍 Item ${item.PartCode} filtrado por estadoPeca: ${item.estadoPeca} (filtro: ${filtroEstadoPeca})`)
          }
          return estadoPecaMatch
        })
    })
    
    console.log('🔍 Resultado final dos dados filtrados:', resultado.length, 'itens')
    if (resultado.length > 0) {
      console.log('🔍 Primeiro item filtrado:', resultado[0])
    }
    
    return resultado
  }, [
    romaneio, 
    filtroTecnico, 
    filtroSvcOrderNo, 
    filtroStatus, 
    filtroPartCode,
    filtroEstadoPeca,
    filtroStatusPeca,
    statusPecas, 
    estadoPecas
  ])

  // Função para selecionar peça por código
  const selecionarPecaPorCodigo = useCallback((codigo) => {
    const pecaEncontrada = dadosFiltrados.find(item => 
      item.PartCode.toLowerCase() === codigo.toLowerCase()
    )
    
    if (pecaEncontrada) {
      // Verifica se a peça já está selecionada
      if (!selecionados.includes(pecaEncontrada._id)) {
        toggleSelecionado(pecaEncontrada._id)
        toast.success(`Peça ${codigo} selecionada para devolução!`)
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

  // Atualiza itens selecionados
  useEffect(() => {
    const itensValidos = dadosFiltrados.filter(item => 
      selecionados.includes(item._id) && romaneio.some(doc => doc._id === item.docId)
    )
    setSelectedItems(itensValidos)
  }, [selecionados, dadosFiltrados, romaneio])

  const toggleSelecionado = useCallback((id) => {
    setSelecionados(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }, [])

  const handleStatusPecaChange = (id, value) => {
    setStatusPecas(prev => ({ ...prev, [id]: value }))
  }

  const handleEstadoPecaChange = (id, value) => {
    setEstadoPecas(prev => ({ ...prev, [id]: value }))
  }

  const abrirModal = () => {
    if (selecionados.length === 0) {
      toast.warning('Selecione pelo menos uma peça para devolução')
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
      const tecnico = tecnicos.find(t => 
        t.EngineerName?.toLowerCase() === nomeTecnico
      )

      if (!tecnico?.email) {
        throw new Error('Técnico não encontrado ou sem e-mail cadastrado')
      }

      const code = Math.floor(100000 + Math.random() * 900000).toString()
      setVerificationCode(code)

      const res = await fetch('/api/enviar-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: tecnico.email,
          subject: `Código de Devolução de Peças - ${new Date().toLocaleString()}`,
          text: `Código: ${code}\n\nPeças para devolução:\n${
            selectedItems.map(i => 
              `${i.SvcOrderNo} - ${i.PartCode}: ${i.PartDesc}\n` +
              `Status: ${i.statusPeca}, Estado: ${i.estadoPeca}`
            ).join('\n')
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
    console.log('🔐 Iniciando processo de devolução...')
    console.log('🔐 Código inserido:', codigoInput)
    console.log('🔐 Código esperado:', verificationCode)
    console.log('🔐 Items selecionados:', selectedItems.length)
    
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

      console.log('🔐 Items válidos para atualização:', itensValidos.length)
      console.log('🔐 Detalhes dos items:', itensValidos.map(item => ({
        docId: item.docId,
        partIndex: item.partIndex,
        PartCode: item.PartCode,
        statusAtual: item.status,
        statusPecaSelecionado: statusPecas[item._id] || 'NOVA',
        estadoPecaSelecionado: estadoPecas[item._id] || 'BOA'
      })))

      if (itensValidos.length === 0) {
        throw new Error('Nenhuma peça válida para atualização')
      }

      console.log('🔐 Iniciando atualizações...')
      // Fazer uma chamada por peça, atualizando múltiplos campos de uma vez
      const resultados = await Promise.allSettled(
        itensValidos.map(item => {
          const changes = {
            status: 'devolvida',
            statusPeca: statusPecas[item._id] || 'NOVA',
            estadoPeca: estadoPecas[item._id] || 'BOA'
          }
          console.log('📤 Atualizando peça:', {
            atendimentoId: item.docId,
            pecaId: item.PecaId,
            partCode: item.PartCode,
            changes
          })
          return atualizarPecaCampos({
            id: item.docId,
            partCode: item.PartCode,
            pecaId: item.PecaId,
            changes
          })
        })
      )

      console.log('🔐 Resultados das atualizações:', resultados.map((r, i) => ({
        index: i,
        status: r.status,
        value: r.status === 'fulfilled' ? r.value : r.reason
      })))

      const atualizacoesComErro = resultados
        .map((r, idx) => ({ r, idx, item: itensValidos[idx] }))
        .filter(x => x.r.status === 'rejected')
      if (atualizacoesComErro.length > 0) {
        console.error('❌ Erros em atualizações:', atualizacoesComErro)
        const msgDetalhe = atualizacoesComErro.slice(0,5).map(x => {
          const reason = x.r.reason?.message || String(x.r.reason)
          return `${x.item?.SvcOrderNo || x.item?.docId} - ${x.item?.PartCode}: ${reason}`
        }).join(' | ')
        const somenteNoOp = atualizacoesComErro.every(x => (x.r.reason?.message || '').includes('Nenhum campo válido'))
        const houveSucessos = resultados.some(r => r.status === 'fulfilled')
        if (somenteNoOp || houveSucessos) {
          toast.warn(`Algumas peças não foram atualizadas: ${msgDetalhe}`)
        } else {
          throw new Error(`${atualizacoesComErro.length} atualizações falharam: ${msgDetalhe}`)
        }
      }

      console.log('🔄 Recarregando dados após devolução...')
      await carregarPecas()
      
      console.log('✅ Processo de devolução concluído com sucesso')
      // Enviar e-mail de confirmação de devolução ao técnico
      try {
        const primeiroItem = itensValidos[0]
        const nomeTecnico = primeiroItem.EngineerName?.toLowerCase()
        const tecnico = tecnicos.find(t => t.EngineerName?.toLowerCase() === nomeTecnico)

        if (tecnico?.email) {
          const dataStr = new Date().toLocaleDateString('pt-BR')
          const pecasTexto = itensValidos
            .map(i => `${i.SvcOrderNo} - ${i.PartCode}: ${i.PartDesc} | StatusPeca: ${statusPecas[i._id] || 'NOVA'} | EstadoPeca: ${estadoPecas[i._id] || 'BOA'}`)
            .join('\n')

          const resConf = await fetch('/api/enviar-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: tecnico.email,
              subject: `Confirmação de devolução de peças ${dataStr}`,
              text: `As seguintes peças foram devolvidas:\n\n${pecasTexto}\n\nData: ${new Date().toLocaleString('pt-BR')}`
            })
          })

          if (!resConf.ok) {
            console.warn('Falha ao enviar e-mail de confirmação de devolução ao técnico')
            toast.warn('Peças devolvidas, mas não foi possível enviar o e-mail de confirmação.')
          }
        } else {
          console.warn('Técnico sem e-mail cadastrado para confirmação de devolução')
        }
      } catch (e) {
        console.error('Erro ao enviar e-mail de confirmação de devolução:', e)
        toast.warn('Peças devolvidas, mas ocorreu um erro ao enviar o e-mail de confirmação.')
      }

      setSelecionados([])
      setShowModal(false)
      setErroCodigo('')
      setStatusPecas({})
      setEstadoPecas({})
      
      toast.success(`${itensValidos.length} peça(s) devolvida(s) com sucesso!`, { 
        autoClose: 3000 
      })
    } catch (error) {
      console.error('❌ Erro na devolução:', error)
      setErroCodigo(error.message)
      toast.error(`Falha na devolução: ${error.message}`)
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
              Bipar o código da peça para selecioná-la automaticamente para devolução. 
              Apenas peças visíveis nos filtros atuais serão reconhecidas.
            </p>
          </div>
        </div>
      </div>
      
      {/* Seção de Filtros Estilizada */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">Filtrar Peças</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4">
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
              <option value="entregue">Entregues</option>
              <option value="devolvida">Devolvidas</option>
            </select>
          </div>

          {/* Filtro Status da Peça */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Status da Peça</label>
            <select
              value={filtroStatusPeca}
              onChange={(e) => setFiltroStatusPeca(e.target.value)}
              className="w-full p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
            >
              <option value="todos">Todos Status</option>
              <option value="NOVA">Nova</option>
              <option value="USADA">Usada</option>
            </select>
          </div>

          {/* Filtro Estado da Peça */}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Estado da Peça</label>
            <select
              value={filtroEstadoPeca}
              onChange={(e) => setFiltroEstadoPeca(e.target.value)}
              className="w-full p-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
            >
              <option value="todos">Todos Estados</option>
              <option value="BOA">Boa</option>
              <option value="DANIFICADA">Danificada</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabela */}
      {carregando ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {['OS', 'Código', 'Descrição', 'Técnico', 'Status', 'Status da Peça', 'Estado da Peça', 'Selecionar'].map((header) => (
                  <th key={header} className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dadosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                    Nenhuma peça encontrada com os filtros atuais
                  </td>
                </tr>
              ) : (
                dadosFiltrados.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.SvcOrderNo}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">{item.PartCode}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{item.PartDesc}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{item.EngineerName}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        item.status === 'devolvida' 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {item.status === 'devolvida' ? 'Devolvida' : 'Entregue'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={item.statusPeca}
                        onChange={(e) => handleStatusPecaChange(item._id, e.target.value)}
                        className="w-full p-1.5 text-sm border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 transition-colors"
                        disabled={item.status === 'devolvida'}
                      >
                        <option value="NOVA">NOVA</option>
                        <option value="USADA">USADA</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={item.estadoPeca}
                        onChange={(e) => handleEstadoPecaChange(item._id, e.target.value)}
                        className="w-full p-1.5 text-sm border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 transition-colors"
                        disabled={item.status === 'devolvida'}
                      >
                        <option value="BOA">BOA</option>
                        <option value="DANIFICADA">DANIFICADA</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <input
                        type="checkbox"
                        checked={selecionados.includes(item._id)}
                        onChange={() => toggleSelecionado(item._id)}
                        disabled={item.status === 'devolvida'}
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
            ? `Devolver ${selecionados.length} peça(s) selecionada(s)`
            : 'Devolver Peças'}
        </button>
      </div>

      {/* Modal de confirmação */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Confirmar Devolução</h2>
              
              <div className="mb-6">
                <h3 className="font-medium text-gray-700 mb-3">Peças selecionadas:</h3>
                <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
                  <ul className="divide-y divide-gray-200">
                    {selectedItems.map(item => (
                      <li key={item._id} className="py-3">
                        <div className="font-medium text-gray-900">{item.PartCode} - {item.PartDesc}</div>
                        <div className="text-sm text-gray-600 mt-1">OS: {item.SvcOrderNo}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          Status: <span className="font-medium">{statusPecas[item._id] || 'NOVA'}</span>, 
                          Estado: <span className="font-medium">{estadoPecas[item._id] || 'BOA'}</span>
                        </div>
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
                  {enviandoEmail ? 'Enviando Código...' : 'Solicitar Código de Devolução'}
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
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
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
                          : 'bg-blue-600 hover:bg-blue-700 transition-colors'
                      }`}
                    >
                      {salvandoStatus ? 'Processando...' : 'Confirmar Devolução'}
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
      )}
    </div>
  )
}