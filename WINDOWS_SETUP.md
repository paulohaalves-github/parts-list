# 🪟 Configuração para Windows

## 📋 Pré-requisitos

1. **Node.js** (versão 18+) - [Download](https://nodejs.org/)
2. **MySQL** - [Download MySQL Community Server](https://dev.mysql.com/downloads/mysql/)
3. **Git** (opcional) - [Download](https://git-scm.com/)

## 🚀 Passos da Configuração

### 1. Instalar MySQL

1. Baixe o MySQL Community Server
2. Execute o instalador
3. Configure senha para o usuário `root`
4. Anote a senha para usar no `env.mysql`

### 2. Configurar Projeto

```bash
# Instalar dependências
npm install

# Copiar arquivo de configuração
copy env.mysql.example .env.local
```

### 3. Configurar Variáveis de Ambiente

**Opção 1 - Automática:**
```bash
npm run add-mysql-config SUA_SENHA_MYSQL
```

**Opção 2 - Manual:**
Edite o arquivo `.env.local` e adicione:

```env
# Configuração MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=SUA_SENHA_MYSQL_AQUI
MYSQL_DATABASE=parts_pree
```

### 4. Testar Conexões

```bash
npm run test-connection
```

### 5. Configurar Banco MySQL

```bash
npm run setup-mysql
```

### 6. Migrar Dados

```bash
npm run migrate
```

### 7. Atualizar APIs

```bash
# Backup das APIs antigas
move src\app\api\parts\route.js src\app\api\parts\route-mongodb.js
move src\app\api\tecnicos\route.js src\app\api\tecnicos\route-mongodb.js

# Usar APIs MySQL
move src\app\api\parts\route-mysql.js src\app\api\parts\route.js
move src\app\api\tecnicos\route-mysql.js src\app\api\tecnicos\route.js
```

### 8. Executar Aplicação

```bash
npm run dev
```

## 🔧 Troubleshooting

### Erro: "mysql não é reconhecido"

**Solução:** Use os scripts Node.js que criamos:
- `npm run setup-mysql` (em vez de comando mysql direto)
- `npm run test-connection` (para testar conexões)

### Erro de Conexão MySQL

1. **Verificar se MySQL está rodando:**
   - Abra "Serviços" (services.msc)
   - Procure por "MySQL80" ou similar
   - Inicie o serviço se estiver parado

2. **Verificar credenciais:**
   - Confirme usuário e senha no `.env.local`
   - Teste login: `mysql -u root -p`

3. **Verificar porta:**
   - Padrão: 3306
   - Verificar se não há conflito

### Erro: "ECONNREFUSED"

```bash
# Verificar se MySQL está rodando
netstat -an | findstr 3306

# Se não aparecer nada, MySQL não está rodando
# Inicie o serviço MySQL no painel de controle
```

### Erro: "ER_ACCESS_DENIED_ERROR"

1. Verificar usuário e senha
2. Verificar se o usuário tem permissões:
   ```sql
   GRANT ALL PRIVILEGES ON *.* TO 'root'@'localhost';
   FLUSH PRIVILEGES;
   ```

### Erro: "Database does not exist"

O script `setup-mysql.js` cria o banco automaticamente. Se der erro:
1. Execute `npm run setup-mysql` novamente
2. Ou crie manualmente:
   ```sql
   CREATE DATABASE parts_pree;
   ```

## 📊 Verificar Migração

### 1. Contar Registros

```bash
# Acesse o MySQL
mysql -u root -p

# Use o banco
USE parts_pree;

# Contar registros
SELECT 
  (SELECT COUNT(*) FROM atendimentos) as atendimentos,
  (SELECT COUNT(*) FROM pecas) as pecas,
  (SELECT COUNT(*) FROM tecnicos) as tecnicos;
```

### 2. Testar API

```bash
# Em outro terminal
curl "http://localhost:3000/api/parts?data=2025-09-29"
```

## 🎯 Próximos Passos

1. ✅ MySQL instalado e configurado
2. ✅ Banco `parts_pree` criado
3. ✅ Dados migrados do MongoDB
4. ✅ APIs atualizadas para MySQL
5. ✅ Aplicação rodando com MySQL

**Agora você pode:**
- Acessar `http://localhost:3000/romaneio`
- Verificar se a peça "BN96-52596A" aparece
- Usar todas as funcionalidades com MySQL

## 📞 Suporte

Se encontrar problemas:
1. Verifique os logs do console
2. Execute `npm run test-connection`
3. Verifique se MySQL está rodando
4. Confirme as credenciais no `.env.local`
