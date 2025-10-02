export const atualizarItemParts = async ({ id, campo, valor, romaneio }) => {
  try {
    // Verificação preliminar
    if (!id || !campo) {
      throw new Error('ID e campo são obrigatórios')
    }

    // Verifica se o item existe localmente primeiro
    const itemExistente = romaneio?.find(item => item._id === id)
    if (!itemExistente) {
      console.warn(`Item com ID ${id} não encontrado no romaneio local`)
    }

    // Prepara o corpo da requisição
    const body = {
      [campo]: valor,
      lastUpdated: new Date().toISOString()
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(`/api/parts/${id}`, {
      method: 'PATCH',
      headers: { 
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal
    })

    clearTimeout(timeout)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
    }

    const result = await response.json()
    return result

  } catch (error) {
    console.error(`Erro ao atualizar item ${id}:`, error)
    throw new Error(`Falha ao atualizar: ${error.message}`)
  }
}