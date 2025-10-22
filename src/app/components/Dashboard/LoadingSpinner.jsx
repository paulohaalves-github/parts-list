import React from 'react'

const LoadingSpinner = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-md">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <div className="text-center">
            <h2 className="text-lg font-semibold text-gray-900">Carregando Dashboard</h2>
            <p className="text-gray-600">Aguarde enquanto processamos os dados...</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoadingSpinner


