import React from 'react';

const DataTable = ({ data, columnsToShow }) => {
  
  // Verificações de segurança e tratamento de erro
  if (!data || !data.EtSvcInfo || !data.EtSvcInfo.results || data.EtSvcInfo.results.length === 0) {
    return <p>Nenhum dado para exibir.</p>;
  }
  
  const results = data.EtSvcInfo.results;

  // Determine os cabeçalhos a serem exibidos
  // Se 'columnsToShow' for fornecido, usa essas colunas.
  // Caso contrário, usa todas as chaves do primeiro objeto.
  const headers = columnsToShow && columnsToShow.length > 0
    ? columnsToShow
    : Object.keys(results[0]);

  return (
    <div style={{ overflowX: 'auto' }}> {/* Adicionado para rolagem horizontal em telas menores */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
        <thead>
          <tr style={{ backgroundColor: '#f2f2f2' }}>
            {headers.map((header) => (
              <th
                key={header}
                style={{
                  padding: '8px',
                  border: '1px solid #ddd',
                  textAlign: 'left',
                  fontWeight: 'bold',
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {results.map((row, rowIndex) => (
            <tr key={rowIndex} className="even:bg-gray-100">
              {headers.map((header) => (
                <td
                  key={`${rowIndex}-${header}`}
                  style={{ padding: '2px', border: '1px solid #ddd', verticalAlign: 'top' }}
                >
                  {/* Garante que o valor existe antes de renderizar */}
                  {row[header] !== undefined ? String(row[header]) : ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;