export default function TabelaTecnicos({ tecnicos, editando, editarCampo, salvarTecnico, setTecnicoParaExcluir, carregando }) {
  if (carregando) {
    return <p className="text-center text-gray-600 py-4">Carregando técnicos...</p>
  }

  return (
    <div className="overflow-x-auto border rounded-lg shadow bg-white">
      <table className="min-w-full table-auto text-sm">
        <thead className="bg-blue-100 text-blue-900 font-semibold">
          <tr>
            <th className="border px-3 py-2 text-left">Engineer</th>
            <th className="border px-3 py-2 text-left">Nome</th>
            <th className="border px-3 py-2 text-left">CPF</th>
            <th className="border px-3 py-2 text-left">E-mail</th>
            <th className="border px-3 py-2 text-center">Ação</th>
          </tr>
        </thead>
        <tbody>
          {tecnicos.map((tec) => {
            const edit = editando[tec._id] || {}
            return (
              <tr key={tec._id} className="hover:bg-blue-50 transition text-left">
                <td className="border px-3 py-2">{tec.Engineer}</td>
                <td className="border px-3 py-2">{tec.EngineerName}</td>
                <td className="border px-3 py-2">
                  <input
                    type="text"
                    value={edit.cpf ?? tec.cpf ?? ''}
                    onChange={(e) => editarCampo(tec._id, 'cpf', e.target.value)}
                    className="border px-2 py-1 w-full rounded"
                  />
                </td>
                <td className="border px-3 py-2">
                  <input
                    type="email"
                    value={edit.email ?? tec.email ?? ''}
                    onChange={(e) => editarCampo(tec._id, 'email', e.target.value)}
                    className="border px-2 py-1 w-full rounded"
                  />
                </td>
                <td className="border px-3 py-2 text-center space-x-1">
                  <button onClick={() => salvarTecnico(tec._id)} className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded text-sm">
                    Salvar
                  </button>
                  <button onClick={() => setTecnicoParaExcluir(tec)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded text-sm">
                    Excluir
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}