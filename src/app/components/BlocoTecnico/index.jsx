'use client'

import React, { useState } from 'react'

export default function BlocoTecnico({ nome, linhasIniciais }) {
  const [linhas, setLinhas] = useState(linhasIniciais || [])
  const [formData, setFormData] = useState({
    SvcOrderNo: '',
    AscJobNo: '',
    PartCode: '',
    PartDesc: '',
    WtyType: '',
  })

  const adicionarLinha = () => {
    const novaLinha = {
      SvcOrderNo: formData.SvcOrderNo,
      EsHeaderInfo: { AscJobNo: formData.AscJobNo },
      EtPartsInfo: [
        {
          PartCode: formData.PartCode,
          PartDesc: formData.PartDesc,
          WtyType: formData.WtyType,
        },
      ],
    }

    setLinhas([...linhas, novaLinha])
    setFormData({
      SvcOrderNo: '',
      AscJobNo: '',
      PartCode: '',
      PartDesc: '',
      WtyType: '',
    })
  }

  return (
    <div className="border rounded-xl shadow-lg p-6 bg-gray-100">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">
            Engenheiro: <span className="font-bold text-black">{nome}</span>
        </h3>

        <div className="overflow-x-auto rounded-md border border-gray-300">
            <table className="min-w-full table-auto text-sm">
            <thead className="bg-gray-800 text-white">
                <tr>
                <th className="px-4 py-2 text-left">SvcOrderNo</th>
                <th className="px-4 py-2 text-left">AscJobNo</th>
                <th className="px-4 py-2 text-left">PartCode</th>
                <th className="px-4 py-2 text-left">PartDesc</th>
                <th className="px-4 py-2 text-left">WtyType</th>
                </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
                {linhas.map((linha, i) =>
                linha.EtPartsInfo && linha.EtPartsInfo.length > 0 ? (
                    linha.EtPartsInfo.map((part, j) => (
                    <tr key={`${i}-${j}`} className="hover:bg-gray-100 text-gray-700">
                        <td className="px-4 py-2">{linha.SvcOrderNo}</td>
                        <td className="px-4 py-2">{linha.EsHeaderInfo?.AscJobNo || 'null'}</td>
                        <td className="px-4 py-2">{part.PartCode}</td>
                        <td className="px-4 py-2">{part.PartDesc}</td>
                        <td className="px-4 py-2">{part.WtyType}</td>
                    </tr>
                    ))
                ) : (
                    <tr key={`vazio-${i}`} className="text-gray-400 italic">
                    <td className="px-4 py-2">{linha.SvcOrderNo}</td>
                    <td className="px-4 py-2">{linha.EsHeaderInfo?.AscJobNo || 'null'}</td>
                    <td className="px-4 py-2">null</td>
                    <td className="px-4 py-2">Nenhuma peça inserida</td>
                    <td className="px-4 py-2">null</td>
                    </tr>
                )
                )}
            </tbody>
            </table>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 mt-6">
            {['SvcOrderNo', 'AscJobNo', 'PartCode', 'PartDesc', 'WtyType'].map((campo) => (
            <input
                key={campo}
                type="text"
                placeholder={campo}
                value={formData[campo]}
                onChange={(e) => setFormData({ ...formData, [campo]: e.target.value })}
                className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            ))}
        </div>

        <button
            onClick={adicionarLinha}
            className="mt-4 bg-blue-600 text-white px-5 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
        >
            Adicionar peça
        </button>
    </div>

  )
}