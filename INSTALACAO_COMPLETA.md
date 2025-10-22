# 🚀 Guia de Instalação Completa - Parts-Pree

Este guia fornece instruções detalhadas para instalar e executar o sistema Parts-Pree em uma nova máquina, incluindo a configuração completa do banco de dados MySQL.

## 📋 Pré-requisitos

### Software Necessário
1. **Node.js** (versão 18 ou superior)
   - [Download oficial](https://nodejs.org/)
   - Verificar instalação: `node --version`

2. **MySQL** (versão 8.0 ou superior)
   - [Download MySQL Community Server](https://dev.mysql.com/downloads/mysql/)
   - [Download MySQL Workbench](https://dev.mysql.com/downloads/workbench/) (opcional, para interface gráfica)

3. **Git** (opcional, para clonar repositório)
   - [Download Git](https://git-scm.com/)

## 🛠️ Instalação Passo a Passo

### 1. Preparar o Ambiente

#### Windows
```cmd
# Verificar versões instaladas
node --version
npm --version
mysql --version
```

#### Linux/macOS
```bash
# Verificar versões instaladas
node --version
npm --version
mysql --version
```

### 2. Instalar MySQL

#### Windows
1. Baixe o MySQL Community Server
2. Execute o instalador
3. Escolha "Developer Default" ou "Server Only"
4. Configure senha para o usuário `root`
5. Anote a senha para usar nas configurações
6. Inicie o serviço MySQL

#### Linux (Ubuntu/Debian)
```bash
# Atualizar pacotes
sudo apt update

# Instalar MySQL
sudo apt install mysql-server

# Configurar MySQL
sudo mysql_secure_installation

# Iniciar serviço
sudo systemctl start mysql
sudo systemctl enable mysql
```

#### macOS
```bash
# Usando Homebrew
brew install mysql

# Iniciar serviço
brew services start mysql

# Configurar MySQL
mysql_secure_installation
```

### 3. Configurar o Projeto

#### Opção A: Clonar Repositório
```bash
git clone <URL_DO_REPOSITORIO>
cd parts-pree
```

#### Opção B: Copiar Arquivos
1. Copie todos os arquivos do projeto para uma pasta
2. Abra terminal na pasta do projeto

### 4. Instalar Dependências

```bash
# Instalar dependências do Node.js
npm install
```

### 5. Configurar Variáveis de Ambiente

#### Criar arquivo de configuração
```bash
# Copiar arquivo de exemplo
cp env.local.example .env.local
```

#### Editar arquivo `.env.local`
```env
# Configuração MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=SUA_SENHA_MYSQL_AQUI
MYSQL_DATABASE=parts_pree

# Configuração MongoDB (opcional, para migração)
MONGODB_URI=mongodb://localhost:27017/parts-pree

# Configuração de Email (opcional)
SMTP_HOST=smtp.dominio.com.br
SMTP_PORT=587
SMTP_USER=ti@dominio.com.br
SMTP_PASS=senha_do_email
SMTP_FROM=ti@dominio.com.br

# Configuração NextAuth
NEXTAUTH_SECRET=um_segredo_forte_aqui_gerado_aleatoriamente
NEXTAUTH_URL=http://localhost:3000

# Configuração iPass (se necessário)
NEXT_PUBLIC_TOKEN_IPASS=Bearer token-ipass
NEXT_PUBLIC_ASCCODE=asccode
```

### 6. Configurar Banco de Dados MySQL

#### Opção A: Usar Script Automático
```bash
# Testar conexão
npm run test-connection

# Configurar banco automaticamente
npm run setup-mysql
```

#### Opção B: Configuração Manual

1. **Conectar ao MySQL**
```bash
mysql -u root -p
```

2. **Criar banco de dados**
```sql
CREATE DATABASE parts_pree CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE parts_pree;
```

3. **Executar schema**
```bash
mysql -u root -p parts_pree < database/mysql_schema.sql
```

4. **Verificar criação das tabelas**
```sql
SHOW TABLES;
```

### 7. Migrar Dados (se necessário)

Se você tem dados no MongoDB para migrar:

```bash
# Executar migração
npm run migrate
```

### 8. Configurar APIs

```bash
# Backup das APIs antigas (se existirem)
mv src/app/api/parts/route.js src/app/api/parts/route-mongodb.js 2>/dev/null || true
mv src/app/api/tecnicos/route.js src/app/api/tecnicos/route-mongodb.js 2>/dev/null || true

# Usar APIs MySQL
mv src/app/api/parts/route-mysql.js src/app/api/parts/route.js 2>/dev/null || true
mv src/app/api/tecnicos/route-mysql.js src/app/api/tecnicos/route.js 2>/dev/null || true
```

### 9. Executar Aplicação

```bash
# Modo desenvolvimento
npm run dev

# Modo produção
npm run build
npm run start
```

A aplicação estará disponível em: `http://localhost:3000`

## 🔧 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev              # Iniciar servidor de desenvolvimento
npm run build            # Construir para produção
npm run start            # Iniciar servidor de produção
npm run lint             # Executar linter

# Banco de dados
npm run setup-mysql      # Configurar banco MySQL
npm run test-connection  # Testar conexão com MySQL
npm run migrate          # Migrar dados do MongoDB
npm run configure-mysql  # Configurar MySQL
npm run add-mysql-config # Adicionar configuração MySQL

# Utilitários
npm run db:dedupe-parts  # Deduplicar peças
```

## 🗄️ Estrutura do Banco de Dados

### Tabelas Principais

1. **usuarios** - Usuários do sistema
2. **tecnicos** - Técnicos/engenheiros
3. **atendimentos** - Ordens de serviço (SvcOrderNo)
4. **pecas** - Peças dos atendimentos
5. **romaneio_info** - Informações adicionais do romaneio
6. **logs_alteracoes** - Log de alterações

### Relacionamentos

- `atendimentos` → `pecas` (1:N)
- `atendimentos` → `romaneio_info` (1:1)
- `usuarios` → `logs_alteracoes` (1:N)

## 🚨 Troubleshooting

### Erro: "mysql não é reconhecido"

**Solução:** Use os scripts Node.js:
```bash
npm run setup-mysql
npm run test-connection
```

### Erro: "ECONNREFUSED"

1. **Verificar se MySQL está rodando:**
```bash
# Windows
netstat -an | findstr 3306

# Linux/macOS
netstat -an | grep 3306
```

2. **Iniciar serviço MySQL:**
```bash
# Windows (Serviços)
# Abrir "services.msc" e iniciar MySQL80

# Linux
sudo systemctl start mysql

# macOS
brew services start mysql
```

### Erro: "ER_ACCESS_DENIED_ERROR"

1. **Verificar credenciais no `.env.local`**
2. **Testar login manual:**
```bash
mysql -u root -p
```

3. **Conceder permissões:**
```sql
GRANT ALL PRIVILEGES ON *.* TO 'root'@'localhost';
FLUSH PRIVILEGES;
```

### Erro: "Database does not exist"

```bash
# Executar setup novamente
npm run setup-mysql
```

### Erro: "Module not found"

```bash
# Reinstalar dependências
rm -rf node_modules package-lock.json
npm install
```

## 📊 Verificação da Instalação

### 1. Testar Conexão
```bash
npm run test-connection
```

### 2. Verificar Banco de Dados
```sql
-- Conectar ao MySQL
mysql -u root -p

-- Usar banco
USE parts_pree;

-- Verificar tabelas
SHOW TABLES;

-- Contar registros
SELECT 
  (SELECT COUNT(*) FROM atendimentos) as atendimentos,
  (SELECT COUNT(*) FROM pecas) as pecas,
  (SELECT COUNT(*) FROM tecnicos) as tecnicos,
  (SELECT COUNT(*) FROM usuarios) as usuarios;
```

### 3. Testar API
```bash
# Em outro terminal
curl "http://localhost:3000/api/parts?data=2025-01-01"
```

### 4. Acessar Interface
- Abra navegador em `http://localhost:3000`
- Teste login com usuário admin
- Verifique funcionalidades principais

## 🔐 Configuração de Usuários

### Criar Usuário Administrador

```sql
-- Conectar ao MySQL
mysql -u root -p parts_pree

-- Inserir usuário admin
INSERT INTO usuarios (nome, email, senha_hash, role) VALUES 
('Administrador', 'admin@parts-pree.com', '$2b$10$example_hash', 'superadmin');
```

**Nota:** Substitua `$2b$10$example_hash` por um hash bcrypt válido da senha desejada.

### Gerar Hash de Senha

```javascript
// Usar script Node.js
const bcrypt = require('bcrypt');
const senha = 'sua_senha_aqui';
const hash = bcrypt.hashSync(senha, 10);
console.log(hash);
```

## 📁 Estrutura de Arquivos Importantes

```
parts-pree/
├── src/
│   ├── app/
│   │   ├── api/           # APIs do sistema
│   │   ├── components/    # Componentes React
│   │   └── pages/         # Páginas da aplicação
│   └── lib/               # Bibliotecas e utilitários
├── database/
│   └── mysql_schema.sql   # Schema do banco MySQL
├── scripts/               # Scripts de configuração
├── .env.local            # Configurações (criar)
├── package.json          # Dependências
└── next.config.mjs       # Configuração Next.js
```

## 🎯 Funcionalidades Principais

1. **Gestão de Peças** - Cadastro e controle de peças
2. **Romaneio** - Visualização e edição de romaneios
3. **Técnicos** - Gestão de técnicos/engenheiros
4. **Dashboard** - Relatórios e estatísticas
5. **Sistema de Cores** - Categorização visual de peças
6. **Filtros** - Busca e filtros avançados

## 📞 Suporte

Se encontrar problemas:

1. **Verificar logs do console**
2. **Executar `npm run test-connection`**
3. **Verificar se MySQL está rodando**
4. **Confirmar credenciais no `.env.local`**
5. **Verificar se todas as dependências foram instaladas**

## 🔄 Atualizações

Para atualizar o sistema:

```bash
# Parar aplicação
# Fazer backup do banco
mysqldump -u root -p parts_pree > backup.sql

# Atualizar código
git pull origin main

# Instalar novas dependências
npm install

# Executar migrações (se houver)
npm run migrate

# Reiniciar aplicação
npm run dev
```

---

**✅ Instalação Completa!**

Após seguir todos os passos, o sistema Parts-Pree estará funcionando com:
- ✅ MySQL configurado e populado
- ✅ APIs funcionando
- ✅ Interface web acessível
- ✅ Todas as funcionalidades operacionais

**Acesse:** `http://localhost:3000`
