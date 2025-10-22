-- Schema MySQL para Parts-Pree
-- Migração do MongoDB para estrutura relacional

-- Tabela de usuários
CREATE TABLE usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    role ENUM('administrativo', 'estoque', 'superadmin') NOT NULL,
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabela de técnicos
CREATE TABLE tecnicos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(255) NOT NULL,
    engineer_code VARCHAR(50) UNIQUE,
    engineer_name VARCHAR(255),
    email VARCHAR(255),
    cpf VARCHAR(14) UNIQUE,
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabela de atendimentos (SvcOrderNo)
CREATE TABLE atendimentos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    svc_order_no VARCHAR(50) UNIQUE NOT NULL,
    asc_job_no VARCHAR(50),
    engineer_name VARCHAR(255),
    engineer_code VARCHAR(50),
    cust_name VARCHAR(255),
    model VARCHAR(100),
    req_date DATE,
    schedule_date DATE,
    last_app_date DATE,
    warranty_type VARCHAR(50),
    svc_product VARCHAR(100),
    status VARCHAR(50) DEFAULT 'ST025',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Índices
    INDEX idx_svc_order_no (svc_order_no),
    INDEX idx_engineer (engineer_name),
    INDEX idx_schedule_date (schedule_date),
    INDEX idx_last_app_date (last_app_date)
);

-- Tabela de peças
CREATE TABLE pecas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    atendimento_id INT NOT NULL,
    part_code VARCHAR(100) NOT NULL,
    part_desc TEXT,
    wty_type VARCHAR(50),
    status VARCHAR(50) DEFAULT 'pendente',
    statusPeca VARCHAR(50) DEFAULT 'NOVA',
    estadoPeca VARCHAR(50) DEFAULT 'BOA',
    cor_linha VARCHAR(7) DEFAULT NULL, -- Código hexadecimal da cor
    quantidade INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Chaves estrangeiras
    FOREIGN KEY (atendimento_id) REFERENCES atendimentos(id) ON DELETE CASCADE,
    
    -- Índices
    INDEX idx_part_code (part_code),
    INDEX idx_atendimento (atendimento_id),
    INDEX idx_cor_linha (cor_linha),
    INDEX idx_status (status)
);

-- Tabela de informações adicionais do romaneio
CREATE TABLE romaneio_info (
    id INT PRIMARY KEY AUTO_INCREMENT,
    atendimento_id INT NOT NULL,
    nota_fiscal VARCHAR(100),
    mdfe VARCHAR(100),
    os VARCHAR(100),
    nf_retorno VARCHAR(100),
    data_saida DATE,
    data_retorno DATE,
    motorista VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Chave estrangeira
    FOREIGN KEY (atendimento_id) REFERENCES atendimentos(id) ON DELETE CASCADE,
    
    -- Índice único para garantir um registro por atendimento
    UNIQUE KEY unique_atendimento (atendimento_id)
);

-- Tabela de logs de alterações
CREATE TABLE logs_alteracoes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tabela VARCHAR(50) NOT NULL,
    registro_id INT NOT NULL,
    campo VARCHAR(100) NOT NULL,
    valor_anterior TEXT,
    valor_novo TEXT,
    usuario_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Chave estrangeira
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    
    -- Índices
    INDEX idx_tabela_registro (tabela, registro_id),
    INDEX idx_usuario (usuario_id),
    INDEX idx_created_at (created_at)
);

-- Inserir dados iniciais
INSERT INTO usuarios (nome, email, senha_hash, role) VALUES 
('Admin', 'admin@parts-pree.com', '$2b$10$example_hash', 'superadmin');

-- Índices adicionais para performance
CREATE INDEX idx_pecas_atendimento_part ON pecas(atendimento_id, part_code);
CREATE INDEX idx_atendimentos_engineer_date ON atendimentos(engineer_name, schedule_date);
CREATE INDEX idx_atendimentos_status_date ON atendimentos(status, last_app_date);










