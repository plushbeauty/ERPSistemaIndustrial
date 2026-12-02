CREATE TABLE pcp_centros_trabalho (
    id              BIGSERIAL PRIMARY KEY,
    empresa_id      BIGINT NOT NULL,
    codigo          VARCHAR(20) NOT NULL,
    nome            VARCHAR(100) NOT NULL,
    ativo           BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pcp_centro_empresa UNIQUE (empresa_id, codigo)
);

CREATE TABLE pcp_recursos (
    id                  BIGSERIAL PRIMARY KEY,
    empresa_id          BIGINT NOT NULL,
    centro_trabalho_id  BIGINT NOT NULL REFERENCES pcp_centros_trabalho(id),
    codigo              VARCHAR(20) NOT NULL,
    nome                VARCHAR(100) NOT NULL,
    eficiencia_padrao   NUMERIC(5,2) NOT NULL DEFAULT 100.00,
    ativo               BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pcp_recurso_empresa UNIQUE (empresa_id, codigo)
);

CREATE TABLE pcp_turnos (
    id              BIGSERIAL PRIMARY KEY,
    empresa_id      BIGINT NOT NULL,
    codigo          VARCHAR(20) NOT NULL,
    descricao       VARCHAR(100) NOT NULL,
    hora_inicio     TIME NOT NULL,
    hora_fim        TIME NOT NULL,
    horas_uteis_dia NUMERIC(5,2) NOT NULL,
    ativo           BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_pcp_turno_empresa UNIQUE (empresa_id, codigo)
);

CREATE TABLE pcp_capacidade_diaria (
    id                  BIGSERIAL PRIMARY KEY,
    empresa_id          BIGINT NOT NULL,
    recurso_id          BIGINT NOT NULL REFERENCES pcp_recursos(id),
    turno_id            BIGINT NOT NULL REFERENCES pcp_turnos(id),
    data_referencia     DATE NOT NULL,
    horas_disponiveis   NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    horas_turno_extra   NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    eh_simulacao        BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_pcp_cap_recurso_dia_turno UNIQUE (empresa_id, recurso_id, turno_id, data_referencia, eh_simulacao)
);

CREATE TABLE pcp_alocacao_carga (
    id                  BIGSERIAL PRIMARY KEY,
    empresa_id          BIGINT NOT NULL,
    recurso_id          BIGINT NOT NULL REFERENCES pcp_recursos(id),
    turno_id            BIGINT NOT NULL REFERENCES pcp_turnos(id),
    ordem_producao_num  VARCHAR(30) NOT NULL,
    operacao_seq        INT NOT NULL,
    data_alocacao       DATE NOT NULL,
    horas_setup         NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    horas_producao      NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    status_alocacao     VARCHAR(20) NOT NULL DEFAULT 'PLANEJADA',
    criado_em           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pcp_cap_diaria_filtro ON pcp_capacidade_diaria (empresa_id, data_referencia, turno_id);
CREATE INDEX idx_pcp_aloc_carga_filtro ON pcp_alocacao_carga (empresa_id, data_alocacao, turno_id);

CREATE OR REPLACE VIEW vw_pcp_carga_vs_capacidade AS
WITH cap_agrupada AS (
    SELECT
        empresa_id,
        recurso_id,
        turno_id,
        data_referencia,
        eh_simulacao,
        SUM(horas_disponiveis + horas_turno_extra) AS total_capacidade_h
    FROM pcp_capacidade_diaria
    GROUP BY empresa_id, recurso_id, turno_id, data_referencia, eh_simulacao
),
carga_agrupada AS (
    SELECT
        empresa_id,
        recurso_id,
        turno_id,
        data_alocacao AS data_referencia,
        SUM(horas_setup + horas_producao) AS total_alocada_h
    FROM pcp_alocacao_carga
    WHERE status_alocacao IN ('PLANEJADA', 'CONFIRMADA')
    GROUP BY empresa_id, recurso_id, turno_id, data_alocacao
)
SELECT
    r.empresa_id,
    c.id AS centro_trabalho_id,
    c.codigo AS centro_trabalho_codigo,
    c.nome AS centro_trabalho_nome,
    r.id AS recurso_id,
    r.codigo AS recurso_codigo,
    r.nome AS recurso_nome,
    cap.turno_id,
    cap.data_referencia,
    COALESCE(cap.eh_simulacao, FALSE) AS eh_simulacao,
    COALESCE(cap.total_capacidade_h, 0.00) AS capacidade_h,
    COALESCE(crg.total_alocada_h, 0.00) AS alocada_h,
    CASE
        WHEN COALESCE(cap.total_capacidade_h, 0) > 0
        THEN ROUND((COALESCE(crg.total_alocada_h, 0) / cap.total_capacidade_h) * 100, 1)
        ELSE 0.0
    END AS ocupacao_percentual,
    CASE
        WHEN COALESCE(cap.total_capacidade_h, 0) = 0 AND COALESCE(crg.total_alocada_h, 0) > 0 THEN 'SOBRECARGA'
        WHEN COALESCE(crg.total_alocada_h, 0) > COALESCE(cap.total_capacidade_h, 0) THEN 'SOBRECARGA'
        WHEN COALESCE(cap.total_capacidade_h, 0) > 0
             AND (COALESCE(crg.total_alocada_h, 0) / cap.total_capacidade_h) >= 0.85 THEN 'ATENCAO'
        ELSE 'NORMAL'
    END AS status_carga
FROM pcp_recursos r
JOIN pcp_centros_trabalho c ON c.id = r.centro_trabalho_id
LEFT JOIN cap_agrupada cap ON cap.recurso_id = r.id AND cap.empresa_id = r.empresa_id
LEFT JOIN carga_agrupada crg ON crg.recurso_id = r.id
    AND crg.empresa_id = r.empresa_id
    AND crg.turno_id = cap.turno_id
    AND crg.data_referencia = cap.data_referencia
WHERE r.ativo = TRUE;
