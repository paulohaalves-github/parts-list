'use client'
import React, { useEffect, useState } from 'react'

export default function LiberarPecas() {
  // Estados principais da aplicação
  const [romaneio, setRomaneio] = useState([]) // Armazena a lista de peças a serem liberadas, carregada do DB.
  const [tecnicos, setTecnicos] = useState([]) // Armazena o cadastro de técnicos.
  const [carregando, setCarregando] = useState(true) // Indica se os dados estão sendo carregados do DB.
  const [dataConsulta, setDataConsulta] = useState(() => {
    // Inicializa a data de consulta com a data atual no formato 'YYYY-MM-DD'.
    const hoje = new Date()
    return hoje.toISOString().split('T')[0]
  })

  // Estados para filtros e seleção na interface
  const [filtroTecnico, setFiltroTecnico] = useState('') // Valor do input de filtro por nome de técnico.
  const [filtroPartCode, setFiltroPartCode] = useState('') // Valor do input de filtro por PartCode.
  const [selecionados, setSelecionados] = useState([]) // Array de IDs das peças atualmente selecionadas.

  // Estados para controle do modal de liberação e processo de entrega
  const [showModal, setShowModal] = useState(false) // Controla a visibilidade do modal de confirmação.
  const [emailEnviado, setEmailEnviado] = useState(false) // Indica se o e-mail com o código de verificação foi enviado.
  const [verificationCode, setVerificationCode] = useState('') // O código de verificação gerado e enviado.
  const [codigoInput, setCodigoInput] = useState('') // O código digitado pelo usuário no modal.
  const [erroCodigo, setErroCodigo] = useState('') // Mensagem de erro para código de verificação inválido.
  const [salvandoStatus, setSalvandoStatus] = useState(false); // Novo estado: indica se o status está sendo salvo no DB.

  /**
   * Função assíncrona para carregar as peças do backend com base na data de consulta.
   * Atualiza o estado 'romaneio' e 'carregando'.
   */
  const carregarPecas = async () => {
    setCarregando(true) // Ativa o estado de carregamento.
    try {
      const res = await fetch(`/api/parts?data=${dataConsulta}`) // Faz a requisição para a API de peças.
      if (!res.ok) {
        // Se a resposta não for OK (ex: 404, 500), lança um erro.
        const errorData = await res.json();
        throw new Error(errorData.message || 'Falha ao carregar peças do servidor.');
      }
      const dados = await res.json() // Converte a resposta para JSON.
      // Assumimos que 'dados' agora inclui um campo 'status' (ex: 'pendente', 'entregue').
      setRomaneio(dados) // Atualiza o estado 'romaneio' com os dados recebidos.
    } catch (e) {
      console.error('Erro ao carregar peças:', e)
      // TODO: Implementar um feedback visual mais amigável ao usuário (ex: toast, modal de erro)
      // em vez de apenas logar no console.
    } finally {
      setCarregando(false) // Desativa o estado de carregamento, independentemente do sucesso ou falha.
    }
  }

  // Efeito colateral para carregar as peças sempre que a 'dataConsulta' mudar.
  useEffect(() => {
    carregarPecas()
  }, [dataConsulta]) // Dependência: 'dataConsulta'.

  // Efeito colateral para carregar todos os técnicos cadastrados uma única vez na montagem do componente.
  useEffect(() => {
    async function carregarTec() {
      try {
        const res = await fetch('/api/tecnicos') // Faz a requisição para a API de técnicos.
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || 'Falha ao carregar técnicos do servidor.');
        }
        const dados = await res.json() // Converte a resposta para JSON.
        setTecnicos(dados) // Atualiza o estado 'tecnicos'.
      } catch (e) {
        console.error('Erro ao carregar técnicos:', e)
        // TODO: Implementar um feedback visual mais amigável ao usuário.
      }
    }
    carregarTec()
  }, []) // Dependência vazia: executa apenas uma vez.

  /**
   * Alterna a seleção de uma peça com base no seu ID.
   * Adiciona o ID se não estiver selecionado, remove se já estiver.
   * @param {string} id - O ID da peça a ser selecionada/desselecionada.
   */
  const toggleSelecionado = (id) => {
    setSelecionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  /**
   * Filtra o 'romaneio' com base nos valores de 'filtroTecnico' e 'filtroPartCode'.
   * Esta é uma variável computada, reavaliada a cada render.
   */
  const dadosFiltrados = romaneio.filter((item) => {
    // Tenta obter o nome do técnico de diferentes propriedades do item.
    const tecnico =
      item.EngineerName ?? item.EsScheInfo?.EngineerName ?? ''
    // Tenta obter o PartCode de diferentes propriedades do item.
    const partCode =
      item.PartCode ?? item.EtPartsInfo?.[0]?.PartCode ?? ''

    // Retorna true se o item corresponder aos filtros (case-insensitive).
    return (
      tecnico.toLowerCase().includes(filtroTecnico.toLowerCase()) &&
      partCode.toLowerCase().includes(filtroPartCode.toLowerCase())
    )
  })

  /**
   * Cria uma lista dos itens completos que estão atualmente selecionados.
   * Esta é uma variável computada, reavaliada a cada render.
   */
  const selectedItems = romaneio.filter((item) =>
    selecionados.includes(item._id)
  )

  /**
   * Abre o modal de liberação, realizando validações prévias.
   * Verifica se há itens selecionados e se todos pertencem ao mesmo técnico.
   */
  const abrirModal = () => {
    if (selecionados.length === 0) {
      // TODO: Substituir alert() por um modal de alerta customizado para melhor UX.
      alert('Selecione ao menos uma peça para liberar.');
      return;
    }

    // Verifica se todos os itens selecionados pertencem ao mesmo técnico.
    // Pega o ID do técnico do primeiro item selecionado.
    const primeiroTecnicoId = selectedItems[0]?.Engineer ?? selectedItems[0]?.EsScheInfo?.Engineer;
    // Verifica se todos os outros itens têm o mesmo ID de técnico.
    const todosDoMesmoTecnico = selectedItems.every(item =>
      (item.Engineer ?? item.EsScheInfo?.Engineer) === primeiroTecnicoId
    );


    //console.log(selecionados)
    if (!todosDoMesmoTecnico) {
      // TODO: Substituir alert() por um modal de alerta customizado.
      alert('Por favor, selecione peças de apenas um técnico por vez para liberação.');
      setSelecionados([]); // Limpa as seleções para evitar confusão.
      return;
    }

    console.log(selectedItems)

    // Abre o modal e reseta seus estados internos.
    setShowModal(true)
    setEmailEnviado(false)
    setVerificationCode('')
    setCodigoInput('')
    setErroCodigo('')
  }

  /**
   * Envia um e-mail com um código de verificação para o técnico responsável pelas peças selecionadas.
   */
  const enviarEmail = async () => {
    // Pega o primeiro item selecionado para obter os dados do técnico.
    const primeiro = selectedItems[0]
    const codigoTecNoRomaneio =
      primeiro.Engineer ?? primeiro.EsScheInfo?.Engineer
    const nomeTecNoRomaneio =
      primeiro.EngineerName ?? primeiro.EsScheInfo?.EngineerName

    // Busca o técnico no estado 'tecnicos' primeiro pelo código.
    let tec = tecnicos.find((t) => t.Engineer === codigoTecNoRomaneio)

    // Se não encontrar pelo código, tenta buscar pelo nome (normalizado).
    if (!tec && nomeTecNoRomaneio) {
      const nomeNorm = nomeTecNoRomaneio.trim().toLowerCase()
      tec = tecnicos.find(
        (t) =>
          t.EngineerName?.trim().toLowerCase() === nomeNorm
      )
    }

    // Valida se o técnico foi encontrado e se possui um e-mail cadastrado.
    if (!tec) {
      // TODO: Substituir alert() por um modal de alerta customizado.
      alert(
        'Não foi possível localizar o técnico no cadastro. Verifique os dados.'
      )
      return
    }
    if (!tec.email) {
      // TODO: Substituir alert() por um modal de alerta customizado.
      alert('O técnico encontrado não possui e-mail cadastrado.')
      return
    }

    // Gera um código de 6 dígitos aleatório.
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    setVerificationCode(code) // Armazena o código gerado no estado.

    try {
      // TODO: Adicionar um estado de carregamento para o envio de e-mail (ex: 'enviandoEmail: true').
      // Faz a requisição para a API de envio de e-mail.
      const res = await fetch('/api/enviar-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: tec.email,
          subject: 'Liberação de Peças',
          text: `
          Olá ${tec.EngineerName},

          Foram solicitadas as seguintes peças:
          ${selectedItems
                        .map(
                          (i) =>
                            `- ${
                              i.PartCode ?? i.EtPartsInfo?.[0]?.PartCode
                            } – ${
                              i.PartDesc ?? i.EtPartsInfo?.[0]?.PartDesc
                            }`
                        )
                        .join('\n')}

          Seu código de liberação é: ${code}
          `
          // O corpo do e-mail é formatado com as informações das peças e o código.
        })
      })

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Falha ao enviar e-mail.');
      }

      setEmailEnviado(true) // Marca que o e-mail foi enviado com sucesso.
    } catch (e) {
      console.error('Erro ao enviar e-mail:', e)
      // TODO: Substituir alert() por um modal de alerta customizado.
      alert('Falha ao enviar e-mail. Tente novamente mais tarde.')
    }
  }

  /**
   * Confirma o código digitado pelo usuário e, se correto, salva o status das peças no banco de dados.
   */
  const confirmarCodigo = async () => {
    if (codigoInput === verificationCode) { // Verifica se o código digitado corresponde ao gerado.
      setSalvandoStatus(true); // Ativa o estado de salvamento para feedback visual.

      try {
        const idsParaAtualizar = selecionados; // IDs das peças a serem marcadas como entregues.

        // Faz a requisição para a API que atualiza o status no banco de dados.
        const res = await fetch('/api/parts/update-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          // Envia os IDs das peças e o novo status ('entregue').
          body: JSON.stringify({ ids: idsParaAtualizar, status: 'entregue' }),
        });

        if (!res.ok) {
          // Se a resposta da API não for OK, lança um erro.
          const errorData = await res.json();
          throw new Error(errorData.message || 'Falha ao atualizar o status das peças no banco de dados.');
        }

        // Se a atualização no banco de dados for bem-sucedida:
        // 1. Recarrega as peças do banco de dados para refletir o novo status na UI.
        await carregarPecas();

        // 2. Limpa os estados locais de seleção e fecha o modal.
        setSelecionados([]);
        setShowModal(false);
        setErroCodigo(''); // Limpa qualquer mensagem de erro anterior.
        // TODO: Adicionar um feedback de sucesso ao usuário (ex: um toast "Peças liberadas com sucesso!").

      } catch (e) {
        console.error('Erro ao salvar status das peças:', e);
        setErroCodigo(`Erro ao liberar peças: ${e.message}`); // Exibe o erro no modal.
        // TODO: Substituir alert() por um modal de alerta customizado.
        alert(`Erro ao liberar peças: ${e.message}`);
      } finally {
        setSalvandoStatus(false); // Desativa o estado de salvamento, independentemente do resultado.
      }
    } else {
      setErroCodigo('Código inválido. Tente novamente.'); // Define a mensagem de erro para o usuário.
    }
  }

  return (
    <div className="p-6 space-y-6 min-h-screen bg-[#f9fafb]">
      <h2 className="text-2xl font-bold text-center text-green-700">
        Liberação de Peças para Técnico
      </h2>

      {/* Seção de Filtros */}
      <div className="flex flex-wrap justify-center gap-4 items-end">
        <div className="flex flex-col text-sm text-gray-700">
          <label className="mb-1 font-medium">📆 Data:</label>
          <input
            type="date"
            className="border px-3 py-1 rounded w-40 text-sm"
            value={dataConsulta}
            onChange={(e) => setDataConsulta(e.target.value)}
          />
        </div>
        <div className="flex flex-col text-sm text-gray-700">
          <label className="mb-1 font-medium">👨‍🔧 Técnico:</label>
          <input
            type="text"
            placeholder="Filtrar Técnico"
            className="border px-3 py-1 rounded w-48 text-sm"
            value={filtroTecnico}
            onChange={(e) => setFiltroTecnico(e.target.value)}
          />
        </div>
        <div className="flex flex-col text-sm text-gray-700">
          <label className="mb-1 font-medium">🔩 PartCode:</label>
          <input
            type="text"
            placeholder="Filtrar PartCode"
            className="border px-3 py-1 rounded w-44 text-sm"
            value={filtroPartCode}
            onChange={(e) => setFiltroPartCode(e.target.value)}
          />
        </div>
      </div>

      {/* Seção da Tabela de Peças */}
      {carregando ? (
        <p className="text-center py-6 text-gray-600">
          Carregando peças...
        </p>
      ) : (
        <div className="overflow-x-auto border rounded-lg bg-white shadow">
          <table className="min-w-full table-auto text-sm">
            <thead className="bg-green-100 text-green-900 font-semibold">
              <tr>
                <th className="border px-3 py-2">SvcOrderNo</th>
                <th className="border px-3 py-2">AscJobNo</th>
                <th className="border px-3 py-2">PartCode</th>
                <th className="border px-3 py-2">PartDesc</th>
                <th className="border px-3 py-2">WtyType</th>
                <th className="border px-3 py-2">Técnico</th>
                <th className="border px-3 py-2">Status</th>
                <th className="border px-3 py-2">✔</th>
              </tr>
            </thead>
            <tbody>
              {/* Renderização condicional para quando não há dados filtrados */}
              {dadosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-4 text-gray-500">
                    Nenhuma peça encontrada para a data e filtros selecionados.
                  </td>
                </tr>
              ) : (
                // Mapeia e renderiza cada item filtrado na tabela
                dadosFiltrados.map((item) => (
                  <tr
                    key={item._id} // Usa '_id' como chave única para cada linha.
                    className="text-center transition bg-white hover:bg-green-50"
                  >
                    <td className="border px-2 py-1">
                      {item.SvcOrderNo}
                    </td>
                    <td className="border px-2 py-1">
                      {item.AscJobNo ?? item.EsHeaderInfo?.AscJobNo}
                    </td>
                    <td className="border px-2 py-1">
                      {item.PartCode ?? item.EtPartsInfo?.[0]?.PartCode}
                    </td>
                    <td className="border px-2 py-1">
                      {item.PartDesc ?? item.EtPartsInfo?.[0]?.PartDesc}
                    </td>
                    <td className="border px-2 py-1">
                      {item.WtyType ?? item.EtPartsInfo?.[0]?.WtyType}
                    </td>
                    <td className="border px-2 py-1">
                      {item.EngineerName ??
                        item.EsScheInfo?.EngineerName}
                    </td>
                    <td className="border px-2 py-1">
                      {/* Exibe o status da peça com base no campo 'status' do item */}
                      {item.status === 'entregue' ? (
                        <span className="text-green-600 font-semibold">
                          Peça entregue
                        </span>
                      ) : (
                        '—' // Se não estiver 'entregue', exibe um traço.
                      )}
                    </td>
                    <td className="border px-2 py-1">
                      <input
                        type="checkbox"
                        checked={selecionados.includes(item._id)} // Marca o checkbox se o item estiver selecionado.
                        disabled={item.status === 'entregue'} // Desabilita o checkbox se a peça já estiver entregue.
                        onChange={() => toggleSelecionado(item._id)} // Alterna a seleção ao clicar.
                        className="w-4 h-4 text-green-600 border-gray-300 rounded"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Botão para abrir o Modal de Liberação */}
      <div className="flex justify-center pt-6">
        <button
          onClick={abrirModal}
          // Desabilita o botão se nenhuma peça estiver selecionada ou se o status estiver sendo salvo.
          disabled={selecionados.length === 0 || salvandoStatus}
          className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2 rounded shadow-md transition disabled:opacity-50"
        >
          {salvandoStatus ? 'Liberando...' : 'Liberar Peças'} {/* Texto dinâmico */}
        </button>
      </div>

      {/* Modal de confirmação de liberação */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg space-y-4">
            <h3 className="text-xl font-semibold">Resumo das Peças</h3>
            <ul className="max-h-40 overflow-y-auto list-disc list-inside text-sm">
              {/* Lista as peças selecionadas no modal */}
              {selectedItems.map((item) => (
                <li key={item._id}>
                  {item.PartCode ?? item.EtPartsInfo?.[0]?.PartCode} –{' '}
                  {item.PartDesc ?? item.EtPartsInfo?.[0]?.PartDesc}
                </li>
              ))}
            </ul>

            <div className="space-y-2">
              <button
                onClick={enviarEmail}
                // TODO: Adicionar um estado de carregamento e desabilitar este botão enquanto o e-mail está sendo enviado.
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded"
              >
                Enviar e-mail com código
              </button>

              {/* Seção para entrada do código de verificação, visível após o e-mail ser enviado */}
              {emailEnviado && (
                <>
                  <p className="text-sm text-green-700">
                    Código enviado ao técnico!
                  </p>
                  <input
                    type="text"
                    placeholder="Digite o código recebido"
                    value={codigoInput}
                    onChange={(e) =>
                      setCodigoInput(e.target.value)
                    }
                    className="w-full border px-3 py-2 rounded text-sm"
                  />
                  {/* Exibe mensagem de erro se o código for inválido */}
                  {erroCodigo && (
                    <p className="text-sm text-red-600">
                      {erroCodigo}
                    </p>
                  )}
                  <button
                    onClick={confirmarCodigo}
                    disabled={salvandoStatus} // Desabilita o botão enquanto o status está sendo salvo.
                    className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded disabled:opacity-50"
                  >
                    {salvandoStatus ? 'Confirmando...' : 'Confirmar'} {/* Texto dinâmico */}
                  </button>
                </>
              )}
            </div>

            {/* Botão para fechar o modal */}
            <button
              onClick={() => setShowModal(false)}
              className="mt-4 text-gray-500 hover:text-gray-700 text-sm"
            >
              Fechar
            </button>
            
          </div>
        </div>
      )}
      
    </div>
  )
}