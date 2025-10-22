import React from 'react'

const StatusPecaFilter = ({ statusPeca, onChange }) => {
  const handleChange = (e) => {
    const value = e.target.value === '' ? null : e.target.value
    onChange(value)
  }

  return (
    <div className="flex items-center space-x-4">
      <label className="text-sm font-medium text-gray-700">
        Filtrar por Status da Peça:
      </label>
      <select
        value={statusPeca || ''}
        onChange={handleChange}
        className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
      >
        <option value="">Todos os Status</option>
        <option value="NOVA">Nova</option>
        <option value="USADA">Usada</option>
      </select>
      
      {statusPeca && (
        <button
          onClick={() => onChange(null)}
          className="px-3 py-1 text-xs text-red-600 hover:text-red-800 transition-colors border border-red-300 rounded hover:border-red-400"
        >
          Limpar Filtro
        </button>
      )}
    </div>
  )
}

export default StatusPecaFilter


















