-- scripts/deduplicate-parts.sql
-- Objetivo: normalizar part_code, consolidar duplicatas por (atendimento_id, part_code)
--           e criar a restrição única para prevenir novas duplicações

START TRANSACTION;

-- 1) Normalizar os códigos de peça
UPDATE pecas
SET part_code = UPPER(TRIM(part_code))
WHERE part_code IS NOT NULL;

-- 2) Consolidar duplicadas somando quantidades e mantendo um único registro
CREATE TEMPORARY TABLE tmp_qty AS
SELECT atendimento_id,
       part_code AS part_code_norm,
       SUM(quantidade) AS total_qty,
       MIN(id) AS keep_id
FROM pecas
GROUP BY atendimento_id, part_code_norm;

-- Atualizar a quantidade do registro mantido
UPDATE pecas p
JOIN tmp_qty t ON p.id = t.keep_id
SET p.quantidade = t.total_qty;

-- Remover os demais duplicados
DELETE p2
FROM pecas p2
JOIN tmp_qty t
  ON p2.atendimento_id = t.atendimento_id
 AND p2.part_code = t.part_code_norm
WHERE p2.id <> t.keep_id;

DROP TEMPORARY TABLE tmp_qty;

COMMIT;

-- 3) Criar restrição única (execute uma vez)
ALTER TABLE pecas
ADD CONSTRAINT uq_atendimento_partcode
UNIQUE KEY (atendimento_id, part_code);

-- 4) Validação: deve retornar zero linhas
SELECT atendimento_id, part_code, COUNT(*) AS qtd
FROM pecas
GROUP BY atendimento_id, part_code
HAVING COUNT(*) > 1;




