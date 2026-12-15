-- ============ Consultas DuckDB — Pellizzari (rodam direto nos CSV do TSE) ============
-- Ajuste o caminho/ano trocando o arquivo em read_csv().

-- Q1: total de votos do Pelli por ano/cargo
SELECT ANO_ELEICAO ano, DS_CARGO cargo, sum(CAST(QT_VOTOS AS INT)) votos,
       count(DISTINCT NR_LOCAL_VOTACAO) locais, count(DISTINCT NR_ZONA) zonas
FROM read_csv('votacao_secao_2022_RJ/votacao_secao_2022_RJ.csv', delim=';', header=true, encoding='latin-1', ignore_errors=true)
WHERE NM_VOTAVEL ILIKE '%PELLIZZARI%' GROUP BY 1,2;

-- Q2: top 20 locais de votação do Pelli
SELECT CAST(NR_ZONA AS INT) zona, NM_LOCAL_VOTACAO local, DS_LOCAL_VOTACAO_ENDERECO endereco,
       sum(CAST(QT_VOTOS AS INT)) votos
FROM read_csv('votacao_secao_2022_RJ/votacao_secao_2022_RJ.csv', delim=';', header=true, encoding='latin-1', ignore_errors=true)
WHERE NM_VOTAVEL ILIKE '%PELLIZZARI%' GROUP BY 1,2,3 ORDER BY votos DESC LIMIT 20;

-- Q3: comparar Pelli vs concorrentes de Dep. Estadual por zona (2022)
SELECT CAST(NR_ZONA AS INT) zona,
       sum(CASE WHEN NM_VOTAVEL ILIKE '%PELLIZZARI%' THEN CAST(QT_VOTOS AS INT) END) pelli,
       sum(CAST(QT_VOTOS AS INT)) total_cargo
FROM read_csv('votacao_secao_2022_RJ/votacao_secao_2022_RJ.csv', delim=';', header=true, encoding='latin-1', ignore_errors=true)
WHERE DS_CARGO='DEPUTADO ESTADUAL' GROUP BY 1 ORDER BY pelli DESC NULLS LAST;
