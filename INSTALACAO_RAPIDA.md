# ⚡ Instalação Rápida - Parts-Pree

Guia de instalação rápida para desenvolvedores experientes.

## 🚀 Instalação em 5 Minutos

### 1. Pré-requisitos
```bash
# Verificar se tem Node.js e MySQL
node --version  # Deve ser 18+
mysql --version # Deve ser 8.0+
```

### 2. Configurar Projeto
```bash
# Instalar dependências
npm install

# Configurar ambiente
cp env.local.example .env.local
```

### 3. Configurar MySQL
```bash
# Editar .env.local com sua senha MySQL
# MYSQL_PASSWORD=sua_senha_aqui

# Configurar banco automaticamente
npm run setup-mysql
```

### 4. Executar
```bash
npm run dev
```

**Pronto!** Acesse `http://localhost:3000`

## 🔧 Comandos Essenciais

```bash
# Desenvolvimento
npm run dev              # Iniciar servidor
npm run build            # Build produção
npm run start            # Servidor produção

# Banco de dados
npm run setup-mysql      # Configurar MySQL
npm run test-connection  # Testar conexão
npm run migrate          # Migrar dados

# Utilitários
npm run lint             # Linter
npm run db:dedupe-parts  # Deduplicar peças
```

## ⚙️ Configuração Mínima (.env.local)

```env
# MySQL (obrigatório)
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=SUA_SENHA_MYSQL
MYSQL_DATABASE=parts_pree

# NextAuth (obrigatório)
NEXTAUTH_SECRET=seu_segredo_aqui
NEXTAUTH_URL=http://localhost:3000
```

## 🐛 Problemas Comuns

### MySQL não conecta
```bash
# Verificar se está rodando
netstat -an | grep 3306  # Linux/macOS
netstat -an | findstr 3306  # Windows

# Iniciar MySQL
sudo systemctl start mysql  # Linux
brew services start mysql   # macOS
# Windows: services.msc → MySQL80
```

### Erro de permissão
```sql
-- Conectar ao MySQL
mysql -u root -p

-- Conceder permissões
GRANT ALL PRIVILEGES ON *.* TO 'root'@'localhost';
FLUSH PRIVILEGES;
```

### Dependências não instalam
```bash
# Limpar e reinstalar
rm -rf node_modules package-lock.json
npm install
```

## 📊 Verificar Instalação

```bash
# Testar conexão
npm run test-connection

# Verificar banco
mysql -u root -p -e "USE parts_pree; SHOW TABLES;"

# Testar API
curl "http://localhost:3000/api/parts?data=2025-01-01"
```

## 🎯 Próximos Passos

1. ✅ Sistema instalado
2. ✅ Banco configurado
3. ✅ Aplicação rodando
4. 🔄 **Acessar:** `http://localhost:3000`
5. 🔄 **Login:** admin@parts-pree.com
6. 🔄 **Testar funcionalidades**

---

**Para instruções detalhadas, consulte `INSTALACAO_COMPLETA.md`**
