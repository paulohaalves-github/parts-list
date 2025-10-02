export default function FormCadastroTecnico({ novoTecnico, setNovoTecnico, onSubmit }) {
  return (
    <div className="border p-4 rounded bg-white shadow max-w-4xl mx-auto space-y-4">
      <h3 className="text-lg font-semibold text-blue-800">Novo técnico</h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
        {['Engineer', 'EngineerName', 'cpf', 'email'].map((campo) => (
          <input
            key={campo}
            type={campo === 'email' ? 'email' : 'text'}
            placeholder={campo}
            value={novoTecnico[campo]}
            onChange={(e) => setNovoTecnico({ ...novoTecnico, [campo]: e.target.value })}
            className="border px-2 py-1 rounded w-full"
          />
        ))}
      </div>
      <div className="text-right pt-2">
        <button onClick={onSubmit} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded shadow">
          Cadastrar Técnico
        </button>
      </div>
    </div>
  )
}