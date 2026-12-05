-- =====================================================================================
-- ACS School · Power BI / Microsoft Fabric reporting views
-- Run AFTER supabase_dw_complete.sql and src/scripts/migrate_and_seed_neon.mjs.
--
-- These views sit on top of the Gold Kimball star schema and give Power BI
-- business-friendly column names. You can import either:
--   • the raw star schema (dw_dim_* + dw_fact_*) and build relationships yourself, or
--   • these rpt_* views for quick, flat reports.
-- =====================================================================================

-- Current student dimension only (SCD Type 2: hide historical versions)
CREATE OR REPLACE VIEW rpt_dim_student_current AS
SELECT
    student_sk,
    student_id        AS "Student ID",
    full_name         AS "Student Name",
    father_name       AS "Father Name",
    gender            AS "Gender",
    locality          AS "Locality",
    section_name      AS "Section",
    base_class        AS "Class",
    subject_track     AS "Group",
    sub_track         AS "Sub Group",
    house_group       AS "House",
    enrollment_status AS "Status"
FROM dw_dim_student
WHERE is_current = true;

-- Exam results with readable attributes
CREATE OR REPLACE VIEW rpt_exam_results AS
SELECT
    f.fact_exam_id,
    s.student_id        AS "Student ID",
    s.full_name         AS "Student Name",
    s.gender            AS "Gender",
    c.section_name      AS "Section",
    c.base_class        AS "Class",
    c.subject_track     AS "Group",
    sub.canonical_name  AS "Subject",
    sub.subject_category AS "Subject Category",
    f.term_name         AS "Term",
    f.academic_session  AS "Session",
    f.obtained_marks    AS "Marks Obtained",
    f.total_marks       AS "Total Marks",
    f.percentage        AS "Percentage",
    f.grade_letter      AS "Grade",
    f.pass_flag         AS "Passed",
    f.distinction_flag  AS "Distinction"
FROM dw_fact_academic_performance f
JOIN dw_dim_student s       ON s.student_sk = f.student_sk
LEFT JOIN dw_dim_class_track c ON c.class_track_sk = f.class_track_sk
LEFT JOIN dw_dim_subject sub   ON sub.subject_sk = f.subject_sk;

-- Monthly fee ledger
CREATE OR REPLACE VIEW rpt_fee_ledger AS
SELECT
    f.fact_fee_id,
    s.student_id          AS "Student ID",
    s.full_name           AS "Student Name",
    c.section_name        AS "Section",
    c.base_class          AS "Class",
    d.full_date           AS "Billing Date",
    d.month_label         AS "Month",
    d.quarter_label       AS "Quarter",
    f.gross_billed        AS "Gross Billed",
    f.discount_scholarship AS "Scholarship",
    f.net_payable         AS "Net Payable",
    f.collected_amount    AS "Collected",
    f.outstanding_arrears AS "Outstanding",
    f.is_fully_paid       AS "Fully Paid",
    f.is_defaulter        AS "Defaulter"
FROM dw_fact_fee_ledger f
JOIN dw_dim_student s          ON s.student_sk = f.student_sk
LEFT JOIN dw_dim_class_track c ON c.class_track_sk = f.class_track_sk
LEFT JOIN dw_dim_date d        ON d.date_key = f.date_key;

-- Daily attendance
CREATE OR REPLACE VIEW rpt_attendance AS
SELECT
    f.fact_att_id,
    s.student_id     AS "Student ID",
    s.full_name      AS "Student Name",
    c.section_name   AS "Section",
    c.base_class     AS "Class",
    f.attendance_date AS "Date",
    d.day_name       AS "Weekday",
    d.month_label    AS "Month",
    f.present_count  AS "Present",
    f.absent_count   AS "Absent",
    f.late_count     AS "Late",
    f.leave_count    AS "Leave"
FROM dw_fact_daily_attendance f
JOIN dw_dim_student s          ON s.student_sk = f.student_sk
LEFT JOIN dw_dim_class_track c ON c.class_track_sk = f.class_track_sk
LEFT JOIN dw_dim_date d        ON d.date_key = f.date_key;

-- Class-level KPI summary (one row per class) — handy for a single "Class Scorecard" page
CREATE OR REPLACE VIEW rpt_class_scorecard AS
WITH exams AS (
    SELECT class_track_sk,
           AVG(percentage)                         AS avg_pct,
           AVG(pass_flag::numeric) * 100           AS pass_rate
    FROM dw_fact_academic_performance
    GROUP BY class_track_sk
), fees AS (
    SELECT class_track_sk,
           SUM(net_payable)        AS billed,
           SUM(collected_amount)   AS collected,
           SUM(outstanding_arrears) AS outstanding
    FROM dw_fact_fee_ledger
    GROUP BY class_track_sk
), att AS (
    SELECT class_track_sk,
           SUM(present_count + late_count)::numeric
             / NULLIF(SUM(present_count + late_count + absent_count + leave_count), 0) * 100 AS attendance_pct
    FROM dw_fact_daily_attendance
    GROUP BY class_track_sk
)
SELECT
    c.section_name                       AS "Section",
    c.base_class                         AS "Class",
    c.subject_track                      AS "Group",
    ROUND(e.avg_pct, 1)                  AS "Average %",
    ROUND(e.pass_rate, 1)                AS "Pass Rate %",
    ROUND(a.attendance_pct, 1)           AS "Attendance %",
    f.billed                             AS "Fees Billed",
    f.collected                          AS "Fees Collected",
    f.outstanding                        AS "Fees Outstanding",
    ROUND(f.collected / NULLIF(f.billed, 0) * 100, 1) AS "Collection %"
FROM dw_dim_class_track c
LEFT JOIN exams e ON e.class_track_sk = c.class_track_sk
LEFT JOIN fees  f ON f.class_track_sk = c.class_track_sk
LEFT JOIN att   a ON a.class_track_sk = c.class_track_sk
ORDER BY c.class_sort_order;

-- Optional: a read-only login for Power BI (recommended instead of the owner account)
-- CREATE ROLE powerbi_reader WITH LOGIN PASSWORD 'choose-a-strong-password';
-- GRANT USAGE ON SCHEMA public TO powerbi_reader;
-- GRANT SELECT ON ALL TABLES IN SCHEMA public TO powerbi_reader;
