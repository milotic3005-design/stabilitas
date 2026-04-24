-- STABILITAS schema
-- PostgreSQL 13+

BEGIN;

CREATE TABLE IF NOT EXISTS drugs (
    id                           SERIAL PRIMARY KEY,
    name                         VARCHAR(200) NOT NULL,
    rxcui                        VARCHAR(20),
    default_concentration_mg_ml  DECIMAL(8,4),
    ph_min                       DECIMAL(4,2),
    ph_max                       DECIMAL(4,2),
    osmolarity_mosmol_l          INTEGER,
    is_vesicant                  BOOLEAN DEFAULT FALSE,
    created_at                   TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_drugs_name ON drugs (LOWER(name));
CREATE INDEX IF NOT EXISTS idx_drugs_rxcui ON drugs (rxcui);

CREATE TABLE IF NOT EXISTS drug_compatibility (
    id                    SERIAL PRIMARY KEY,
    drug_a_id             INTEGER NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
    drug_b_id             INTEGER NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
    diluent               VARCHAR(100),
    drug_a_conc_min       DECIMAL(8,4),
    drug_a_conc_max       DECIMAL(8,4),
    drug_b_conc_min       DECIMAL(8,4),
    drug_b_conc_max       DECIMAL(8,4),
    compatibility_grade   CHAR(1) CHECK (compatibility_grade IN ('A','B','C')),
    grade_description     TEXT,
    study_temp_celsius    SMALLINT,
    observation_hours     SMALLINT,
    source_reference      TEXT,
    last_reviewed         DATE,
    notes                 TEXT,
    CONSTRAINT drug_pair_order CHECK (drug_a_id <= drug_b_id)
);

CREATE INDEX IF NOT EXISTS idx_compat_drug_a ON drug_compatibility (drug_a_id);
CREATE INDEX IF NOT EXISTS idx_compat_drug_b ON drug_compatibility (drug_b_id);
CREATE INDEX IF NOT EXISTS idx_compat_pair ON drug_compatibility (drug_a_id, drug_b_id);

CREATE TABLE IF NOT EXISTS compatibility_queries (
    id              SERIAL PRIMARY KEY,
    drugs_queried   JSONB NOT NULL,
    result_summary  JSONB,
    queried_by      VARCHAR(100),
    queried_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_queries_at ON compatibility_queries (queried_at DESC);
CREATE INDEX IF NOT EXISTS idx_queries_drugs ON compatibility_queries USING GIN (drugs_queried);

CREATE TABLE IF NOT EXISTS flush_sequences (
    id               SERIAL PRIMARY KEY,
    drug_pair_id     INTEGER REFERENCES drug_compatibility(id) ON DELETE CASCADE,
    flush_solution   VARCHAR(100),
    flush_volume_ml  INTEGER,
    sequence_notes   TEXT
);

CREATE INDEX IF NOT EXISTS idx_flush_pair ON flush_sequences (drug_pair_id);

COMMIT;
