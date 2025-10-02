export default function ModalConfirmacao({ tecnico, onConfirm, onCancel }) {
  if (!tecnico) return null

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-sm w-full shadow-lg space-y-4">
        <h3 className="text-lg font-semibold text-red-700">Confirmar exclusão</h3>
        <p className="text-sm text-gray-600">
          Tem certeza que deseja excluir o técnico{' '}
          <span className="font-semibold">{tecnico.EngineerName}</span>?
        </p>
        <div className="flex justify-end gap-2 pt-4">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 rounded"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded"
          >
            Excluir
          </button>
        </div>
      </div>
    </div>
  )
}
