# 📚 Guia de Instalação - Parts-Pree

Este diretório contém todos os arquivos necessários para instalar o sistema Parts-Pree em uma nova máquina.

## 📁 Arquivos de Instalação

### 📖 Documentação
- **`INSTALACAO_COMPLETA.md`** - Guia detalhado com instruções passo a passo
- **`INSTALACAO_RAPIDA.md`** - Guia rápido para desenvolvedores experientes
- **`README_INSTALACAO.md`** - Este arquivo (visão geral)

### 🚀 Scripts Automatizados
- **`install.sh`** - Script de instalação para Linux/macOS
- **`install.bat`** - Script de instalação para Windows

### 🗄️ Banco de Dados
- **`database/mysql_schema.sql`** - Schema completo do banco MySQL
- **`env.local.example`** - Exemplo de configuração de ambiente

## 🎯 Escolha seu Método de Instalação

### 1. 🚀 Instalação Automática (Recomendado)

#### Linux/macOS
```bash
# Tornar script executável
chmod +x install.sh

# Executar instalação
./install.sh
```

#### Windows
```cmd
# Executar script de instalação
install.bat
```

### 2. 📖 Instalação Manual

#### Para iniciantes ou problemas com scripts:
Consulte **`INSTALACAO_COMPLETA.md`** para instruções detalhadas.

#### Para desenvolvedores experientes:
Consulte **`INSTALACAO_RAPIDA.md`** para guia rápido.

## ⚡ Instalação Ultra-Rápida (5 minutos)

```bash
# 1. Instalar dependências
npm install

# 2. Configurar ambiente
cp env.local.example .env.local
# Editar .env.local com sua senha MySQL

# 3. Configurar banco
npm run setup-mysql

# 4. Executar
npm run dev
```

## 🔧 Pré-requisitos

### Obrigatórios
- **Node.js** 18+ - [Download](https://nodejs.org/)
- **MySQL** 8.0+ - [Download](https://dev.mysql.com/downloads/mysql/)

### Opcionais
- **Git** - Para clonar repositório
- **MySQL Workbench** - Interface gráfica do MySQL

## 📋 Checklist de Instalação

- [ ] Node.js 18+ instalado
- [ ] MySQL 8.0+ instalado e rodando
- [ ] Dependências instaladas (`npm install`)
- [ ] Arquivo `.env.local` configurado
- [ ] Banco MySQL configurado (`npm run setup-mysql`)
- [ ] Conexão testada (`npm run test-connection`)
- [ ] Aplicação executando (`npm run dev`)
- [ ] Acesso em `http://localhost:3000`

## 🚨 Troubleshooting Rápido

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
mysql -u root -p
GRANT ALL PRIVILEGES ON *.* TO 'root'@'localhost';
FLUSH PRIVILEGES;
```

### Dependências não instalam
```bash
rm -rf node_modules package-lock.json
npm install
```

## 🎯 Após a Instalação

1. **Acesse:** `http://localhost:3000`
2. **Login:** admin@parts-pree.com
3. **Teste funcionalidades principais**
4. **Configure usuários adicionais**

## 📞 Suporte

### Problemas com Scripts
- Verifique se Node.js e MySQL estão instalados
- Execute comandos manualmente se necessário
- Consulte logs de erro no terminal

### Problemas com Banco
- Verifique se MySQL está rodando
- Confirme credenciais no `.env.local`
- Execute `npm run test-connection`

### Problemas Gerais
- Consulte `INSTALACAO_COMPLETA.md`
- Verifique logs do console
- Teste cada passo individualmente

## 🔄 Atualizações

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

## 📊 Verificação da Instalação

```bash
# Testar conexão
npm run test-connection

# Verificar banco
mysql -u root -p -e "USE parts_pree; SHOW TABLES;"

# Testar API
curl "http://localhost:3000/api/parts?data=2025-01-01"

# Acessar interface
# Abrir http://localhost:3000 no navegador
```

---

**✅ Instalação Completa!**

Após seguir qualquer um dos métodos acima, o sistema Parts-Pree estará funcionando com todas as funcionalidades operacionais.

**Para dúvidas específicas, consulte os arquivos de documentação detalhada.**
