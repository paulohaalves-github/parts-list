import React from 'react'

const DateRangeFilter = ({ dateRange, onChange }) => {
  const handleStartDateChange = (e) => {
    onChange({
      ...dateRange,
      startDate: e.target.value
    })
  }

  const handleEndDateChange = (e) => {
    onChange({
      ...dateRange,
      endDate: e.target.value
    })
  }

  const clearDates = () => {
    onChange({
      startDate: '',
      endDate: ''
    })
  }

  const setPresetRange = (days) => {
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    onChange({
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    })
  }

  return (
    <div className="flex items-center space-x-4">
      {/* Preset buttons */}
      <div className="flex space-x-2">
        <button
          onClick={() => setPresetRange(7)}
          className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
        >
          7 dias
        </button>
        <button
          onClick={() => setPresetRange(30)}
          className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
        >
          30 dias
        </button>
        <button
          onClick={() => setPresetRange(90)}
          className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
        >
          90 dias
        </button>
      </div>

      {/* Date inputs */}
      <div className="flex items-center space-x-2">
        <label className="text-sm text-gray-600">De:</label>
        <input
          type="date"
          value={dateRange.startDate}
          onChange={handleStartDateChange}
          className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      <div className="flex items-center space-x-2">
        <label className="text-sm text-gray-600">Até:</label>
        <input
          type="date"
          value={dateRange.endDate}
          onChange={handleEndDateChange}
          className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* Clear button */}
      {(dateRange.startDate || dateRange.endDate) && (
        <button
          onClick={clearDates}
          className="px-3 py-1 text-xs text-red-600 hover:text-red-800 transition-colors"
        >
          Limpar
        </button>
      )}
    </div>
  )
}

export default DateRangeFilter


