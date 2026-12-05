# Power BI & Microsoft Fabric — ACS School Data Warehouse

The ACS system already follows the architecture Power BI expects:

```
 Source systems (OLTP)          Bronze              Silver                 Gold                      BI
 ─────────────────────      ─────────────      ────────────────      ──────────────────────      ─────────────
 Admissions CRM        ┐                        Hubs                  dw_dim_student (SCD2)
 Gradebook / exams     ├──►  dw_bronze_*  ──►   Links          ──►   dw_dim_class_track     ──►  Power BI Desktop
 Fee accounting        │     (raw JSON)         Satellites            dw_dim_subject              Power BI Service
 HR / attendance       ┘                        (Data Vault 2.0)      dw_dim_date                 Microsoft Fabric
                                                                      dw_dim_faculty              In-app Analytics
                                                                      dw_fact_* (5 facts)         AI Assistant
```

* **Bronze** – raw, unchanged copies of every source record.
* **Silver** – Data Vault 2.0 (hubs, links, satellites) with hash keys, `load_dts` and `rec_src` for full history and auditability.
* **Gold** – Kimball star schema (conformed dimensions + fact tables). This is the layer Power BI reads.

---

## Option 1 — Live connection to Neon PostgreSQL (recommended)

1. Put your Neon connection string in `.env` as `DATABASE_URL` and `VITE_DATABASE_URL`.
2. Load the warehouse into PostgreSQL:
   ```powershell
   npm run migrate
   ```
3. In the Neon SQL editor, run [`powerbi_reporting_views.sql`](powerbi_reporting_views.sql) to create business-friendly `rpt_*` views.
4. Open **Power BI Desktop** → **Get data** → **PostgreSQL database**.
   * Server: your Neon host, e.g. `ep-xxxx-pooler.region.aws.neon.tech`
   * Database: `neondb`
   * Data connectivity: **Import** (fastest) or **DirectQuery** (always live)
   * Sign in with the database user and password; keep **Encrypt connection** on.
5. Tick all `dw_dim_*` and `dw_fact_*` tables (or the `rpt_*` views) → **Load**.
6. In **Model view** check the relationships listed below.
7. Create the measures in [`ACS_Measures.dax`](ACS_Measures.dax) with **New measure**.

> Current versions of Power BI Desktop ship with the PostgreSQL (Npgsql) driver, so nothing extra needs installing. Because Neon is a cloud database, scheduled refresh in the Power BI Service does not need an on-premises gateway.

## Option 2 — Files (offline, demos, Fabric Lakehouse)

In the app: **Admin → Insights → Power BI & Export**.

* **Excel workbook** – one sheet per star-schema table. In Power BI choose **Get data → Excel workbook** and select every sheet.
* **CSV files** – one file per table. In Power BI choose **Get data → Text/CSV**.

### Microsoft Fabric

1. Create a **Lakehouse** in your Fabric workspace.
2. **Upload → Files** and add the CSV files.
3. Right-click each file → **Load to Tables** (creates Delta tables).
4. Click **New semantic model**, select the 10 tables, then create the relationships and DAX measures below.
5. Build a report in the Fabric web editor or connect Power BI Desktop to the semantic model.

Alternatively, use a **Fabric Data Pipeline** (Copy activity) or **Dataflow Gen2** with the PostgreSQL connector to pull directly from Neon on a schedule.

---

## Relationships (all many-to-one, single direction)

| Fact table | Column | Dimension |
|---|---|---|
| dw_fact_academic_performance | student_sk | dw_dim_student |
| dw_fact_academic_performance | class_track_sk | dw_dim_class_track |
| dw_fact_academic_performance | subject_sk | dw_dim_subject |
| dw_fact_fee_ledger | student_sk | dw_dim_student |
| dw_fact_fee_ledger | class_track_sk | dw_dim_class_track |
| dw_fact_fee_ledger | date_key | dw_dim_date |
| dw_fact_daily_attendance | student_sk | dw_dim_student |
| dw_fact_daily_attendance | class_track_sk | dw_dim_class_track |
| dw_fact_daily_attendance | date_key | dw_dim_date |
| dw_fact_admissions_funnel | class_track_sk | dw_dim_class_track |
| dw_fact_admissions_funnel | date_key | dw_dim_date |
| dw_fact_institutional_pnl | date_key | dw_dim_date |

Mark `dw_dim_date` as the **date table** (Table tools → Mark as date table → `full_date`).
For `dw_dim_student`, filter `is_current = TRUE` (or use the `rpt_dim_student_current` view) so SCD Type 2 history rows don't double-count.

## Suggested report pages

| Page | Visuals |
|---|---|
| Executive overview | KPI cards (Total Students, Average Result %, Attendance %, Fees Collected, Collection Rate %), monthly fee line chart, class scorecard table |
| Academics | Average % by Class (bar), Pass Rate % by Subject (bar), Term trend (line), Grade distribution (donut) |
| Attendance | Attendance % by Month (line), by Class (heat-map matrix), Weekday pattern (column) |
| Finance | Billed vs Collected by Month (clustered column), Outstanding by Class (bar), Net Operating Profit (line) |
| Admissions | Enquiry funnel (funnel), Conversion % by Class, Enquiries by Locality (map or bar) |
| Student risk | Table of students with low result %, low attendance and outstanding fees; slicers for Section/Class |

## Notes

* `npm run migrate` keeps the free-tier Neon database small (e.g. the attendance fact is capped at 5,000 rows). For the full dataset, use the Excel/CSV export.
* Create a read-only database role for Power BI (see the bottom of `powerbi_reporting_views.sql`) instead of sharing the owner password.
