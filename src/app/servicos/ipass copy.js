// ./servicos/ipass.js

import { formatarDataParaAPI, gerarPac, sleep } from '../utils'


const headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'insomnia/11.2.0',
    Authorization: 'Bearer 7b57825d-9349-393d-b4d6-9efc9aeb076c',
    cookie: 'sap-usercontext=sap-client%3D100;'
}

    
export async function buscarDadosIpass({ diasRetroativos = 30, atrasoMs = 4500, onProgresso }) {
  const allResults = []
  const hoje = new Date()
  let dataAtualFimPeriodo = new Date(hoje)
  const limiteDataInicio = new Date()
  limiteDataInicio.setDate(hoje.getDate() - diasRetroativos)

  const periodosDeConsulta = []

  while (dataAtualFimPeriodo >= limiteDataInicio) {
    const dataInicioPeriodo = new Date(dataAtualFimPeriodo)
    dataInicioPeriodo.setDate(dataInicioPeriodo.getDate() - 6)

    if (dataInicioPeriodo < limiteDataInicio) {
      dataInicioPeriodo.setTime(limiteDataInicio.getTime())
    }

    periodosDeConsulta.push({ start: new Date(dataInicioPeriodo), end: new Date(dataAtualFimPeriodo) })
    dataAtualFimPeriodo.setDate(dataInicioPeriodo.getDate() - 1)
  }

  const totalConsultas = periodosDeConsulta.length

  for (let i = totalConsultas - 1; i >= 0; i--) {
    const periodo = periodosDeConsulta[i]
    const reqDateFrom = formatarDataParaAPI(periodo.start)
    const reqDateTo = formatarDataParaAPI(periodo.end)
    const pacTimestamp = gerarPac()

    const body = JSON.stringify({
      IsCommonHeader: {
        Company: 'C820',
        AscCode: '2414679',
        Lang: 'EN',
        Country: 'BR',
        Pac: pacTimestamp
      },
      IsBasicCond: {
        AscCode: '2414679',
        ReqDateFrom: reqDateFrom,
        ReqDateTo: reqDateTo
      },
      IsAdvCond: {
        StReason: 'HE005'
      }
    })

    const options = {
      method: 'POST',
      headers ,
      body
    }

    try {
        
      const res = await fetch('https://latam.ipaas.samsung.com/latam/gcic/GetSOList/1.0/ImportSet', options)

      if (!res.ok) {
        const text = await res.text()
        console.error(`Erro ${res.status} na consulta de ${reqDateFrom} a ${reqDateTo}: ${text}`)
        continue
      }

      const json = await res.json()
      if (json?.EtSvcInfo?.results) {
        allResults.push(...json.EtSvcInfo.results)
      } else {
        console.warn(`Resposta inesperada de ${reqDateFrom} a ${reqDateTo}:`, json)
      }
    } catch (err) {
      console.error(`Erro ao buscar dados entre ${reqDateFrom} e ${reqDateTo}:`, err)
    }

    onProgresso?.(totalConsultas - i)

    if (i < totalConsultas - 1) {
      await sleep(atrasoMs)
    }
  }

  return {
    resultados: allResults,
    totalConsultas
  }
}


export async function GetSOInfoAll(srvOrder) {
    const pacTimestamp = gerarPac()

    const body = JSON.stringify({
      IsCommonHeader: {
        Company: 'C820',
        AscCode: '2414679',
        Lang: 'EN',
        Country: 'BR',
        Pac: pacTimestamp
      },
      IvSvcOrderNo: srvOrder

    })

  const options = {
      method: 'POST',
      headers ,
      body
    }


    try {
        
      const res = await fetch('https://latam.ipaas.samsung.com/latam/gcic/GetSOInfoAll/1.0/ImportSet', options)

      if (!res.ok) {
        const text = await res.text()
        console.error(`Erro ${res.status} na consulta de ${reqDateFrom} a ${reqDateTo}: ${text}`)
        
      }

      const json = await res.json()
      if (json?.EtSvcInfo?.results) {
        allResults.push(...json.EtSvcInfo.results)
      } else {
        console.warn(`Resposta inesperada de ${reqDateFrom} a ${reqDateTo}:`, json)
      }
    } catch (err) {
      console.error(`Erro ao buscar dados entre ${reqDateFrom} e ${reqDateTo}:`, err)
    }

    onProgresso?.(totalConsultas - i)

    if (i < totalConsultas - 1) {
      await sleep(atrasoMs)
    }
  

    return {
      resultados: allResults,
      totalConsultas
    }

}