'use client'

import { useState, useMemo, useEffect } from 'react'
import DataTable from '../DataTable' // Certifique-se de que o caminho está correto

export default function FiltroComBusca({ onResultado, lista }) {
  //console.log(onResultado)
  // Os estados dataInicio e dataFim não serão mais usados para inputs na UI,
  // mas vamos mantê-los para a lógica interna de cálculo das datas das requisições.
  const [dataInicioInterna, setDataInicioInterna] = useState(''); // Para a lógica interna de busca retroativa
  const [dataFimInterna, setDataFimInterna] = useState('');     // Para a lógica interna de busca retroativa

  const [resultadosAPI, setResultadosAPI] = useState([]) // Armazena todos os resultados brutos da API
  const [carregando, setCarregando] = useState(false)
  const [primeiraConsultaRealizada, setPrimeiraConsultaRealizada] = useState(false)
  const [progressoBusca, setProgressoBusca] = useState(0); // Novo estado para progresso da busca
  const [totalConsultas, setTotalConsultas] = useState(0); // Novo estado para total de consultas

  // Estados para os filtros após a primeira consulta
  const [filtroScheduleDate, setFiltroScheduleDate] = useState('');
  const [selectedEngineers, setSelectedEngineers] = useState([]);
  const [uniqueEngineers, setUniqueEngineers] = useState([]);

  // Função auxiliar para formatar datas de Date para YYYYMMDD
  const formatarDataParaAPI = (date) => {
    const y = date.getFullYear();
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const d = date.getDate().toString().padStart(2, '0');
    return `${y}${m}${d}`;
  };

  // Função auxiliar para formatar datas de YYYY-MM-DD para YYYYMMDD (para ScheduleDate)
  const formatarDataParaComparacao = (dataStr) => dataStr.replace(/-/g, '');

  // Função auxiliar para criar um atraso
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));


  const gerarPac = () => {
    const now = new Date();
    const pad = (n) => n.toString().padStart(2, '0');
    const y = now.getFullYear();
    const M = pad(now.getMonth() + 1);
    const d = pad(now.getDate());
    const h = pad(now.getHours());
    const m = pad(now.getMinutes());
    const s = pad(now.getSeconds());
    return `${y}${M}${d}${h}${m}${s}`;
  };

  // Função principal para buscar dados em múltiplos intervalos
  const buscarDados = async () => {
    setCarregando(true);
    setResultadosAPI([]); // Limpa resultados anteriores
    setPrimeiraConsultaRealizada(false); // Reseta antes de uma nova busca
    setFiltroScheduleDate(''); // Limpa filtros secundários
    setSelectedEngineers([]);
    setUniqueEngineers([]);
    setProgressoBusca(0); // Reseta progresso
    onResultado([])
    

    const allResults = [];
    const hoje = new Date();
    // Define a data de término do primeiro período como hoje
    let dataAtualFimPeriodo = new Date(hoje);
    // Define a data de início da busca retroativa (30 dias atrás)
    const limiteDataInicio = new Date();
    limiteDataInicio.setDate(hoje.getDate() - 30);

    // Array para armazenar os pares de datas de cada consulta
    const periodosDeConsulta = [];
    let contadorConsultas = 0;

    // Loop para gerar os períodos de 7 dias
    while (dataAtualFimPeriodo >= limiteDataInicio) {
      const dataInicioPeriodo = new Date(dataAtualFimPeriodo);
      dataInicioPeriodo.setDate(dataInicioPeriodo.getDate() - 6); // 7 dias incluindo o dia atual

      // Se a data de início calculada for anterior ao limite de 30 dias, ajusta
      if (dataInicioPeriodo < limiteDataInicio) {
        dataInicioPeriodo.setTime(limiteDataInicio.getTime());
      }

      // Adiciona o período ao array, garantindo que o "fim" é sempre mais recente que o "início"
      periodosDeConsulta.push({
        start: new Date(dataInicioPeriodo),
        end: new Date(dataAtualFimPeriodo)
      });

      // Move para o próximo período (7 dias antes do início do período atual)
      dataAtualFimPeriodo.setDate(dataInicioPeriodo.getDate() - 1);
      contadorConsultas++;
    }

    setTotalConsultas(periodosDeConsulta.length); // Define o total de consultas para o progresso

    for (let i = periodosDeConsulta.length - 1; i >= 0; i--) { // Começa do mais antigo para o mais recente
      const periodo = periodosDeConsulta[i];
      const reqDateFrom = formatarDataParaAPI(periodo.start);
      const reqDateTo = formatarDataParaAPI(periodo.end);

      const pacTimestamp = gerarPac();

      const body = JSON.stringify({
        IsCommonHeader: {
          Company: 'C820',
          AscCode: '2414679',
          Lang: 'EN',
          Country: 'BR',
          Pac: pacTimestamp,
        },
        IsBasicCond: {
          AscCode: '2414679',
          ReqDateFrom: reqDateFrom,
          ReqDateTo: reqDateTo,
        },
        IsAdvCond: {
          StReason: 'HE005'
        },
      });

      const options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'insomnia/11.2.0',
          Authorization: 'Bearer 7b57825d-9349-393d-b4d6-9efc9aeb076c',
          cookie: 'sap-usercontext=sap-client%3D100;',
        },
        body,
      };

      try {
        const res = await fetch('https://latam.ipaas.samsung.com/latam/gcic/GetSOList/1.0/ImportSet', options);

        if (!res.ok) {
          const text = await res.text();
          console.error(`Erro ${res.status} na consulta de ${reqDateFrom} a ${reqDateTo}: ${text}`);
          // Pode optar por lançar o erro ou continuar para a próxima iteração
          continue; // Pula para a próxima iteração se houver erro nesta consulta específica
        }

        const json = await res.json();
        if (json && json.EtSvcInfo && Array.isArray(json.EtSvcInfo.results)) {
          allResults.push(...json.EtSvcInfo.results);
        } else {
          console.warn(`Resposta inesperada para ${reqDateFrom} a ${reqDateTo}:`, json);
        }
      } catch (err) {
        console.error(`Erro ao buscar dados para ${reqDateFrom} a ${reqDateTo}:`, err);
      } finally {
        setProgressoBusca(prev => prev + 1); // Atualiza o progresso após cada consulta
        // Adiciona um atraso entre as requisições
        if (i < periodosDeConsulta.length - 1) { // Não atrasa após a última consulta
          await sleep(3500); // Atraso de 1.5 segundos
        } 
      }
    }

    // Após todas as consultas
    setResultadosAPI(allResults); // Define todos os resultados consolidados
    setPrimeiraConsultaRealizada(true);
    setCarregando(false);
  };

  // Efeito para extrair nomes de engenheiros únicos após a busca principal
  useEffect(() => {
    if (resultadosAPI.length > 0) {
      const engineers = new Set();
      resultadosAPI.forEach(item => {
        const engineerName = (item.EngineerName || '').trim();
        if (engineerName) {
          engineers.add(engineerName);
        } else {
          engineers.add('[Sem Engenheiro]'); // Placeholder para itens sem nome de engenheiro
        }
      });
      setUniqueEngineers(Array.from(engineers).sort());
      setSelectedEngineers([]); // Limpa as seleções anteriores ao carregar novos dados
    } else {
      setUniqueEngineers([]);
      setSelectedEngineers([]);
    }
  }, [resultadosAPI]);

  // Lógica de filtragem dos dados exibidos na tabela
  const resultadosFiltrados = useMemo(() => {
    let dados = [...resultadosAPI];

    // Filtro por ScheduleDate
    if (filtroScheduleDate) {
      const dataFormatadaParaComparacao = formatarDataParaComparacao(filtroScheduleDate);
      dados = dados.filter(item => item.ScheduleDate === dataFormatadaParaComparacao);
    }

    // Filtro por EngineerName (múltiplos checkboxes)
    if (selectedEngineers.length > 0) {
        dados = dados.filter(item => {
            const engineerName = (item.EngineerName || '').trim();
            const isNoEngineerSelected = selectedEngineers.includes('[Sem Engenheiro]');

            if (isNoEngineerSelected && engineerName === '') {
                return true;
            }
            return selectedEngineers.includes(engineerName);
        });
    }

    return dados;
  }, [resultadosAPI, filtroScheduleDate, selectedEngineers]);

  const handleEngineerCheckboxChange = (engineerName) => {
    setSelectedEngineers(prevSelected => {
      if (prevSelected.includes(engineerName)) {
        return prevSelected.filter(name => name !== engineerName);
      } else {
        return [...prevSelected, engineerName];
      }
    });
  };

  const dataForTable = {
    EtSvcInfo: {
      results: resultadosFiltrados
    }
  };

  const colunasDesejadas = [
    'SvcOrderNo',
    'ReqDate',
    'Model',
    'ScheduleDate',
    'CustName',
    'EngineerName',
    'WarrantyType',
    'SvcProduct'
  ];

  const progressoPorcentagem = totalConsultas > 0 ? (progressoBusca / totalConsultas) * 100 : 0;


  const atualizaListDeOS = () => {
    
    onResultado(Array.isArray(resultadosFiltrados) ? resultadosFiltrados : [resultadosFiltrados])
  }

  return (
    <div className="p-1 bg-white shadow space-y-1">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-end mb-4">
        {/* Os filtros de Data Início e Data Fim (ReqDate) foram removidos da UI */}
        
        {/* Botão Buscar - Agora aciona a busca retroativa de 30 dias */}
        <div className="sm:col-span-1 flex items-end">
          <button
            onClick={buscarDados}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            disabled={carregando} // Desabilita o botão enquanto carrega
          >
            {carregando ? 'Buscando...' : 'Buscar Dados (últimos 30 dias)'}
          </button>
        </div>
      </div>

      {carregando && (
        <div className="text-center">
          <p className="text-blue-600">Carregando dados... ({progressoBusca} de {totalConsultas} consultas)</p>
          {totalConsultas > 0 && (
            <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mt-2">
              <div
                className="bg-blue-600 h-2.5 rounded-full"
                style={{ width: `${progressoPorcentagem}%` }}
              ></div>
            </div>
          )}
        </div>
      )}

      {/* Novos filtros aparecem APENAS SE primeiraConsultaRealizada for true e não estiver carregando */}
      {primeiraConsultaRealizada && !carregando && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start mt-4 pt-4 border-t border-gray-200 ">
          {/* Filtro de ScheduleDate */}
          <div className='mt-7 mr-10 px-4 py-2 border border-black rounded hover:bg-gray-100'>
            <label htmlFor="filtroScheduleDate" className="block text-sm font-medium text-gray-700">Filtrar por Data Agendamento</label>
            <input
              type="date"
              id="filtroScheduleDate"
              value={filtroScheduleDate}
              onChange={(e) => setFiltroScheduleDate(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2"
            />

            <button 
              className='w-full bg-green-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
              onClick={atualizaListDeOS}
              disabled={carregando} // Desabilita o botão enquanto carrega
              >
                Gerar romaneio
            </button>
          </div>

          {/* Filtro de EngineerName (checkboxes dinâmicos) */}
          <div className="ml-10 col-span-1 sm:col-span-2 lg:col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Filtrar por Engenheiro:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto border p-2 rounded-md bg-gray-50">
              {uniqueEngineers.length > 0 ? (
                uniqueEngineers.map((engineer, index) => (
                  <div key={index} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`engineer-${index}`}
                      value={engineer}
                      checked={selectedEngineers.includes(engineer)}
                      onChange={() => handleEngineerCheckboxChange(engineer)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mr-2"
                    />
                    <label htmlFor={`engineer-${index}`} className="text-sm text-gray-700">{engineer}</label>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">Nenhum engenheiro encontrado nos dados.</p>
              )}
            </div>


          </div>
        </div>
      )}

      {/* Exibe a tabela ou a mensagem de "Nenhum dado" */}
      {resultadosFiltrados.length > 0 && primeiraConsultaRealizada && lista.length === 0 ? (
        <DataTable data={dataForTable} columnsToShow={colunasDesejadas} />
      ) : (
        primeiraConsultaRealizada && !carregando && resultadosFiltrados.length === 0 && (
          <p className="text-center text-gray-500 mt-4">Nenhum dado para exibir com os filtros aplicados.</p>
        )
      )}
      {/* Mensagem inicial antes da primeira busca */}
      {!primeiraConsultaRealizada && !carregando && (
        <p className="text-center text-gray-500 mt-4">Clique em "Buscar Dados (últimos 30 dias)" para carregar os registros.</p>
      )}
    </div>
  )
}