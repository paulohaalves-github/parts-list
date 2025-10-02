'use client'

import React, { useEffect, useState } from 'react'
import FormCadastroTecnico from '../../../components/FormCadastroTecnico'
import TabelaTecnicos from '../../../components/TabelaTecnicos'
import ModalConfirmacao from '../../../components/ModalConfirmacao'
import ToastSucesso from '../../../components/ToastSucesso'

export default function CadastroTecnicos() {
  const [tecnicos, setTecnicos] = useState([])
  const [editando, setEditando] = useState({})
  const [carregando, setCarregando] = useState(true)
  const [novoTecnico, setNovoTecnico] = useState({
    Engineer: '',
    EngineerName: '',
    cpf: '',
    email: ''
  })
  const [mensagemToast, setMensagemToast] = useState('')
  const [tecnicoParaExcluir, setTecnicoParaExcluir] = useState(null)

  useEffect(() => {
    const carregar = async () => {
      const res = await fetch('/api/tecnicos')
      const dados = await res.json()
      setTecnicos(dados)
      setCarregando(false)
    }
    carregar()
  }, [])

  const editarCampo = (id, campo, valor) => {
    setEditando((prev) => ({
      ...prev,
      [id]: { ...prev[id], [campo]: valor }
    }))
  }

  const salvarTecnico = async (id) => {
    const dados = editando[id]
    if (!dados) return

    await fetch(`/api/tecnicos/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    })

    setTecnicos((prev) =>
      prev.map((t) => (t._id === id ? { ...t, ...dados } : t))
    )

    const copia = { ...editando }
    delete copia[id]
    setEditando(copia)
    setMensagemToast('Técnico atualizado com sucesso!')
    setTimeout(() => setMensagemToast(''), 4000)
  }

  const excluirTecnico = async (id) => {
    await fetch(`/api/tecnicos/${id}`, { method: 'DELETE' })
    setTecnicos((prev) => prev.filter((t) => t._id !== id))
    setTecnicoParaExcluir(null)
    setMensagemToast('Técnico excluído com sucesso!')
    setTimeout(() => setMensagemToast(''), 4000)
  }

  const cadastrarNovo = async () => {
    const { Engineer, EngineerName, cpf, email } = novoTecnico
    if (!Engineer || !EngineerName) return

    const existeDuplicado = tecnicos.some((tec) => tec.Engineer === Engineer || tec.cpf === cpf)
    if (existeDuplicado) {
      setMensagemToast('Erro: Técnico com mesmo Engineer ou CPF já cadastrado!')
      setTimeout(() => setMensagemToast(''), 4000)
      return
    }

    const res = await fetch('/api/tecnicos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(novoTecnico)
    })
    const novo = await res.json()
    if (res.ok) {
      setTecnicos((prev) => [...prev, novo])
      setNovoTecnico({ Engineer: '', EngineerName: '', cpf: '', email: '' })
      setMensagemToast('Técnico cadastrado com sucesso!')
      setTimeout(() => setMensagemToast(''), 4000)
    }
  }

  return (
    <div className="p-6 space-y-6 min-h-screen bg-[#f9fafb]">
      <h2 className="text-2xl font-bold text-center text-blue-800">
        Cadastro de Técnicos
      </h2>

      <FormCadastroTecnico novoTecnico={novoTecnico} setNovoTecnico={setNovoTecnico} onSubmit={cadastrarNovo} />

      <TabelaTecnicos
        tecnicos={tecnicos}
        editando={editando}
        editarCampo={editarCampo}
        salvarTecnico={salvarTecnico}
        setTecnicoParaExcluir={setTecnicoParaExcluir}
        carregando={carregando}
      />

      <ModalConfirmacao
        tecnico={tecnicoParaExcluir}
        onConfirm={() => excluirTecnico(tecnicoParaExcluir._id)}
        onCancel={() => setTecnicoParaExcluir(null)}
      />

      <ToastSucesso mensagem={mensagemToast} />
    </div>
  )
}