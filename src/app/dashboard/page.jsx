'use client'
import React, { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'

// Componentes do Dashboard
import StatCard from '../components/Dashboard/StatCard'
import ChartCard from '../components/Dashboard/ChartCard'
import TableCard from '../components/Dashboard/TableCard'
import DateRangeFilter from '../components/Dashboard/DateRangeFilter'
import StatusPecaFilter from '../components/Dashboard/StatusPecaFilter'
import StatusFilter from '../components/Dashboard/StatusFilter'
import LoadingSpinner from '../components/Dashboard/LoadingSpinner'
import ProtectedRoute from '../components/ProtectedRoute/index.jsx'

export default function Dashboard() {
  const { user, loading: authLoading, isAuthenticated } = useAuth()
  const router = useRouter()
  
  // Estados
  const [dashboardData, setDashboardData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  })
  const [statusPecaFilter, setStatusPecaFilter] = useState(null)
  const [statusFilter, setStatusFilter] = useState(null)

  // Redirecionar se não autenticado
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [authLoading, isAuthenticated, router])

  // Carregar dados do dashboard
  const loadDashboardData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams()
      if (dateRange.startDate) params.append('startDate', dateRange.startDate)
      if (dateRange.endDate) params.append('endDate', dateRange.endDate)
      if (statusPecaFilter) params.append('statusPeca', statusPecaFilter)
      if (statusFilter) params.append('status', statusFilter)
      
      const response = await fetch(`/api/dashboard?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error('Erro ao carregar dados do dashboard')
      }
      
      const data = await response.json()
      console.log('✅ Dashboard data loaded:', data)
      setDashboardData(data)
    } catch (err) {
      console.error('Erro ao carregar dashboard:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Carregar dados na inicialização e quando o filtro de data mudar
  useEffect(() => {
    if (isAuthenticated) {
      loadDashboardData()
    }
  }, [isAuthenticated, dateRange, statusPecaFilter, statusFilter])

  // Log para debug
  useEffect(() => {
    console.log('🔍 Dashboard state:', { isAuthenticated, loading, error, dashboardData: !!dashboardData })
  }, [isAuthenticated, loading, error, dashboardData])

  // Função para atualizar filtro de data
  const handleDateRangeChange = (newDateRange) => {
    setDateRange(newDateRange)
  }

  // Loading state
  if (authLoading || loading) {
    return <LoadingSpinner />
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
          <div className="text-center">
            <div className="text-red-500 text-5xl mb-4">⚠️</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Erro ao carregar dados</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={loadDashboardData}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!dashboardData) {
    return <LoadingSpinner />
  }

  const { 
    estatisticas, 
    tecnicosOrdenados, 
    statusOrdenados, 
    codigosPecaOrdenados,
    pecasNovasPorTecnico,
    pecasNovasPorCodigoPeca,
    timelineEntregas
  } = dashboardData

  return (
    <ProtectedRoute requiredRoute="/dashboard">
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-gray-600 mt-1">Relatórios e estatísticas das peças</p>
              </div>
            <div className="flex flex-col lg:flex-row lg:items-center space-y-4 lg:space-y-0 lg:space-x-4">
              <DateRangeFilter 
                dateRange={dateRange}
                onChange={handleDateRangeChange}
              />
              <StatusFilter
                status={statusFilter}
                onChange={setStatusFilter}
              />
              <StatusPecaFilter
                statusPeca={statusPecaFilter}
                onChange={setStatusPecaFilter}
              />
              <button
                onClick={loadDashboardData}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Atualizar</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Cards de Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total de Peças"
            value={estatisticas.totalPecas}
            icon="📦"
            color="blue"
          />
          <StatCard
            title="Peças Entregues"
            value={estatisticas.pecasEntregues}
            icon="✅"
            color="green"
            percentage={estatisticas.totalPecas > 0 ? (estatisticas.pecasEntregues / estatisticas.totalPecas * 100).toFixed(1) : 0}
          />
          <StatCard
            title="Peças Devolvidas"
            value={estatisticas.pecasDevolvidas}
            icon="↩️"
            color="yellow"
            percentage={estatisticas.totalPecas > 0 ? (estatisticas.pecasDevolvidas / estatisticas.totalPecas * 100).toFixed(1) : 0}
          />
          <StatCard
            title="Peças Pendentes"
            value={estatisticas.pecasPendentes}
            icon="⏳"
            color="red"
            percentage={estatisticas.totalPecas > 0 ? (estatisticas.pecasPendentes / estatisticas.totalPecas * 100).toFixed(1) : 0}
          />
        </div>

        {/* Cards de Status das Peças */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <StatCard
            title="Peças Novas"
            value={estatisticas.pecasNovas}
            icon="🆕"
            color="indigo"
            percentage={estatisticas.totalPecas > 0 ? (estatisticas.pecasNovas / estatisticas.totalPecas * 100).toFixed(1) : 0}
          />
          <StatCard
            title="Peças Usadas"
            value={estatisticas.pecasUsadas}
            icon="🔄"
            color="purple"
            percentage={estatisticas.totalPecas > 0 ? (estatisticas.pecasUsadas / estatisticas.totalPecas * 100).toFixed(1) : 0}
          />
        </div>

        {/* Seção Principal: Peças por Técnico e Código da Peça */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              📊 Peças por Técnico e Código da Peça
              {(dashboardData?.filtroStatusPeca || dashboardData?.filtroStatus) && (
                <span className="ml-2 text-lg text-blue-600">
                  (
                  {dashboardData?.filtroStatus && `Status: ${dashboardData.filtroStatus === 'entregue' ? 'Entregues' : 'Devolvidas'}`}
                  {dashboardData?.filtroStatus && dashboardData?.filtroStatusPeca && ', '}
                  {dashboardData?.filtroStatusPeca && `Status Peça: ${dashboardData.filtroStatusPeca}`}
                  )
                </span>
              )}
            </h2>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <TableCard
              title="Por Técnico e Código da Peça"
              data={pecasNovasPorTecnico}
              type="nested-table"
            />
            <ChartCard
              title="Por Código da Peça (Geral)"
              data={pecasNovasPorCodigoPeca}
              type="bar"
              color="indigo"
            />
          </div>
        </div>

        {/* Gráficos e Tabelas */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <ChartCard
            title="Distribuição por Status"
            data={statusOrdenados}
            type="pie"
          />
          <ChartCard
            title="Timeline de Entregas"
            data={timelineEntregas}
            type="line"
            color="green"
          />
        </div>

        {/* Tabelas Detalhadas */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <TableCard
            title="Desempenho por Técnico"
            data={tecnicosOrdenados}
            type="technician-table"
          />
          <TableCard
            title="Peças por Código"
            data={codigosPecaOrdenados}
            type="partcode-table"
          />
        </div>

        {/* Resumo */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">📋 Resumo Geral</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-gray-600">Total de Técnicos</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardData.totalTecnicos}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-gray-600">Total de Documentos</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardData.totalDocumentos}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-gray-600">Taxa de Entrega</p>
              <p className="text-2xl font-bold text-green-600">
                {estatisticas.totalPecas > 0 ? 
                  `${(estatisticas.pecasEntregues / estatisticas.totalPecas * 100).toFixed(1)}%` : 
                  '0%'
                }
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
    </ProtectedRoute>
  )
}
