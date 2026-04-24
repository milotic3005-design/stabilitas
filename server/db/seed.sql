-- STABILITAS seed data
-- Clinical IV drug compatibility reference data
-- Grades: A = compatible, B = conditionally compatible, C = incompatible
-- Run after schema.sql. Idempotent via TRUNCATE.

BEGIN;

TRUNCATE flush_sequences, compatibility_queries, drug_compatibility, drugs RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------
-- drugs
-- ---------------------------------------------------------------
INSERT INTO drugs (id, name, rxcui, default_concentration_mg_ml, ph_min, ph_max, osmolarity_mosmol_l, is_vesicant) VALUES
    (1,  'Vancomycin',               '11124',   5.0000,   2.50,  4.50,  291,  TRUE),
    (2,  'Piperacillin-Tazobactam',  '203134',  67.5000,  4.50,  6.80,  180,  FALSE),
    (3,  'Metronidazole',            '6922',    5.0000,   4.50,  7.00,  310,  FALSE),
    (4,  'Furosemide',               '4603',    10.0000,  8.00,  9.30,  285,  FALSE),
    (5,  'Aminophylline',            '704',     25.0000,  8.60,  9.00,  110,  FALSE),
    (6,  'Heparin Sodium',           '5224',    1.0000,   5.00,  7.50,  280,  FALSE),
    (7,  'Gentamicin',               '1514',    10.0000,  3.00,  5.50,  300,  FALSE),
    (8,  'Morphine Sulfate',         '7052',    1.0000,   2.50,  6.50,  280,  FALSE),
    (9,  'Midazolam',                '6960',    1.0000,   3.00,  3.60,  290,  FALSE),
    (10, 'Dopamine',                 '3628',    1.6000,   2.50,  4.50,  270,  TRUE),
    (11, 'Dobutamine',               '3616',    1.0000,   2.50,  5.50,  290,  TRUE),
    (12, 'Cefazolin',                '2179',    20.0000,  4.50,  6.00,  300,  FALSE),
    (13, 'Ampicillin',               '733',     20.0000,  8.00, 10.00,  310,  FALSE),
    (14, 'Potassium Chloride',       '8591',    2.0000,   4.00,  8.00,  330,  TRUE),
    (15, 'Insulin Regular',          '5856',    0.1000,   7.00,  7.80,  280,  FALSE),
    (16, 'Ceftriaxone',              '2193',    40.0000,  6.00,  8.00,  320,  FALSE),
    (17, 'Pantoprazole',             '40790',   0.4000,   9.00, 10.50,  295,  FALSE),
    (18, 'Multivitamins (MVI)',      '747224',  1.0000,   5.50,  6.50,  290,  FALSE),
    (19, 'Phenytoin',                '8183',    50.0000, 10.00, 12.30,  290,  TRUE),
    (20, 'Acyclovir',                '281',     7.0000,  10.50, 11.60,  300,  TRUE),
    (21, 'Fluconazole',              '4450',    2.0000,   4.00,  8.00,  300,  FALSE),
    (22, 'Ondansetron',              '26225',   2.0000,   3.30,  4.00,  290,  FALSE),
    (23, 'Dexamethasone Sodium Phosphate', '3264', 4.0000, 7.00, 8.50, 290,  FALSE),
    (24, 'Lorazepam',                '6470',    2.0000,   6.50,  7.50,  280,  FALSE),
    (25, 'Haloperidol',              '5093',    5.0000,   3.00,  3.80,  290,  FALSE),
    (26, 'Propofol',                 '8782',    10.0000,  6.00,  8.50,  300,  FALSE),
    (27, 'Fentanyl',                 '4337',    0.0500,   4.00,  7.50,  285,  FALSE),
    (28, 'Norepinephrine',           '7512',    0.0160,   3.00,  4.50,  290,  TRUE),
    (29, 'Vasopressin',              '11149',   0.1000,   3.40,  4.00,  280,  TRUE),
    (30, 'Amiodarone',               '703',     1.8000,   3.50,  4.50,  300,  TRUE),
    (31, 'Magnesium Sulfate',        '6585',    40.0000,  5.50,  7.00,  320,  FALSE),
    (32, 'Cefepime',                 '20481',   40.0000,  4.00,  6.00,  310,  FALSE),
    (33, 'Cyclosporine',             '3008',    2.5000,   5.50,  6.50,  290,  FALSE),
    (34, 'Amphotericin B',           '1292',    0.1000,   5.70,  8.00,  290,  TRUE);

SELECT setval('drugs_id_seq', (SELECT MAX(id) FROM drugs));

-- ---------------------------------------------------------------
-- drug_compatibility  (drug_a_id <= drug_b_id)
-- ---------------------------------------------------------------
INSERT INTO drug_compatibility
    (id, drug_a_id, drug_b_id, diluent,
     drug_a_conc_min, drug_a_conc_max, drug_b_conc_min, drug_b_conc_max,
     compatibility_grade, grade_description,
     study_temp_celsius, observation_hours,
     source_reference, last_reviewed, notes) VALUES

-- 1. Vancomycin + Piperacillin-Tazobactam — INCOMPATIBLE
(1, 1, 2, 'NS',
 2.5, 10.0, 40.0, 80.0,
 'C', 'Incompatible. Visible precipitation and turbidity observed within 1 hour of Y-site administration. Separate lines required.',
 23, 4,
 'Trissel''s 2023 Edition', '2024-01-15',
 'Do not co-infuse. Flush line with 10 mL NS between administrations.'),

-- 2. Vancomycin + Metronidazole — COMPATIBLE
(2, 1, 3, 'NS',
 5.0, 10.0, 5.0, 5.0,
 'A', 'Physically compatible at standard clinical concentrations in 0.9% sodium chloride via Y-site administration.',
 23, 4,
 'Trissel''s 2023 Edition', '2024-02-02',
 'Stable for up to 4 hours at room temperature.'),

-- 3. Furosemide + Aminophylline — INCOMPATIBLE (pH conflict with acidic drugs — clinically widely cited incompatibility)
(3, 4, 5, 'NS',
 1.0, 10.0, 1.0, 25.0,
 'C', 'Incompatible. Although both products are alkaline, combinations have produced precipitate in clinical studies. Separate lines recommended.',
 23, 1,
 'King Guide 2022', '2023-11-10',
 'Historic incompatibility documented. Do not mix in same syringe or Y-site.'),

-- 4. Heparin + Gentamicin — INCOMPATIBLE
(4, 6, 7, 'NS',
 1.0, 100.0, 1.0, 10.0,
 'C', 'Incompatible. Heparin inactivates aminoglycosides; precipitate may form at clinical concentrations.',
 23, 2,
 'Trissel''s 2023 Edition', '2024-03-08',
 'Do not co-infuse. Flush with 10 mL NS between.'),

-- 5. Morphine + Midazolam — COMPATIBLE
(5, 8, 9, 'NS',
 0.1, 5.0, 0.1, 2.0,
 'A', 'Physically and chemically compatible in palliative-care continuous infusions.',
 25, 24,
 'Trissel''s Handbook on Injectable Drugs, 22nd Ed.', '2024-01-20',
 'Widely used combination for palliative pain and sedation.'),

-- 6. Dopamine + Dobutamine — COMPATIBLE
(6, 10, 11, 'D5W',
 0.8, 3.2, 0.5, 5.0,
 'A', 'Compatible via Y-site at typical inotrope concentrations in 5% dextrose.',
 23, 24,
 'King Guide 2022', '2023-12-05',
 'Both are vesicants — ensure central venous access when possible.'),

-- 7. Cefazolin + Metronidazole — COMPATIBLE
(7, 3, 12, 'NS',
 5.0, 5.0, 10.0, 20.0,
 'A', 'Compatible in 0.9% sodium chloride at standard concentrations via Y-site.',
 23, 4,
 'Trissel''s 2023 Edition', '2024-02-14',
 'Common surgical-prophylaxis combination.'),

-- 8. Ampicillin + Gentamicin — INCOMPATIBLE if mixed
(8, 7, 13, 'NS',
 1.0, 10.0, 10.0, 20.0,
 'C', 'Beta-lactam inactivates aminoglycoside when physically mixed. Do not combine in the same solution.',
 23, 1,
 'Trissel''s 2023 Edition', '2024-01-30',
 'Administer separately with line flush. Y-site brief contact may be acceptable per institutional policy.'),

-- 9. Potassium Chloride + Insulin Regular — COMPATIBLE
(9, 14, 15, 'NS',
 0.04, 2.0, 0.01, 0.1,
 'A', 'Compatible in 0.9% sodium chloride. Frequently combined in DKA and hyperkalemia protocols.',
 23, 24,
 'ASHP Handbook on Injectable Drugs 2023', '2024-03-01',
 'Insulin may adsorb to PVC tubing — prime line per policy.'),

-- 10. Vancomycin + Ceftriaxone — INCOMPATIBLE
(10, 1, 16, 'NS',
 5.0, 10.0, 10.0, 40.0,
 'C', 'Incompatible. Precipitation observed at clinical concentrations via Y-site.',
 23, 2,
 'Trissel''s 2023 Edition', '2024-02-18',
 'Separate lines required. Flush with 20 mL NS between.'),

-- 11. Pantoprazole + Multivitamins — INCOMPATIBLE
(11, 17, 18, 'NS',
 0.4, 0.4, 1.0, 1.0,
 'C', 'Incompatible. Immediate turbidity and color change on admixture; pH conflict (pantoprazole highly alkaline).',
 23, 1,
 'King Guide 2022', '2023-10-12',
 'Do not co-administer through same line without thorough flushing.'),

-- 12. Phenytoin + D5W — INCOMPATIBLE (precipitate)
(12, 19, 19, 'D5W',
 5.0, 20.0, 5.0, 20.0,
 'C', 'Phenytoin precipitates in dextrose solutions. Dilute in 0.9% sodium chloride only, and use an in-line filter.',
 23, 1,
 'Trissel''s 2023 Edition', '2024-01-05',
 'Infuse through dedicated NS line with 0.22-micron filter. Never use D5W as the diluent.'),

-- 13. Acyclovir + Fluconazole — INCOMPATIBLE
(13, 20, 21, 'NS',
 5.0, 7.0, 2.0, 2.0,
 'C', 'Incompatible via Y-site. Visible precipitate forms within minutes at standard concentrations.',
 23, 1,
 'Trissel''s 2023 Edition', '2024-02-22',
 'Separate lines or staggered administration with NS flush.'),

-- 14. Ondansetron + Dexamethasone — COMPATIBLE
(14, 22, 23, 'NS',
 0.5, 2.0, 0.2, 4.0,
 'A', 'Compatible in 0.9% sodium chloride at standard antiemetic concentrations via Y-site and short-term admixture.',
 23, 24,
 'ASHP Handbook on Injectable Drugs 2023', '2024-03-11',
 'Common CINV prophylaxis combination.'),

-- 15. Lorazepam + Haloperidol — CONDITIONAL (grade B)
(15, 24, 25, 'NS',
 0.1, 2.0, 0.5, 5.0,
 'B', 'Conditionally compatible. Reports of precipitate at higher concentrations; use dilute solutions and observe continuously.',
 23, 2,
 'Trissel''s 2023 Edition', '2024-02-07',
 'Acceptable via Y-site at dilute concentrations. Inspect line frequently; prefer separate lines when feasible.'),

-- 16. Propofol + Fentanyl — COMPATIBLE
(16, 26, 27, 'NS',
 10.0, 10.0, 0.01, 0.05,
 'A', 'Compatible via Y-site for procedural sedation. Emulsion integrity preserved at clinical concentrations.',
 23, 4,
 'ASHP Handbook on Injectable Drugs 2023', '2024-01-25',
 'Never add fentanyl to propofol bag — Y-site only. Propofol requires strict aseptic handling.'),

-- 17. Norepinephrine + Vasopressin — COMPATIBLE
(17, 28, 29, 'D5W',
 0.008, 0.064, 0.1, 1.0,
 'A', 'Compatible in 5% dextrose via Y-site at typical vasopressor concentrations.',
 23, 24,
 'Trissel''s 2023 Edition', '2024-03-15',
 'Central line preferred. Combination commonly used in septic shock.'),

-- 18. Amiodarone + Heparin — INCOMPATIBLE
(18, 6, 30, 'D5W',
 1.0, 100.0, 0.6, 6.0,
 'C', 'Incompatible. Immediate precipitation observed on Y-site contact.',
 23, 1,
 'Trissel''s 2023 Edition', '2024-02-28',
 'Separate lines; flush with 20 mL D5W between. Amiodarone requires non-PVC tubing for >2h infusions.'),

-- 19. Magnesium Sulfate + Cefepime — COMPATIBLE
(19, 31, 32, 'NS',
 5.0, 40.0, 10.0, 40.0,
 'A', 'Compatible at standard concentrations via Y-site in 0.9% sodium chloride.',
 23, 4,
 'King Guide 2022', '2023-11-22',
 'Both commonly co-administered in obstetric and ICU settings.'),

-- 20. Cyclosporine + Amphotericin B — INCOMPATIBLE
(20, 33, 34, 'D5W',
 0.5, 2.5, 0.05, 0.1,
 'C', 'Incompatible. Precipitate forms on mixing; amphotericin requires dedicated line.',
 23, 2,
 'Trissel''s 2023 Edition', '2024-03-20',
 'Amphotericin B conventional and liposomal formulations both require dedicated D5W infusion lines.');

SELECT setval('drug_compatibility_id_seq', (SELECT MAX(id) FROM drug_compatibility));

-- ---------------------------------------------------------------
-- flush_sequences (sample protocols for incompatible pairs)
-- ---------------------------------------------------------------
INSERT INTO flush_sequences (drug_pair_id, flush_solution, flush_volume_ml, sequence_notes) VALUES
    (1,  'NS',  10, 'Administer vancomycin, flush 10 mL NS, then piperacillin-tazobactam.'),
    (3,  'NS',  10, 'Flush thoroughly between furosemide and aminophylline; prefer separate lines.'),
    (4,  'NS',  10, 'Flush between heparin and gentamicin; stop heparin infusion briefly if single line.'),
    (8,  'NS',  10, 'Administer ampicillin, flush, then gentamicin. Never combine in same syringe.'),
    (10, 'NS',  20, 'Large-volume flush required between vancomycin and ceftriaxone.'),
    (11, 'NS',  10, 'Flush line thoroughly between pantoprazole and multivitamins.'),
    (12, 'NS',  20, 'Dedicated NS line for phenytoin. Flush 20 mL NS before and after.'),
    (13, 'NS',  10, 'Stagger acyclovir and fluconazole by 30 minutes when possible.'),
    (18, 'D5W', 20, 'Flush with D5W between amiodarone and heparin (amiodarone precipitates in NS above 2 mg/mL).'),
    (20, 'D5W', 20, 'Dedicated line for amphotericin B; flush with D5W only.');

COMMIT;
