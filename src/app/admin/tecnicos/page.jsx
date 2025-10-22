'use client'
import React, { useState, useEffect } from 'react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import ProtectedRoute from '../../components/ProtectedRoute/index.jsx'

export default function AdminTecnicos() {
  const [tecnicos, setTecnicos] = useState([])
  const [loading, setLoading] = useState(true)
  const [novoTecnico, setNovoTecnico] = useState({ 
    nome: '', 
    engineer_code: '', 
    engineer_name: '', 
    email: '', 
    cpf: '' 
  })
  const [enviando, setEnviando] = useState(false)
  const [editandoTecnico, setEditandoTecnico] = useState(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)

  // Carregar técnicos
  const carregarTecnicos = async () => {
    try {
      console.log('🔍 Carregando técnicos...')
      const res = await fetch('/api/tecnicos')
      console.log('📊 Response status:', res.status)
      console.log('📊 Response ok:', res.ok)
      
      if (!res.ok) {
        const errorText = await res.text()
        console.error('❌ Error response:', errorText)
        throw new Error(`Falha ao carregar técnicos: ${res.status} ${res.statusText}`)
      }
      
      const dados = await res.json()
      console.log('✅ Dados carregados:', dados)
      setTecnicos(dados)
    } catch (error) {
      console.error('Erro ao carregar técnicos:', error)
      toast.error(`Erro ao carregar técnicos: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarTecnicos()
  }, [])

  // Adicionar novo técnico
  const adicionarTecnico = async (e) => {
    e.preventDefault()
    
    // Validar campos obrigatórios
    const nome = novoTecnico.nome?.trim()
    const engineerCode = novoTecnico.engineer_code?.trim()
    const engineerName = novoTecnico.engineer_name?.trim()
    const email = novoTecnico.email?.trim()
    const cpf = novoTecnico.cpf?.trim()
    
    if (!nome || !engineerCode || !engineerName || !email || !cpf) {
      toast.error('Todos os campos são obrigatórios')
      return
    }

    setEnviando(true)
    try {
      const res = await fetch('/api/tecnicos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(novoTecnico),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.erro || 'Erro ao adicionar técnico')
      }

      toast.success('Técnico adicionado com sucesso!')
      setNovoTecnico({ nome: '', engineer_code: '', engineer_name: '', email: '', cpf: '' })
      setMostrarFormulario(false)
      carregarTecnicos()
    } catch (error) {
      console.error('Erro ao adicionar técnico:', error)
      toast.error(error.message)
    } finally {
      setEnviando(false)
    }
  }

  // Editar técnico
  const editarTecnico = async (e) => {
    e.preventDefault()
    
    // Validar campos obrigatórios (considerando null como vazio)
    const nome = editandoTecnico.nome?.trim()
    const engineerCode = editandoTecnico.Engineer?.trim()
    const engineerName = editandoTecnico.EngineerName?.trim()
    const email = editandoTecnico.email?.trim()
    const cpf = editandoTecnico.cpf?.trim()
    
    if (!nome || !engineerCode || !engineerName || !email || !cpf) {
      toast.error('Todos os campos são obrigatórios')
      return
    }

    setEnviando(true)
    try {
      const res = await fetch('/api/tecnicos', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: editandoTecnico._id,
          nome: editandoTecnico.nome,
          engineer_code: editandoTecnico.Engineer,
          engineer_name: editandoTecnico.EngineerName,
          email: editandoTecnico.email,
          cpf: editandoTecnico.cpf,
          ativo: true
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.erro || 'Erro ao editar técnico')
      }

      toast.success('Técnico editado com sucesso!')
      setEditandoTecnico(null)
      carregarTecnicos()
    } catch (error) {
      console.error('Erro ao editar técnico:', error)
      toast.error(error.message)
    } finally {
      setEnviando(false)
    }
  }

  // Excluir técnico
  const excluirTecnico = async (id) => {
    if (!confirm('Tem certeza que deseja excluir este técnico?')) {
      return
    }

    try {
      const res = await fetch(`/api/tecnicos?id=${id}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.erro || 'Erro ao excluir técnico')
      }

      toast.success('Técnico excluído com sucesso!')
      carregarTecnicos()
    } catch (error) {
      console.error('Erro ao excluir técnico:', error)
      toast.error(error.message)
    }
  }

  // Iniciar edição
  const iniciarEdicao = (tecnico) => {
    setEditandoTecnico({
      _id: tecnico._id,
      nome: tecnico.nome || '',
      Engineer: tecnico.Engineer || '',
      EngineerName: tecnico.EngineerName || '',
      email: tecnico.email || '',
      cpf: tecnico.cpf || ''
    })
  }

  // Cancelar edição
  const cancelarEdicao = () => {
    setEditandoTecnico(null)
  }

  // Formatar CPF
  const formatarCPF = (cpf) => {
    return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
  }

  // Validar CPF
  const validarCPF = (cpf) => {
    cpf = cpf.replace(/[^\d]/g, '')
    if (cpf.length !== 11) return false
    
    // Validação básica de CPF
    if (/^(\d)\1{10}$/.test(cpf)) return false
    
    let soma = 0
    for (let i = 0; i < 9; i++) {
      soma += parseInt(cpf.charAt(i)) * (10 - i)
    }
    let resto = 11 - (soma % 11)
    if (resto === 10 || resto === 11) resto = 0
    if (resto !== parseInt(cpf.charAt(9))) return false
    
    soma = 0
    for (let i = 0; i < 10; i++) {
      soma += parseInt(cpf.charAt(i)) * (11 - i)
    }
    resto = 11 - (soma % 11)
    if (resto === 10 || resto === 11) resto = 0
    if (resto !== parseInt(cpf.charAt(10))) return false
    
    return true
  }

  return (
    <ProtectedRoute allowedRoles={['superadmin']}>
      <div className="container mx-auto p-6">
        <ToastContainer position="top-right" autoClose={3000} />
        
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Administração de Técnicos</h1>
          <p className="text-gray-600">Gerencie os técnicos cadastrados no sistema</p>
        </div>

        {/* Botão para mostrar formulário */}
        {!mostrarFormulario && !editandoTecnico && (
          <div className="mb-6">
            <button
              onClick={() => setMostrarFormulario(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Adicionar Novo Técnico
            </button>
          </div>
        )}

        {/* Formulário para adicionar técnico */}
        {mostrarFormulario && !editandoTecnico && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Adicionar Novo Técnico</h2>
            <form onSubmit={adicionarTecnico} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={novoTecnico.nome}
                  onChange={(e) => setNovoTecnico({ ...novoTecnico, nome: e.target.value })}
                  placeholder="Nome completo do técnico"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Engineer Code *</label>
                <input
                  type="text"
                  value={novoTecnico.engineer_code}
                  onChange={(e) => setNovoTecnico({ ...novoTecnico, engineer_code: e.target.value })}
                  placeholder="Código do engenheiro"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Engineer Name *</label>
                <input
                  type="text"
                  value={novoTecnico.engineer_name}
                  onChange={(e) => setNovoTecnico({ ...novoTecnico, engineer_name: e.target.value })}
                  placeholder="Nome do engenheiro"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={novoTecnico.email}
                  onChange={(e) => setNovoTecnico({ ...novoTecnico, email: e.target.value })}
                  placeholder="email@exemplo.com"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CPF *</label>
                <input
                  type="text"
                  value={novoTecnico.cpf}
                  onChange={(e) => {
                    const cpf = e.target.value.replace(/[^\d]/g, '')
                    setNovoTecnico({ ...novoTecnico, cpf })
                  }}
                  placeholder="000.000.000-00"
                  maxLength="14"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div className="flex items-end space-x-2">
                <button
                  type="submit"
                  disabled={enviando}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {enviando ? 'Adicionando...' : 'Adicionar'}
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarFormulario(false)}
                  className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Formulário para editar técnico */}
        {editandoTecnico && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Editar Técnico</h2>
            <form onSubmit={editarTecnico} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={editandoTecnico.nome || ''}
                  onChange={(e) => setEditandoTecnico({ ...editandoTecnico, nome: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Engineer Code *</label>
                <input
                  type="text"
                  value={editandoTecnico.Engineer || ''}
                  onChange={(e) => setEditandoTecnico({ ...editandoTecnico, Engineer: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Engineer Name *</label>
                <input
                  type="text"
                  value={editandoTecnico.EngineerName || ''}
                  onChange={(e) => setEditandoTecnico({ ...editandoTecnico, EngineerName: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={editandoTecnico.email || ''}
                  onChange={(e) => setEditandoTecnico({ ...editandoTecnico, email: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CPF *</label>
                <input
                  type="text"
                  value={editandoTecnico.cpf || ''}
                  onChange={(e) => {
                    const cpf = e.target.value.replace(/[^\d]/g, '')
                    setEditandoTecnico({ ...editandoTecnico, cpf })
                  }}
                  maxLength="14"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={enviando}
                  required
                />
              </div>
              <div className="flex items-end space-x-2">
                <button
                  type="submit"
                  disabled={enviando}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {enviando ? 'Salvando...' : 'Salvar'}
                </button>
                <button
                  type="button"
                  onClick={cancelarEdicao}
                  className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Lista de técnicos */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold">Técnicos Cadastrados ({tecnicos.length})</h2>
          </div>
          
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p>Carregando técnicos...</p>
            </div>
          ) : tecnicos.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nome
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Engineer Code
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Engineer Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CPF
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Data de Cadastro
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tecnicos.map((tecnico) => (
                    <tr key={tecnico._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {tecnico.nome}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tecnico.Engineer || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tecnico.EngineerName || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tecnico.email || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tecnico.cpf ? formatarCPF(tecnico.cpf) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tecnico.created_at ? new Date(tecnico.created_at).toLocaleDateString('pt-BR') : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => iniciarEdicao(tecnico)}
                            className="text-blue-600 hover:text-blue-900"
                            disabled={editandoTecnico}
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => excluirTecnico(tecnico._id)}
                            className="text-red-600 hover:text-red-900"
                            disabled={editandoTecnico}
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <p className="mb-4">Nenhum técnico cadastrado ainda.</p>
              <p className="text-sm">Use o botão "Adicionar Novo Técnico" para começar.</p>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}