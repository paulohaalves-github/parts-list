#!/bin/bash

# 🚀 Script de Instalação Automática - Parts-Pree
# Para Linux/macOS

set -e  # Parar em caso de erro

echo "🚀 Iniciando instalação do Parts-Pree..."

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para imprimir mensagens coloridas
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar se está no diretório correto
if [ ! -f "package.json" ]; then
    print_error "Execute este script no diretório raiz do projeto Parts-Pree"
    exit 1
fi

# 1. Verificar Node.js
print_status "Verificando Node.js..."
if ! command -v node &> /dev/null; then
    print_error "Node.js não encontrado. Instale Node.js 18+ primeiro:"
    echo "https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js versão 18+ necessária. Versão atual: $(node --version)"
    exit 1
fi

print_success "Node.js $(node --version) encontrado"

# 2. Verificar MySQL
print_status "Verificando MySQL..."
if ! command -v mysql &> /dev/null; then
    print_error "MySQL não encontrado. Instale MySQL 8.0+ primeiro:"
    echo "Ubuntu/Debian: sudo apt install mysql-server"
    echo "macOS: brew install mysql"
    echo "https://dev.mysql.com/downloads/mysql/"
    exit 1
fi

print_success "MySQL encontrado"

# 3. Instalar dependências
print_status "Instalando dependências do Node.js..."
npm install
print_success "Dependências instaladas"

# 4. Configurar arquivo de ambiente
print_status "Configurando arquivo de ambiente..."
if [ ! -f ".env.local" ]; then
    if [ -f "env.local.example" ]; then
        cp env.local.example .env.local
        print_success "Arquivo .env.local criado"
    else
        print_warning "Arquivo env.local.example não encontrado"
        print_status "Criando .env.local básico..."
        cat > .env.local << EOF
# Configuração MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=parts_pree

# NextAuth
NEXTAUTH_SECRET=seu_segredo_aqui_gerado_aleatoriamente
NEXTAUTH_URL=http://localhost:3000
EOF
        print_success "Arquivo .env.local criado"
    fi
else
    print_warning "Arquivo .env.local já existe"
fi

# 5. Solicitar senha do MySQL
print_status "Configurando MySQL..."
echo -n "Digite a senha do MySQL root: "
read -s MYSQL_PASSWORD
echo

# Atualizar arquivo .env.local com a senha
if command -v sed &> /dev/null; then
    sed -i "s/MYSQL_PASSWORD=.*/MYSQL_PASSWORD=$MYSQL_PASSWORD/" .env.local
else
    print_warning "sed não encontrado. Edite .env.local manualmente com a senha do MySQL"
fi

# 6. Testar conexão MySQL
print_status "Testando conexão com MySQL..."
if npm run test-connection > /dev/null 2>&1; then
    print_success "Conexão com MySQL OK"
else
    print_error "Falha na conexão com MySQL. Verifique:"
    echo "1. MySQL está rodando"
    echo "2. Senha está correta"
    echo "3. Usuário root tem permissões"
    echo ""
    echo "Para iniciar MySQL:"
    echo "  Ubuntu/Debian: sudo systemctl start mysql"
    echo "  macOS: brew services start mysql"
    exit 1
fi

# 7. Configurar banco de dados
print_status "Configurando banco de dados MySQL..."
if npm run setup-mysql > /dev/null 2>&1; then
    print_success "Banco de dados configurado"
else
    print_error "Falha ao configurar banco de dados"
    exit 1
fi

# 8. Verificar se há dados para migrar
print_status "Verificando migração de dados..."
if [ -f "scripts/migrate-to-mysql.js" ]; then
    echo -n "Deseja migrar dados do MongoDB? (y/N): "
    read -r MIGRATE
    if [[ $MIGRATE =~ ^[Yy]$ ]]; then
        print_status "Executando migração..."
        if npm run migrate > /dev/null 2>&1; then
            print_success "Migração concluída"
        else
            print_warning "Falha na migração. Continue sem migrar dados"
        fi
    fi
fi

# 9. Configurar APIs
print_status "Configurando APIs..."
if [ -f "src/app/api/parts/route-mysql.js" ]; then
    mv src/app/api/parts/route.js src/app/api/parts/route-mongodb.js 2>/dev/null || true
    mv src/app/api/parts/route-mysql.js src/app/api/parts/route.js 2>/dev/null || true
    print_success "APIs configuradas para MySQL"
fi

if [ -f "src/app/api/tecnicos/route-mysql.js" ]; then
    mv src/app/api/tecnicos/route.js src/app/api/tecnicos/route-mongodb.js 2>/dev/null || true
    mv src/app/api/tecnicos/route-mysql.js src/app/api/tecnicos/route.js 2>/dev/null || true
fi

# 10. Verificação final
print_status "Executando verificação final..."
if npm run test-connection > /dev/null 2>&1; then
    print_success "✅ Instalação concluída com sucesso!"
    echo ""
    echo "🎯 Próximos passos:"
    echo "1. Execute: npm run dev"
    echo "2. Acesse: http://localhost:3000"
    echo "3. Login: admin@parts-pree.com"
    echo ""
    echo "📚 Para mais informações, consulte:"
    echo "- INSTALACAO_COMPLETA.md (instruções detalhadas)"
    echo "- INSTALACAO_RAPIDA.md (guia rápido)"
    echo ""
    echo "🔧 Comandos úteis:"
    echo "- npm run dev          # Iniciar desenvolvimento"
    echo "- npm run build        # Build produção"
    echo "- npm run test-connection # Testar MySQL"
    echo "- npm run setup-mysql  # Reconfigurar banco"
else
    print_error "Falha na verificação final"
    exit 1
fi
