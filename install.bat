@echo off
REM 🚀 Script de Instalação Automática - Parts-Pree
REM Para Windows

setlocal enabledelayedexpansion

echo 🚀 Iniciando instalação do Parts-Pree...

REM Verificar se está no diretório correto
if not exist "package.json" (
    echo [ERROR] Execute este script no diretório raiz do projeto Parts-Pree
    pause
    exit /b 1
)

REM 1. Verificar Node.js
echo [INFO] Verificando Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js não encontrado. Instale Node.js 18+ primeiro:
    echo https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=1 delims=." %%a in ('node --version') do set NODE_VERSION=%%a
set NODE_VERSION=%NODE_VERSION:v=%
if %NODE_VERSION% LSS 18 (
    echo [ERROR] Node.js versão 18+ necessária. Versão atual:
    node --version
    pause
    exit /b 1
)

echo [SUCCESS] Node.js encontrado
node --version

REM 2. Verificar MySQL
echo [INFO] Verificando MySQL...
mysql --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] MySQL não encontrado. Instale MySQL 8.0+ primeiro:
    echo https://dev.mysql.com/downloads/mysql/
    echo.
    echo Ou use os scripts Node.js que criamos:
    echo npm run setup-mysql
    echo npm run test-connection
    pause
    exit /b 1
)

echo [SUCCESS] MySQL encontrado

REM 3. Instalar dependências
echo [INFO] Instalando dependências do Node.js...
call npm install
if errorlevel 1 (
    echo [ERROR] Falha ao instalar dependências
    pause
    exit /b 1
)
echo [SUCCESS] Dependências instaladas

REM 4. Configurar arquivo de ambiente
echo [INFO] Configurando arquivo de ambiente...
if not exist ".env.local" (
    if exist "env.local.example" (
        copy "env.local.example" ".env.local" >nul
        echo [SUCCESS] Arquivo .env.local criado
    ) else (
        echo [WARNING] Arquivo env.local.example não encontrado
        echo [INFO] Criando .env.local básico...
        (
            echo # Configuração MySQL
            echo MYSQL_HOST=localhost
            echo MYSQL_PORT=3306
            echo MYSQL_USER=root
            echo MYSQL_PASSWORD=
            echo MYSQL_DATABASE=parts_pree
            echo.
            echo # NextAuth
            echo NEXTAUTH_SECRET=seu_segredo_aqui_gerado_aleatoriamente
            echo NEXTAUTH_URL=http://localhost:3000
        ) > .env.local
        echo [SUCCESS] Arquivo .env.local criado
    )
) else (
    echo [WARNING] Arquivo .env.local já existe
)

REM 5. Solicitar senha do MySQL
echo [INFO] Configurando MySQL...
set /p MYSQL_PASSWORD="Digite a senha do MySQL root: "

REM Atualizar arquivo .env.local com a senha
powershell -Command "(Get-Content .env.local) -replace 'MYSQL_PASSWORD=.*', 'MYSQL_PASSWORD=%MYSQL_PASSWORD%' | Set-Content .env.local" >nul 2>&1

REM 6. Testar conexão MySQL
echo [INFO] Testando conexão com MySQL...
call npm run test-connection >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Falha na conexão com MySQL. Verifique:
    echo 1. MySQL está rodando
    echo 2. Senha está correta
    echo 3. Usuário root tem permissões
    echo.
    echo Para iniciar MySQL:
    echo - Abra "Serviços" (services.msc^)
    echo - Procure por "MySQL80" ou similar
    echo - Inicie o serviço se estiver parado
    echo.
    echo Ou use os scripts Node.js:
    echo npm run setup-mysql
    echo npm run test-connection
    pause
    exit /b 1
)
echo [SUCCESS] Conexão com MySQL OK

REM 7. Configurar banco de dados
echo [INFO] Configurando banco de dados MySQL...
call npm run setup-mysql >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Falha ao configurar banco de dados
    pause
    exit /b 1
)
echo [SUCCESS] Banco de dados configurado

REM 8. Verificar se há dados para migrar
echo [INFO] Verificando migração de dados...
if exist "scripts\migrate-to-mysql.js" (
    set /p MIGRATE="Deseja migrar dados do MongoDB? (y/N): "
    if /i "%MIGRATE%"=="y" (
        echo [INFO] Executando migração...
        call npm run migrate >nul 2>&1
        if errorlevel 1 (
            echo [WARNING] Falha na migração. Continue sem migrar dados
        ) else (
            echo [SUCCESS] Migração concluída
        )
    )
)

REM 9. Configurar APIs
echo [INFO] Configurando APIs...
if exist "src\app\api\parts\route-mysql.js" (
    if exist "src\app\api\parts\route.js" (
        move "src\app\api\parts\route.js" "src\app\api\parts\route-mongodb.js" >nul 2>&1
    )
    move "src\app\api\parts\route-mysql.js" "src\app\api\parts\route.js" >nul 2>&1
    echo [SUCCESS] APIs configuradas para MySQL
)

if exist "src\app\api\tecnicos\route-mysql.js" (
    if exist "src\app\api\tecnicos\route.js" (
        move "src\app\api\tecnicos\route.js" "src\app\api\tecnicos\route-mongodb.js" >nul 2>&1
    )
    move "src\app\api\tecnicos\route-mysql.js" "src\app\api\tecnicos\route.js" >nul 2>&1
)

REM 10. Verificação final
echo [INFO] Executando verificação final...
call npm run test-connection >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Falha na verificação final
    pause
    exit /b 1
)

echo [SUCCESS] ✅ Instalação concluída com sucesso!
echo.
echo 🎯 Próximos passos:
echo 1. Execute: npm run dev
echo 2. Acesse: http://localhost:3000
echo 3. Login: admin@parts-pree.com
echo.
echo 📚 Para mais informações, consulte:
echo - INSTALACAO_COMPLETA.md (instruções detalhadas)
echo - INSTALACAO_RAPIDA.md (guia rápido)
echo.
echo 🔧 Comandos úteis:
echo - npm run dev          # Iniciar desenvolvimento
echo - npm run build        # Build produção
echo - npm run test-connection # Testar MySQL
echo - npm run setup-mysql  # Reconfigurar banco
echo.
pause
