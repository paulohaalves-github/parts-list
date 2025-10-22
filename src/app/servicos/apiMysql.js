'use client'

// Atualiza múltiplos campos de uma peça específica (MySQL), por atendimento (id) e PartCode
export const atualizarPecaCampos = async ({ id, partCode, pecaId, changes }) => {
  try {
    if (!id || (!partCode && !pecaId) || !changes) {
      throw new Error('Parâmetros inválidos para atualização de peça')
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(`/api/parts/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        updatePiece: {
          ...(pecaId ? { PecaId: pecaId } : {}),
          ...(partCode ? { PartCode: partCode } : {}),
          changes
        }
      }),
      signal: controller.signal
    })

    clearTimeout(timeout)

    if (!response.ok) {
      let erroDetalhe = {}
      try {
        erroDetalhe = await response.json()
      } catch (_) {
        const texto = await response.text().catch(() => '')
        erroDetalhe = { erro: texto || `HTTP error! status: ${response.status}` }
      }
      throw new Error(erroDetalhe.erro || erroDetalhe.error || `HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    throw new Error(`Falha ao atualizar peça (MySQL): ${error.message}`)
  }
}


