import React from 'react'

const ChartCard = ({ title, data, type, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500',
    indigo: 'bg-indigo-500',
    purple: 'bg-purple-500'
  }

  const getStrokeColor = (colorClass) => {
    const colorMap = {
      'bg-blue-500': '#3b82f6',
      'bg-green-500': '#10b981',
      'bg-yellow-500': '#f59e0b',
      'bg-red-500': '#ef4444',
      'bg-indigo-500': '#6366f1',
      'bg-purple-500': '#8b5cf6'
    }
    return colorMap[colorClass] || '#3b82f6'
  }

  const renderBarChart = () => {
    const maxValue = Math.max(...data.map(item => item.quantidade || 0))
    
    return (
      <div className="space-y-3">
        {data.slice(0, 10).map((item, index) => (
          <div key={index} className="flex items-center space-x-3">
            <div className="w-24 text-sm text-gray-600 truncate" title={item.codigoPeca || item.modelo || item.status}>
              {item.codigoPeca || item.modelo || item.status}
            </div>
            <div className="flex-1 bg-gray-200 rounded-full h-4 relative">
              <div
                className={`h-4 rounded-full ${colorClasses[color]} transition-all duration-500`}
                style={{ width: `${maxValue > 0 ? (item.quantidade / maxValue) * 100 : 0}%` }}
              />
              <span className="absolute right-2 top-0 text-xs text-white font-medium leading-4">
                {item.quantidade}
              </span>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const renderPieChart = () => {
    const total = data.reduce((sum, item) => sum + (item.quantidade || 0), 0)
    const colors = ['bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-red-500', 'bg-indigo-500', 'bg-purple-500']
    
    return (
      <div className="space-y-4">
        <div className="flex justify-center">
          <div className="relative w-48 h-48">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              {data.map((item, index) => {
                const percentage = total > 0 ? (item.quantidade / total) * 100 : 0
                const strokeDasharray = `${percentage} ${100 - percentage}`
                const strokeDashoffset = data.slice(0, index).reduce((sum, prevItem) => 
                  sum - (total > 0 ? (prevItem.quantidade / total) * 100 : 0), 0
                )
                
                return (
                  <circle
                    key={index}
                    cx="50"
                    cy="50"
                    r="15.915"
                    fill="transparent"
                    stroke={getStrokeColor(colors[index % colors.length])}
                    strokeWidth="8"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-500"
                  />
                )
              })}
            </svg>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {data.map((item, index) => (
            <div key={index} className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${colors[index % colors.length]}`} />
              <span className="text-sm text-gray-600 flex-1">{item.status}</span>
              <span className="text-sm font-medium text-gray-900">{item.quantidade}</span>
              <span className="text-xs text-gray-500">
                ({total > 0 ? ((item.quantidade / total) * 100).toFixed(1) : 0}%)
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderLineChart = () => {
    if (!data || data.length === 0) {
      return <div className="text-center text-gray-500 py-8">Nenhum dado disponível</div>
    }

    const maxValue = Math.max(...data.map(item => item.quantidade || 0))
    const minValue = Math.min(...data.map(item => item.quantidade || 0))
    const range = maxValue - minValue || 1

    return (
      <div className="space-y-4">
        <div className="h-48 relative">
          <svg className="w-full h-full" viewBox="0 0 400 200">
            {/* Grid lines */}
            {[0, 1, 2, 3, 4].map(i => (
              <line
                key={i}
                x1="0"
                y1={i * 40}
                x2="400"
                y2={i * 40}
                stroke="#e5e7eb"
                strokeWidth="1"
              />
            ))}
            
            {/* Line chart */}
            {data.length > 1 && (
              <polyline
                fill="none"
                stroke={getStrokeColor(colorClasses[color])}
                strokeWidth="3"
                points={data.map((item, index) => {
                  const x = (index / (data.length - 1)) * 400
                  const y = 200 - ((item.quantidade - minValue) / range) * 180
                  return `${x},${y}`
                }).join(' ')}
              />
            )}
            
            {/* Data points */}
            {data.map((item, index) => {
              const x = (index / Math.max(data.length - 1, 1)) * 400
              const y = 200 - ((item.quantidade - minValue) / range) * 180
              return (
                <circle
                  key={index}
                  cx={x}
                  cy={y}
                  r="4"
                  fill={getStrokeColor(colorClasses[color])}
                />
              )
            })}
          </svg>
        </div>
        
        {/* X-axis labels */}
        <div className="flex justify-between text-xs text-gray-500">
          {data.slice(0, 5).map((item, index) => (
            <span key={index}>{new Date(item.data).toLocaleDateString('pt-BR')}</span>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <div className="min-h-[200px]">
        {type === 'bar' && renderBarChart()}
        {type === 'pie' && renderPieChart()}
        {type === 'line' && renderLineChart()}
      </div>
    </div>
  )
}

export default ChartCard
