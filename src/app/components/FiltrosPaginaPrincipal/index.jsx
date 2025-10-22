'use client'

import { useState, useMemo, useEffect } from 'react'
import { buscarDadosIpass } from '../../servicos/ipass'
import { formatarDataParaComparacao } from '../../utils'
import DataTable from '../DataTable'

export default function FiltroComBusca({ onResultado, lista }) {
  const [resultadosAPI, setResultadosAPI] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [primeiraConsultaRealizada, setPrimeiraConsultaRealizada] = useState(false)
  const [progressoBusca, setProgressoBusca] = useState(0)
  const [totalConsultas, setTotalConsultas] = useState(0)
  const [cacheDados, setCacheDados] = useState(null)
  const [ultimaBusca, setUltimaBusca] = useState(null)

  const [filtroScheduleDate, setFiltroScheduleDate] = useState('')
  const [selectedEngineers, setSelectedEngineers] = useState([])
  const [uniqueEngineers, setUniqueEngineers] = useState([])

  const buscarDados = async () => {
    const agora = Date.now()
    const cacheValido = 5 * 60 * 1000 // 5 minutos em millisegundos
    
    // Verificar se temos cache válido
    if (cacheDados && ultimaBusca && (agora - ultimaBusca) < cacheValido) {
      console.log('Usando dados do cache')
      setResultadosAPI(cacheDados.resultados)
      setTotalConsultas(cacheDados.totalConsultas)
      setPrimeiraConsultaRealizada(true)
      return
    }

    setCarregando(true)
    setResultadosAPI([])
    setPrimeiraConsultaRealizada(false)
    setFiltroScheduleDate('')
    setSelectedEngineers([])
    setUniqueEngineers([])
    setProgressoBusca(0)
    setTotalConsultas(0) // Inicializar corretamente
    onResultado([])

    try {
      const { resultados, totalConsultas } = await buscarDadosIpass({
        diasRetroativos: 30,
        atrasoMs: 2000,
        onProgresso: (atual, total) => {
          setProgressoBusca(atual)
          if (total) setTotalConsultas(total) // Atualizar totalConsultas durante o progresso
        }
      })

      // Salvar no cache
      setCacheDados({ resultados, totalConsultas })
      setUltimaBusca(agora)
      
      setResultadosAPI(resultados)
      setTotalConsultas(totalConsultas)
      setPrimeiraConsultaRealizada(true)
    } catch (error) {
      console.error('Erro ao buscar dados:', error)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    if (resultadosAPI.length > 0) {
      const engineers = new Set()
      resultadosAPI.forEach(item => {
        const nome = (item.EngineerName || '').trim()
        if (nome) engineers.add(nome)
        else engineers.add('[Sem Engenheiro]')
      })
      setUniqueEngineers(Array.from(engineers).sort())
      setSelectedEngineers([])
    } else {
      setUniqueEngineers([])
      setSelectedEngineers([])
    }
  }, [resultadosAPI])

  const resultadosFiltrados = useMemo(() => {
    let dados = [...resultadosAPI]

    if (filtroScheduleDate) {
      const dataFormatada = formatarDataParaComparacao(filtroScheduleDate)
      dados = dados.filter(item => item.ScheduleDate === dataFormatada)
    }

    if (selectedEngineers.length > 0) {
      dados = dados.filter(item => {
        const nome = (item.EngineerName || '').trim()
        const semEngenheiro = selectedEngineers.includes('[Sem Engenheiro]')
        return (semEngenheiro && nome === '') || selectedEngineers.includes(nome)
      })
    }

    return dados
  }, [resultadosAPI, filtroScheduleDate, selectedEngineers])

  const handleEngineerCheckboxChange = (nome) => {
    setSelectedEngineers(prev =>
      prev.includes(nome)
        ? prev.filter(n => n !== nome)
        : [...prev, nome]
    )
  }

  const progressoPorcentagem = totalConsultas > 0
    ? (progressoBusca / totalConsultas) * 100
    : 0

  const colunasDesejadas = [
    'SvcOrderNo',
    'ReqDate',
    'Model',
    'ScheduleDate',
    'CustName',
    'Engineer',
    'EngineerName',
    'WarrantyType',
    'SvcProduct'
  ]

  const atualizaListDeOS = () => {
    onResultado(Array.isArray(resultadosFiltrados) ? resultadosFiltrados : [resultadosFiltrados])
    setCarregando(false)
  }

  return (
    <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-100 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-end mb-4">
        <div className="sm:col-span-1 flex items-end">
          <button
            onClick={buscarDados}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors shadow-sm"
            disabled={carregando}
          >
{carregando ? 'Buscando...' : cacheDados ? 'Atualizar Dados (últimos 30 dias)' : 'Buscar Dados (últimos 30 dias)'}
          </button>
        </div>
      </div>

      {carregando && (
        <div className="text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
            <p className="text-blue-600 font-medium">
              Buscando dados do GSPN...
            </p>
          </div>
          {totalConsultas > 0 && (
            <>
              <p className="text-blue-600">
                ({progressoBusca} de {totalConsultas} consultas)
              </p>
              <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progressoPorcentagem}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Progresso: {progressoBusca} / {totalConsultas} ({progressoPorcentagem.toFixed(0)}%)
              </p>
            </>
          )}
        </div>
      )}

      {primeiraConsultaRealizada && !carregando && (
        <div className="space-y-4">
          {cacheDados && ultimaBusca && (
            <div className="text-center">
              <p className="text-sm text-green-600 bg-green-50 border border-green-200 rounded-lg py-2 px-4 inline-block">
                ✅ Dados carregados com sucesso! {resultadosAPI.length} registros encontrados
                {ultimaBusca && (
                  <span className="ml-2 text-xs text-green-500">
                    (Cache válido por mais {Math.max(0, Math.floor((5 * 60 * 1000 - (Date.now() - ultimaBusca)) / 1000))}s)
                  </span>
                )}
              </p>
            </div>
          )}
          <div className="flex justify-center mt-10 mb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 w-full max-w-5xl">
            {/* Filtro por Data */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl shadow-sm p-6 min-h-[280px] flex flex-col justify-center-safe hover:shadow-md transition-all">
              <div>
                <label className="block text-sm font-semibold text-blue-900 mb-3">
                  Filtrar por Data de Agendamento
                </label>
                <input
                  type="date"
                  value={filtroScheduleDate}
                  onChange={(e) => setFiltroScheduleDate(e.target.value)}
                  className="w-full rounded-lg border border-blue-300 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 text-sm p-2 bg-white"
                />
              </div>
              <button
                className="mt-6 ml-5 w-96 bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm focus:ring-2 focus:ring-offset-1 focus:ring-blue-400 disabled:opacity-50"
                onClick={atualizaListDeOS}
                disabled={carregando}
              >
                Gerar Romaneio
              </button>
            </div>

            {/* Filtro por Engenheiro */}
            <div className="bg-green-50 border border-green-200 rounded-xl shadow-sm p-6 min-h-[280px] hover:shadow-md transition-all">
              <label className="block text-sm font-semibold text-green-900 mb-3">
                Filtrar por Engenheiro
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto border border-green-200 p-3 rounded-lg bg-white">
                {uniqueEngineers.length > 0 ? (
                  uniqueEngineers.map((eng, idx) => (
                    <div key={idx} className="flex items-center text-sm text-gray-700">
                      <input
                        type="checkbox"
                        id={`eng-${idx}`}
                        checked={selectedEngineers.includes(eng)}
                        onChange={() => handleEngineerCheckboxChange(eng)}
                        className="h-4 w-4 text-green-600 rounded border-gray-300 mr-2"
                      />
                      <label htmlFor={`eng-${idx}`}>{eng}</label>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">Nenhum engenheiro encontrado.</p>
                )}
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {resultadosFiltrados.length > 0 && primeiraConsultaRealizada && lista.length === 0 && (
        <DataTable data={{ EtSvcInfo: { results: resultadosFiltrados } }} columnsToShow={colunasDesejadas} />
      )}

      {primeiraConsultaRealizada && !carregando && resultadosFiltrados.length === 0 && (
        <p className="text-center text-gray-500 mt-4">Nenhum dado para exibir com os filtros aplicados.</p>
      )}

      {!primeiraConsultaRealizada && !carregando && (
        <p className="text-center text-gray-500 mt-4">Clique em "Buscar Dados" para carregar</p> )}
    </div>  
    
)}
