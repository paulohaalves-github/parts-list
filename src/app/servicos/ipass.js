// ./servicos/ipass.js
import { formatarDataParaAPI, gerarPac, sleep } from '../utils'

const Token_Ipass = process.env.NEXT_PUBLIC_TOKEN_IPASS || ''
const AscCodeLoja = process.env.NEXT_PUBLIC_ASCCODE || ''

const headers = {
  'Content-Type': 'application/json',
  'User-Agent': 'insomnia/11.2.0',
  Authorization: Token_Ipass,
  cookie: 'sap-usercontext=sap-client%3D100;'
}

// 🚀 Função principal para buscar dados em blocos de 7 dias, retroativos até 30 dias atrás
export async function buscarDadosIpass({
  diasRetroativos = 30,
  atrasoMs = 2000,
  tentativas = 3,
  onProgresso
}) {
  const hoje = new Date()
  const dataInicio = new Date(hoje)
  dataInicio.setDate(dataInicio.getDate() - (diasRetroativos - 1)) // ex: 30 dias atrás

  const periodos = gerarPeriodos(dataInicio, hoje)
  const resultados = []
  const periodosComErro = []

  const totalConsultas = periodos.length
  const tempoInicio = Date.now()

  for (let i = 0; i < totalConsultas; i++) {
    const periodo = periodos[i]

    if (periodo.start >= hoje) {
      continue
    } 
    try {
      const resultado = await tentarComRetries(() => consultarPeriodo(periodo), tentativas)
      if (resultado?.length) resultados.push(...resultado)
    } catch (err) {
      console.error(`❌ Erro no período ${formatar(periodo.start)} a ${formatar(periodo.end)}:`, err.message)
      periodosComErro.push(periodo)
    }

    onProgresso?.(i + 1, totalConsultas)
    if (i < totalConsultas - 1) await sleep(atrasoMs)
  }

  return {
    resultados,
    totalConsultas,
    periodosComErro,
    tempoTotalMs: Date.now() - tempoInicio
  }
}

// 📆 Gera períodos sucessivos de até 7 dias, retrocedendo no tempo a partir da data final
function gerarPeriodos(inicio, fim) {
  const periodos = []
  let inicioPeriodo = new Date(inicio)

  while (inicioPeriodo <= fim) {
    const fimPeriodo = new Date(inicioPeriodo)
    fimPeriodo.setDate(fimPeriodo.getDate() + 6)

    // Se ultrapassar a data final, ajusta o fim do período
    if (fimPeriodo > fim) {
      fimPeriodo.setTime(fim.getTime())
    }

    periodos.push({
      start: new Date(inicioPeriodo),
      end: new Date(fimPeriodo)
    })

    // Avança para o próximo bloco de 7 dias
    inicioPeriodo.setDate(inicioPeriodo.getDate() + 7)
  }

 
  return periodos
}


// 🛰️ Consulta a API para o período especificado
async function consultarPeriodo(periodo) {
  const reqDateFrom = formatarDataParaAPI(periodo.start)
  const reqDateTo = formatarDataParaAPI(periodo.end)
  const pacTimestamp = gerarPac()

  const body = JSON.stringify({
    IsCommonHeader: {
      Company: 'C820',
      AscCode: AscCodeLoja,
      Lang: 'EN',
      Country: 'BR',
      Pac: pacTimestamp
    },
    IsBasicCond: {
      AscCode: AscCodeLoja,
      ReqDateFrom: reqDateFrom,
      ReqDateTo: reqDateTo
    },
    IsAdvCond: {
      Status: 'ST025'
    }
  })

  const response = await fetch('https://latam.ipaas.samsung.com/latam/gcic/GetSOList/1.0/ImportSet', {
    method: 'POST',
    headers,
    body
  })

  if (!response.ok) {
    const textoErro = await response.text()
    throw new Error(`Erro ${response.status}: ${textoErro}`)
  }

  const json = await response.json()
  return json?.EtSvcInfo?.results || []
}

// 🔁 Reexecuta função assíncrona até atingir o número de tentativas
async function tentarComRetries(fn, tentativas = 3, delay = 2000) {
  for (let i = 0; i < tentativas; i++) {
    try {
      return await fn()
    } catch (err) {
      if (i === tentativas - 1) throw err
      await sleep(delay)
    }
  }
}

// 🧾 Formata data para visualização em logs
function formatar(date) {
  return date.toLocaleDateString('pt-BR')
}





// função GetSOInfoAll
export async function GetSOInfoAll(IvSvcOrderNo, tentativas = 3) {
  const pacTimestamp = gerarPac()

  const body = JSON.stringify({
    IsCommonHeader: {
      Company: 'C820',
      AscCode: '2414679',
      Lang: 'EN',
      Country: 'BR',
      Pac: pacTimestamp
    },
    IvSvcOrderNo
  })

  const options = {
    method: 'POST',
    headers,
    body
  }

  const url = 'https://latam.ipaas.samsung.com/latam/gcic/GetSOInfoAll/1.0/ImportSet'

  return await tentarComRetries(async () => {
    const res = await fetch(url, options)

    if (!res.ok) {
      const textoErro = await res.text()
      throw new Error(`Erro ${res.status}: ${textoErro}`)
    }

    const json = await res.json()

    if (json?.EtLogInfo) {
      return json
    } else {
      console.warn(`Resposta inesperada para IvSvcOrderNo ${IvSvcOrderNo}`, json)
      return null
    }
  }, tentativas)
}