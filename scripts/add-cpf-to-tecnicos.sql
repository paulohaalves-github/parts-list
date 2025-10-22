-- Migration script to add CPF column to tecnicos table
-- Run this script if the tecnicos table already exists without the CPF column

ALTER TABLE tecnicos 
ADD COLUMN cpf VARCHAR(14) UNIQUE AFTER email;

-- Add index for better performance
CREATE INDEX idx_tecnicos_cpf ON tecnicos(cpf);

