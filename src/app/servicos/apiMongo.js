export const atualizarItemParts = async ({ id, campo, valor, romaneio }) => {
  try {
    console.log('🔧 atualizarItemParts chamado com:', { id, campo, valor })
    
    // Verificação preliminar
    if (!id || !campo) {
      throw new Error('ID e campo são obrigatórios')
    }

    // Verifica se o item existe localmente primeiro
    const itemExistente = romaneio?.find(item => item._id === id)
    if (!itemExistente) {
      console.warn(`Item com ID ${id} não encontrado no romaneio local`)
    }

    let body = {}

    // Verificar se é um campo de EtPartsInfo (ex: EtPartsInfo.0.status)
    if (campo.startsWith('EtPartsInfo.')) {
      console.log('🔧 Processando campo EtPartsInfo:', campo)
      
      // Extrair informações do campo
      const match = campo.match(/EtPartsInfo\.(\d+)\.(.+)/)
      if (!match) {
        throw new Error(`Formato de campo inválido: ${campo}`)
      }
      
      const [, partIndex, fieldName] = match
      console.log('🔧 PartIndex:', partIndex, 'FieldName:', fieldName)
      
      // Obter a EtPartsInfo atual do item
      const currentEtPartsInfo = itemExistente?.EtPartsInfo || []
      console.log('🔧 EtPartsInfo atual:', currentEtPartsInfo)
      
      // Atualizar apenas a peça específica
      const updatedEtPartsInfo = currentEtPartsInfo.map((part, index) => {
        if (index === parseInt(partIndex)) {
          return {
            ...part,
            [fieldName]: valor
          }
        }
        return part
      })
      
      console.log('🔧 EtPartsInfo atualizada:', updatedEtPartsInfo)
      
      body = {
        EtPartsInfo: updatedEtPartsInfo
      }
    } else {
      // Campo simples
      body = {
        [campo]: valor
      }
    }

    console.log('📤 Enviando para API:', body)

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
      let errorData = {}
      try {
        errorData = await response.json()
      } catch (_) {
        const texto = await response.text().catch(() => '')
        errorData = { erro: texto || `HTTP error! status: ${response.status}` }
      }
      console.error('❌ Erro da API:', errorData)
      throw new Error(errorData.erro || errorData.error || `HTTP error! status: ${response.status}`)
    }

    const result = await response.json()
    console.log('✅ Resultado da API:', result)
    return result

  } catch (error) {
    console.error(`❌ Erro ao atualizar item ${id}:`, error)
    throw new Error(`Falha ao atualizar: ${error.message}`)
  }
}

// Atualiza múltiplos campos de uma peça específica em uma única chamada
export const atualizarPecaCampos = async ({ id, partIndex, changes, romaneio }) => {
  try {
    if (!id || typeof partIndex !== 'number' || !changes) {
      throw new Error('Parâmetros inválidos para atualização de peça')
    }

    const itemExistente = romaneio?.find(item => item._id === id)
    if (!itemExistente) {
      throw new Error(`Item ${id} não encontrado no romaneio local`)
    }

    const currentEtPartsInfo = itemExistente?.EtPartsInfo || []

    const targetPart = currentEtPartsInfo[partIndex]
    if (!targetPart?.PartCode) {
      throw new Error('PartCode da peça alvo não encontrado')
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
          PartCode: targetPart.PartCode,
          changes
        }
      }),
      signal: controller.signal
    })

    clearTimeout(timeout)

    if (!response.ok) {
      // tentar obter erro detalhado
      let erroDetalhe = {}
      try {
        erroDetalhe = await response.json()
      } catch (_) {
        const texto = await response.text().catch(() => '')
        erroDetalhe = { erro: texto || `HTTP error! status: ${response.status}` }
      }
      console.error('❌ Erro da API (multi-campos):', erroDetalhe)
      throw new Error(erroDetalhe.erro || erroDetalhe.error || `HTTP error! status: ${response.status}`)
    }

    const result = await response.json()
    return result
  } catch (error) {
    console.error(`❌ Erro ao atualizar peça ${id}#${partIndex}:`, error)
    throw new Error(`Falha ao atualizar peça: ${error.message}`)
  }
}