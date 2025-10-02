// ./utils/index.js

export const formatarDataParaAPI = (date) => {
  const y = date.getFullYear()
  const m = (date.getMonth() + 1).toString().padStart(2, '0')
  const d = date.getDate().toString().padStart(2, '0')
  return `${y}${m}${d}`
}

export const formatarDataParaComparacao = (dataStr) => dataStr.replace(/-/g, '')

export const gerarPac = () => {
  const now = new Date()
  const pad = (n) => n.toString().padStart(2, '0')
  const y = now.getFullYear()
  const M = pad(now.getMonth() + 1)
  const d = pad(now.getDate())
  const h = pad(now.getHours())
  const m = pad(now.getMinutes())
  const s = pad(now.getSeconds())
  return `${y}${M}${d}${h}${m}${s}`
}

export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))
