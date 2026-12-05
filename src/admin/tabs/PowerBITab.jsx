import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, Copy, Check, Server, FileSpreadsheet, Layers, ExternalLink, Database } from 'lucide-react';

/* ─────────────────────────────────────────────────────────────────────────────
   Power BI / Microsoft Fabric connector
   The Gold layer of the warehouse is a Kimball star schema (5 dimensions,
   5 facts). Power BI can use it in two ways:
     1. Live — connect Power BI Desktop / Fabric to the Neon PostgreSQL database
        that `npm run migrate` (src/scripts/migrate_and_seed_neon.mjs) populates.
     2. Files — download the star schema as one Excel workbook or as CSV files
        and import them (works offline, good for demos and Fabric Lakehouses).
   ───────────────────────────────────────────────────────────────────────────── */

const RELATIONSHIPS = [
    ['dw_fact_academic_performance', 'student_sk', 'dw_dim_student'],
    ['dw_fact_academic_performance', 'class_track_sk', 'dw_dim_class_track'],
    ['dw_fact_academic_performance', 'subject_sk', 'dw_dim_subject'],
    ['dw_fact_fee_ledger', 'student_sk', 'dw_dim_student'],
    ['dw_fact_fee_ledger', 'class_track_sk', 'dw_dim_class_track'],
    ['dw_fact_fee_ledger', 'date_key', 'dw_dim_date'],
    ['dw_fact_daily_attendance', 'student_sk', 'dw_dim_student'],
    ['dw_fact_daily_attendance', 'class_track_sk', 'dw_dim_class_track'],
    ['dw_fact_daily_attendance', 'date_key', 'dw_dim_date'],
    ['dw_fact_admissions_funnel', 'class_track_sk', 'dw_dim_class_track'],
    ['dw_fact_admissions_funnel', 'date_key', 'dw_dim_date'],
    ['dw_fact_institutional_pnl', 'date_key', 'dw_dim_date']
];

const DAX_MEASURES = `// ── ACS School · starter DAX measures ──
Total Students = DISTINCTCOUNT ( dw_dim_student[student_sk] )

Average Result % = AVERAGE ( dw_fact_academic_performance[percentage] )

Pass Rate % =
DIVIDE (
    SUM ( dw_fact_academic_performance[pass_flag] ),
    COUNTROWS ( dw_fact_academic_performance )
)

Distinction Rate % =
DIVIDE (
    SUM ( dw_fact_academic_performance[distinction_flag] ),
    COUNTROWS ( dw_fact_academic_performance )
)

Fees Billed = SUM ( dw_fact_fee_ledger[net_payable] )
Fees Collected = SUM ( dw_fact_fee_ledger[collected_amount] )
Fees Outstanding = SUM ( dw_fact_fee_ledger[outstanding_arrears] )
Collection Rate % = DIVIDE ( [Fees Collected], [Fees Billed] )

Defaulters =
CALCULATE (
    DISTINCTCOUNT ( dw_fact_fee_ledger[student_sk] ),
    dw_fact_fee_ledger[is_defaulter] = 1
)

Attendance % =
VAR Present = SUM ( dw_fact_daily_attendance[present_count] ) + SUM ( dw_fact_daily_attendance[late_count] )
VAR Total = Present + SUM ( dw_fact_daily_attendance[absent_count] ) + SUM ( dw_fact_daily_attendance[leave_count] )
RETURN DIVIDE ( Present, Total )

Admission Conversion % =
DIVIDE (
    SUM ( dw_fact_admissions_funnel[converted_flag] ),
    COUNTROWS ( dw_fact_admissions_funnel )
)

Net Operating Profit = SUM ( dw_fact_institutional_pnl[net_operating_profit] )`;

function parseDbUrl() {
    try {
        const raw = import.meta.env.VITE_DATABASE_URL;
        if (!raw) return null;
        const u = new URL(String(raw).replace(/^postgres(ql)?:/, 'http:'));
        if (u.hostname.includes('hostname')) return null; // placeholder from .env.example
        return { host: u.hostname, database: u.pathname.replace('/', '') || 'neondb', user: decodeURIComponent(u.username) };
    } catch {
        return null;
    }
}

function flattenRows(rows) {
    return (rows || []).map((r) => {
        const out = {};
        Object.entries(r).forEach(([k, v]) => {
            out[k] = v !== null && typeof v === 'object' ? JSON.stringify(v) : v;
        });
        return out;
    });
}

const CopyButton = ({ text, label = 'Copy' }) => {
    const [done, setDone] = useState(false);
    return (
        <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
                navigator.clipboard?.writeText(text);
                setDone(true);
                setTimeout(() => setDone(false), 1600);
            }}
        >
            {done ? <Check size={15} /> : <Copy size={15} />} {done ? 'Copied' : label}
        </button>
    );
};

const PowerBITab = ({ dataWarehouse, showToast }) => {
    const db = useMemo(parseDbUrl, []);
    const gold = dataWarehouse?.goldStarSchema;

    const tables = useMemo(() => {
        if (!gold) return [];
        return [
            ...Object.entries(gold.dimensions || {}).map(([name, rows]) => ({ name, rows, kind: 'dim' })),
            ...Object.entries(gold.facts || {}).map(([name, rows]) => ({ name, rows, kind: 'fact' }))
        ];
    }, [gold]);

    const notify = (msg) => (typeof showToast === 'function' ? showToast(msg, 'success') : null);

    const downloadWorkbook = () => {
        const wb = XLSX.utils.book_new();
        tables.forEach((t) => {
            const ws = XLSX.utils.json_to_sheet(flattenRows(t.rows));
            XLSX.utils.book_append_sheet(wb, ws, t.name.slice(0, 31));
        });
        XLSX.writeFile(wb, `ACS_Star_Schema_${new Date().toISOString().slice(0, 10)}.xlsx`);
        notify('Star schema workbook downloaded');
    };

    const downloadCsv = (t) => {
        const ws = XLSX.utils.json_to_sheet(flattenRows(t.rows));
        const csv = XLSX.utils.sheet_to_csv(ws);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${t.name}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
    };

    const downloadAllCsv = () => {
        tables.forEach((t, i) => setTimeout(() => downloadCsv(t), i * 250));
        notify(`${tables.length} CSV files downloaded`);
    };

    const connectionText = db
        ? `Server:   ${db.host}\nDatabase: ${db.database}\nUser:     ${db.user}\nSSL:      Required (Encrypt connection = On)`
        : 'Server:   <your-neon-host>.neon.tech\nDatabase: neondb\nUser:     <neon-user>\nSSL:      Required (Encrypt connection = On)';

    return (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
            {/* Intro */}
            <div className="panel" style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div className="kpi__icon" style={{ width: 48, height: 48, marginBottom: 0, background: 'var(--brass-50)', color: 'var(--brass-600)' }}>
                    <Layers size={22} />
                </div>
                <div style={{ flex: 1, minWidth: 260 }}>
                    <div className="panel__title">Use your school data in Power BI or Microsoft Fabric</div>
                    <p className="panel__sub">
                        The warehouse’s Gold layer is a <strong>Kimball star schema</strong> with {tables.filter((t) => t.kind === 'dim').length} dimension
                        tables and {tables.filter((t) => t.kind === 'fact').length} fact tables, which is the format Power BI is designed for.
                        Connect live to the PostgreSQL database, or download the tables as files.
                    </p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '1.5rem' }}>
                {/* Option 1: Live */}
                <div className="panel">
                    <span className="tag tag--dim"><Server size={13} style={{ marginRight: 4 }} /> Option 1 · Live connection</span>
                    <div className="panel__title" style={{ marginTop: '0.8rem' }}>Connect Power BI to the Neon database</div>
                    <ol className="steps">
                        <li><span>Load the warehouse into PostgreSQL once: run <code>npm run migrate</code>, then run <code>powerbi/powerbi_reporting_views.sql</code> in the Neon SQL editor.</span></li>
                        <li><span>Open <strong>Power BI Desktop</strong> → <em>Get data</em> → <em>PostgreSQL database</em>.</span></li>
                        <li><span>Enter the server and database below. Choose <em>Import</em> (fast) or <em>DirectQuery</em> (always live).</span></li>
                        <li><span>Select every table starting with <code>dw_dim_</code> and <code>dw_fact_</code>, then click <em>Load</em>.</span></li>
                    </ol>
                    <div style={{ marginTop: '1.1rem' }}>
                        <div className="code-block">{connectionText}</div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
                            <CopyButton text={connectionText} label="Copy details" />
                        </div>
                        {!db && (
                            <p className="panel__sub" style={{ marginTop: '0.6rem' }}>
                                Add <code>VITE_DATABASE_URL</code> to your <code>.env</code> file to show your real server here.
                            </p>
                        )}
                    </div>
                </div>

                {/* Option 2: Files */}
                <div className="panel">
                    <span className="tag tag--fact"><FileSpreadsheet size={13} style={{ marginRight: 4 }} /> Option 2 · Files</span>
                    <div className="panel__title" style={{ marginTop: '0.8rem' }}>Download the star schema</div>
                    <ol className="steps">
                        <li><span>Download one Excel workbook (one sheet per table) or the separate CSV files.</span></li>
                        <li><span>In Power BI: <em>Get data</em> → <em>Excel workbook</em> (or <em>Text/CSV</em>) and select all sheets.</span></li>
                        <li><span>For <strong>Microsoft Fabric</strong>: upload the CSV files to a Lakehouse → <em>Load to Tables</em> → <em>New semantic model</em>.</span></li>
                    </ol>
                    <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-primary" onClick={downloadWorkbook} disabled={!tables.length}>
                            <Download size={16} /> Excel workbook
                        </button>
                        <button type="button" className="btn btn-outline" onClick={downloadAllCsv} disabled={!tables.length}>
                            <Download size={16} /> All CSV files
                        </button>
                    </div>
                </div>
            </div>

            {/* Tables */}
            <div className="panel">
                <div className="panel__title">Star schema tables</div>
                <p className="panel__sub">Rows come from the latest warehouse build. Download any table on its own.</p>
                <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
                    <table className="table-clean">
                        <thead>
                            <tr><th>Table</th><th>Type</th><th style={{ textAlign: 'right' }}>Rows</th><th style={{ textAlign: 'right' }}>Columns</th><th /></tr>
                        </thead>
                        <tbody>
                            {tables.map((t) => (
                                <tr key={t.name}>
                                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.86rem', color: 'var(--ink)' }}>{t.name}</td>
                                    <td><span className={`tag ${t.kind === 'fact' ? 'tag--fact' : 'tag--dim'}`}>{t.kind === 'fact' ? 'Fact' : 'Dimension'}</span></td>
                                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{(t.rows?.length || 0).toLocaleString()}</td>
                                    <td style={{ textAlign: 'right' }}>{t.rows?.[0] ? Object.keys(t.rows[0]).length : 0}</td>
                                    <td style={{ textAlign: 'right' }}>
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadCsv(t)}>
                                            <Download size={14} /> CSV
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {!tables.length && (
                                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>
                                    <Database size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                                    The warehouse has not been built yet. Open <strong>Data Warehouse</strong> and run the ETL first.
                                </td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '1.5rem' }}>
                {/* Relationships */}
                <div className="panel">
                    <div className="panel__title">Model relationships</div>
                    <p className="panel__sub">
                        Power BI usually detects these automatically. If not, create them in <em>Model view</em> as
                        many-to-one (*:1), single direction.
                    </p>
                    <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
                        <table className="table-clean">
                            <thead><tr><th>Fact table</th><th>Key</th><th>Dimension</th></tr></thead>
                            <tbody>
                                {RELATIONSHIPS.map(([f, k, d]) => (
                                    <tr key={`${f}-${k}`}>
                                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>{f.replace('dw_fact_', '')}</td>
                                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--brass-600)' }}>{k}</td>
                                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>{d.replace('dw_dim_', '')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* DAX */}
                <div className="panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                        <div>
                            <div className="panel__title">Ready-made DAX measures</div>
                            <p className="panel__sub">Paste into <em>New measure</em> to build KPI cards and charts.</p>
                        </div>
                        <CopyButton text={DAX_MEASURES} label="Copy DAX" />
                    </div>
                    <div className="code-block" style={{ marginTop: '1rem', maxHeight: 380, overflowY: 'auto' }}>{DAX_MEASURES}</div>
                    <a
                        href="https://learn.microsoft.com/power-query/connectors/postgresql"
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost btn-sm"
                        style={{ marginTop: '0.75rem' }}
                    >
                        Microsoft guide: PostgreSQL connector <ExternalLink size={14} />
                    </a>
                </div>
            </div>
        </div>
    );
};

export default PowerBITab;
