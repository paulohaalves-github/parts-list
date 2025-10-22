# Dashboard - Sistema de Relatórios de Peças

## 📊 Funcionalidades Implementadas

### Página Principal: `/dashboard`

O dashboard oferece uma visão completa e interativa dos dados das peças do sistema, com foco especial nas **peças com status "Nova" organizadas por técnico e modelo**.

### 🎯 Seções Principais

#### 1. **Estatísticas Gerais**
- Total de peças no sistema
- Peças entregues (com percentual)
- Peças devolvidas (com percentual)  
- Peças pendentes (com percentual)
- Peças novas vs usadas

#### 2. **Relatório Principal: Peças Novas por Técnico e Código da Peça**
- **Tabela expandível** mostrando cada técnico e seus códigos de peça
- **Gráfico de barras** com distribuição geral por código da peça
- Foco nas peças com status "NOVA" conforme solicitado

#### 3. **Gráficos Interativos**
- **Gráfico de pizza**: Distribuição por status (entregue/devolvida/pendente)
- **Gráfico de linha**: Timeline de entregas ao longo do tempo
- **Gráficos de barras**: Ranking de modelos mais utilizados

#### 4. **Tabelas Detalhadas**
- **Desempenho por Técnico**: Total, entregues, devolvidas, pendentes e taxa de entrega
- **Peças por Modelo**: Quantidade e percentual de cada modelo

#### 5. **Filtros e Controles**
- **Filtro por período**: Últimos 7, 30 ou 90 dias
- **Seletor de datas personalizado**: Data início e fim
- **Botão de atualização** para recarregar dados
- **Botão limpar filtros**

### 🎨 Design e UX

#### Características Visuais:
- **Design moderno** com Tailwind CSS
- **Layout responsivo** para desktop, tablet e mobile
- **Cards interativos** com hover effects
- **Cores intuitivas**: Verde (entregue), Amarelo (devolvida), Vermelho (pendente)
- **Animações suaves** e transições
- **Ícones expressivos** para cada seção

#### Interatividade:
- **Tabelas expandíveis** para drill-down nos dados
- **Gráficos com tooltips** informativos
- **Loading states** durante carregamento
- **Estados de erro** com opção de retry
- **Filtros em tempo real**

### 🔧 Arquitetura Técnica

#### API Endpoint: `/api/dashboard`
- **Agregação inteligente** dos dados do MongoDB
- **Filtros por data** opcionais
- **Processamento otimizado** para grandes volumes
- **Cálculos automáticos** de percentuais e estatísticas

#### Componentes Criados:
- `StatCard`: Cards de estatísticas com ícones e percentuais
- `ChartCard`: Gráficos (barras, pizza, linha) reutilizáveis
- `TableCard`: Tabelas com diferentes layouts (simples, expandível, nested)
- `DateRangeFilter`: Filtro de período com presets
- `LoadingSpinner`: Estado de carregamento elegante

### 📱 Responsividade

- **Mobile First**: Otimizado para dispositivos móveis
- **Grid adaptativo**: Layout se ajusta automaticamente
- **Scroll horizontal**: Tabelas grandes em telas pequenas
- **Navegação touch-friendly**: Botões e controles adequados

### 🚀 Como Usar

1. **Acesse** `/dashboard` no navegador
2. **Autentique-se** (redirecionamento automático se necessário)
3. **Explore** as estatísticas gerais no topo
4. **Foque** na seção "Peças com Status Nova por Técnico e Modelo"
5. **Expanda** as linhas da tabela para ver detalhes por modelo
6. **Use** os filtros de data para análises específicas
7. **Atualize** os dados conforme necessário

### 🎯 Destaque: Relatório de Peças Novas

A seção principal do dashboard atende especificamente à solicitação:
- **Quantidade de peças com status "Nova"**
- **Organizadas por código da peça**
- **Agrupadas por técnico**
- **Interface intuitiva** com drill-down
- **Visualização dupla**: tabela expandível + gráfico de barras

### 📊 Métricas Disponíveis

- Contadores absolutos e percentuais
- Taxa de entrega por técnico
- Distribuição temporal das entregas
- Ranking de modelos mais utilizados
- Comparativo novo vs usado
- Performance individual dos técnicos

---

**Desenvolvido com Next.js 15, React, Tailwind CSS e MongoDB**
