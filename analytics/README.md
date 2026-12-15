# Analytics local (DuckDB) — Campanha Pellizzari

Os dados brutos do TSE (74GB) ficam AQUI no SSD. Consulte com DuckDB, sem importar nada.

## Uso
```bash
duckdb < analytics/queries.sql        # roda todas
duckdb -c "$(sed -n '/-- Q2/,/;/p' analytics/queries.sql)"   # roda uma
```
Arquivos de seção: votacao_secao_ANO_RJ/  (2018,2020,2022,2024)
Filtro do candidato: NM_VOTAVEL ILIKE '%PELLIZZARI%'
