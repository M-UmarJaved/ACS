import React, { useState, useEffect, useMemo } from 'react';
import {
    Home, Award, Calendar, BookMarked, Wallet, User, LogOut, Globe, Menu, X,
    ArrowUp, ArrowDown, Minus, ChevronLeft, ChevronRight, CheckCircle2, AlertCircle,
    TrendingUp, Target, Phone, HeartPulse
} from 'lucide-react';
import { useSchoolData } from '../context/SchoolDataContext';
import { calcGrade, getBaseClass, canonicalSubjectName } from '../admin/utils/gradeUtils';

/* ───────────────────────── helpers ───────────────────────── */

const rs = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;

// 'MUHAMMAD AHMED' -> 'Muhammad Ahmed' (names are stored in capitals)
const titleCase = (v) => String(v || '').toLowerCase().replace(/(^|[\s.'-])([a-z])/g, (m, p, c) => p + c.toUpperCase());

// '2026-10-08' -> '8 Oct 2026'; other values are shown unchanged
const fmtDate = (v) => {
    const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return v || '';
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

const gradeTone = (pct) => (pct >= 80 ? 'good' : pct >= 60 ? 'fair' : pct >= 40 ? 'warn' : 'bad');

const feeNet = (h) =>
    (Number(h.tuitionFee) || 0) + (Number(h.labFee) || 0) + (Number(h.examFee) || 0) +
    (Number(h.admissionFee) || 0) + (Number(h.annualFee) || 0) + (Number(h.transportFee) || 0) +
    (Number(h.lateFine) || 0) - (Number(h.discount) || 0);

const Ring = ({ value, size = 132, stroke = 12, label }) => {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(100, Number(value) || 0));
    return (
        <svg width={size} height={size} className="ring" role="img" aria-label={`${pct}% ${label || ''}`}>
            <circle cx={size / 2} cy={size / 2} r={r} className="ring__track" strokeWidth={stroke} />
            <circle
                cx={size / 2} cy={size / 2} r={r}
                className={`ring__value ring__value--${gradeTone(pct)}`}
                strokeWidth={stroke}
                strokeDasharray={c}
                strokeDashoffset={c - (pct / 100) * c}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
            <text x="50%" y="48%" textAnchor="middle" className="ring__num">{pct}%</text>
            {label && <text x="50%" y="64%" textAnchor="middle" className="ring__label">{label}</text>}
        </svg>
    );
};

const AttendanceCalendar = ({ records }) => {
    const latest = useMemo(() => {
        const dates = (records || []).map((r) => r.date).filter(Boolean).sort();
        return dates.length ? new Date(`${dates[dates.length - 1]}T00:00:00`) : new Date();
    }, [records]);
    const [cursor, setCursor] = useState(new Date(latest.getFullYear(), latest.getMonth(), 1));

    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const monthRecs = (records || []).filter((r) => String(r.date || '').startsWith(prefix));
    const byDay = new Map(monthRecs.map((r) => [Number(String(r.date).slice(8, 10)), r.status]));
    const days = new Date(year, month + 1, 0).getDate();
    const blanks = new Date(year, month, 1).getDay();
    const count = (s) => monthRecs.filter((r) => r.status === s).length;

    return (
        <div className="panel">
            <div className="cal__head">
                <div>
                    <div className="panel__title">{cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</div>
                    <div className="panel__sub">{count('present')} present · {count('absent')} absent · {count('late')} late · {count('leave')} leave</div>
                </div>
                <div className="cal__nav">
                    <button type="button" onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="Previous month"><ChevronLeft size={18} /></button>
                    <button type="button" onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="Next month"><ChevronRight size={18} /></button>
                </div>
            </div>
            <div className="cal__grid">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="cal__dow">{d}</div>)}
                {Array.from({ length: blanks }, (_, i) => <div key={`b${i}`} />)}
                {Array.from({ length: days }, (_, i) => {
                    const day = i + 1;
                    const status = byDay.get(day);
                    return (
                        <div key={day} className={`cal__day ${status ? `cal__day--${status}` : ''}`} title={status || 'No record'}>
                            {day}
                        </div>
                    );
                })}
            </div>
            <div className="cal__legend">
                {['present', 'absent', 'late', 'leave'].map((s) => (
                    <span key={s}><i className={`cal__dot cal__day--${s}`} /> {s.charAt(0).toUpperCase() + s.slice(1)}</span>
                ))}
            </div>
        </div>
    );
};

/* ───────────────────────── portal ───────────────────────── */

const StudentPortal = ({ student, setIsLoggedIn, setIsAdmin, setIsDeveloper, setCurrentPage, setLoggedInStudent }) => {
    const { schoolData, TERMS, WEIGHTS } = useSchoolData();
    const [activeTab, setActiveTab] = useState('overview');
    const [selectedPrevTerm, setSelectedPrevTerm] = useState(0);
    const classTerms = (TERMS && !Array.isArray(TERMS)
        ? (TERMS[student?.grade] || TERMS[getBaseClass(student?.grade)] || [])
        : (Array.isArray(TERMS) ? TERMS : []));
    const [selectedTerm, setSelectedTerm] = useState(classTerms[0] || '');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const handleLogout = () => {
        setIsLoggedIn(false);
        if (setIsAdmin) setIsAdmin(false);
        if (setIsDeveloper) setIsDeveloper(false);
        setLoggedInStudent(null);
        setCurrentPage('home');
    };

    useEffect(() => {
        if (!student) setCurrentPage('login');
    }, [student, setCurrentPage]);

    if (!student) return null;

    // Use live data from context (updated by teachers) when available
    const rawStudent = (schoolData?.students || []).find((s) => s.id === student.id) || student;

    const getSubjectTotalForClass = (className, sub, term) => {
        const t = term || 'Current';
        if (WEIGHTS) {
            const classW = WEIGHTS[className];
            if (classW && classW[t] && typeof classW[t] === 'object' && classW[t][sub] !== undefined && classW[t][sub] !== '') return Number(classW[t][sub]);
            if (classW && typeof classW[sub] === 'number') return Number(classW[sub]);
            if (WEIGHTS[t] && typeof WEIGHTS[t] === 'object' && WEIGHTS[t][sub] !== undefined && WEIGHTS[t][sub] !== '') return Number(WEIGHTS[t][sub]);
            if (typeof WEIGHTS[sub] === 'number') return Number(WEIGHTS[sub]);
        }
        return 100;
    };

    // Recalculate results against the class's current total marks, de-duplicating subjects
    const resMap = new Map();
    (rawStudent.results || []).forEach((r) => {
        if (!r || !r.subject) return;
        const canonSub = canonicalSubjectName(r.subject);
        const termName = r.term || 'Current';
        const key = `${termName.trim().toLowerCase()}__${canonSub.toLowerCase()}`;
        const subTotal = getSubjectTotalForClass(rawStudent.grade, canonSub, termName);
        const numObtained = r.obtained === 'A' ? 0 : Number(r.obtained || 0);
        const pct = subTotal > 0 ? Math.round((numObtained / subTotal) * 100) : 0;
        resMap.set(key, { ...r, subject: canonSub, total: subTotal, percentage: pct, grade: r.obtained === 'A' ? 'F' : calcGrade(pct) });
    });
    const results = Array.from(resMap.values());

    const feeHistory = rawStudent.feeHistory || rawStudent.fee_history || [];
    const previousResults = rawStudent.previousResults || rawStudent.previous_results || [];
    const attendance = rawStudent.attendance && typeof rawStudent.attendance === 'object' ? rawStudent.attendance : {};
    const att = {
        total: Number(attendance.total) || 0,
        present: Number(attendance.present) || 0,
        absent: Number(attendance.absent) || 0,
        late: Number(attendance.late) || 0,
        percentage: Number(attendance.percentage) || 0,
        records: Array.isArray(attendance.records) ? attendance.records : []
    };

    const getTermResults = (termLabel) => results.filter((r) => r.term === termLabel);
    const termResults = selectedTerm ? getTermResults(selectedTerm) : results;
    const avg = termResults.length ? termResults.reduce((s, r) => s + r.percentage, 0) / termResults.length : 0;
    const sorted = [...termResults].sort((a, b) => b.percentage - a.percentage);
    const best = sorted[0];
    const weakest = sorted.length > 1 ? sorted[sorted.length - 1] : null;
    const termTotals = termResults.reduce((acc, r) => ({ obt: acc.obt + (r.obtained === 'A' ? 0 : Number(r.obtained) || 0), tot: acc.tot + (Number(r.total) || 0) }), { obt: 0, tot: 0 });

    const getTrend = (subject) => {
        if (!previousResults.length) return null;
        const last = (previousResults[previousResults.length - 1].results || []).find((r) => canonicalSubjectName(r.subject) === subject);
        const current = termResults.find((r) => r.subject === subject);
        if (!last || !current) return null;
        const diff = current.percentage - Number(last.percentage || 0);
        if (diff > 0) return { Icon: ArrowUp, tone: 'up', text: `+${diff}%` };
        if (diff < 0) return { Icon: ArrowDown, tone: 'down', text: `${diff}%` };
        return { Icon: Minus, tone: 'flat', text: '0%' };
    };

    const dueMonths = feeHistory.filter((h) => h.status === 'unpaid' || h.status === 'partial');
    const paidMonths = feeHistory.filter((h) => h.status === 'paid');
    const outstanding = dueMonths.reduce((s, h) => s + Math.max(0, feeNet(h) - (Number(h.paidAmount) || 0)), 0);
    const adm = rawStudent.admissions?.[0] || {};
    const displayName = titleCase(rawStudent.name) || 'Student';
    const firstName = displayName.split(' ')[0];
    const initials = String(rawStudent.name || 'S').split(' ').slice(0, 2).map((p) => p.charAt(0)).join('');

    const tabs = [
        { id: 'overview', label: 'Overview', icon: Home, desc: 'A summary of your studies this term.' },
        { id: 'results', label: 'Results', icon: Award, desc: 'Marks and grades for each subject.' },
        { id: 'attendance', label: 'Attendance', icon: Calendar, desc: 'Your attendance record day by day.' },
        { id: 'history', label: 'Past results', icon: BookMarked, desc: 'Results from earlier terms.' },
        { id: 'fees', label: 'Fees', icon: Wallet, desc: 'Monthly fee payments and dues.' },
        { id: 'profile', label: 'Profile', icon: User, desc: 'Your personal and family details.' }
    ];
    const active = tabs.find((t) => t.id === activeTab);
    const go = (id) => { setActiveTab(id); setIsSidebarOpen(false); };

    const TermSwitcher = () => (
        classTerms.length > 0 && (
            <div className="seg" role="tablist" aria-label="Choose term">
                {classTerms.map((t) => {
                    const n = getTermResults(t).length;
                    return (
                        <button key={t} type="button" className={`seg__btn ${selectedTerm === t ? 'is-active' : ''}`} onClick={() => setSelectedTerm(t)} disabled={n === 0}>
                            {t}{n === 0 ? ' · no marks' : ''}
                        </button>
                    );
                })}
            </div>
        )
    );

    const ResultsTable = ({ rows, showTrend }) => (
        <div className="table-wrap">
            <table className="table-clean">
                <thead>
                    <tr>
                        <th>Subject</th>
                        <th style={{ textAlign: 'right' }}>Marks</th>
                        <th style={{ width: '32%' }}>Score</th>
                        <th style={{ textAlign: 'center' }}>Grade</th>
                        {showTrend && <th style={{ textAlign: 'right' }}>Change</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => {
                        const trend = showTrend ? getTrend(r.subject) : null;
                        return (
                            <tr key={r.subject}>
                                <td className="cell-strong">{r.subject}</td>
                                <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                                    {r.obtained === 'A' ? 'Absent' : `${r.obtained} / ${r.total}`}
                                </td>
                                <td>
                                    <div className="bar"><div className={`bar__fill bar__fill--${gradeTone(r.percentage)}`} style={{ width: `${Math.max(3, r.percentage)}%` }} /></div>
                                    <span className="bar__label">{r.percentage}%</span>
                                </td>
                                <td style={{ textAlign: 'center' }}><span className={`grade-pill grade-pill--${gradeTone(r.percentage)}`}>{r.grade}</span></td>
                                {showTrend && (
                                    <td style={{ textAlign: 'right' }}>
                                        {trend ? <span className={`trend trend--${trend.tone}`}><trend.Icon size={14} /> {trend.text}</span> : <span className="muted">—</span>}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );

    const Empty = ({ icon: Icon, title, text }) => (
        <div className="empty">
            <span className="empty__icon"><Icon size={22} /></span>
            <div className="empty__title">{title}</div>
            <p>{text}</p>
        </div>
    );

    return (
        <div className="dashboard-container">
            <div className={`sidebar-overlay ${isSidebarOpen ? 'open' : ''}`} onClick={() => setIsSidebarOpen(false)} />

            {/* ── Sidebar ── */}
            <aside className={`dashboard-sidebar admin-side ${isSidebarOpen ? 'open' : ''}`}>
                <div className="admin-side__brand">
                    <span className="admin-side__crest">
                        <img src="/logo.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    </span>
                    <span className="admin-side__brand-text">
                        <strong>ACS School &amp; College</strong>
                        <small>Student portal</small>
                    </span>
                    <button className="mobile-menu-btn admin-side__close" onClick={() => setIsSidebarOpen(false)} aria-label="Close menu"><X size={20} /></button>
                </div>

                <div className="side-profile">
                    <span className="side-profile__avatar">
                        {(rawStudent.photo || rawStudent.image) ? <img src={rawStudent.photo || rawStudent.image} alt="" /> : initials}
                    </span>
                    <span className="side-profile__text">
                        <strong>{displayName}</strong>
                        <small>{rawStudent.grade} · {rawStudent.id}</small>
                    </span>
                </div>

                <nav className="admin-side__nav">
                    {tabs.map((t) => (
                        <button key={t.id} onClick={() => go(t.id)} className={`admin-side__link ${activeTab === t.id ? 'is-active' : ''}`}>
                            <t.icon size={18} strokeWidth={1.8} /> <span>{t.label}</span>
                            {t.id === 'fees' && dueMonths.length > 0 && <em className="admin-side__badge admin-side__badge--alert">{dueMonths.length}</em>}
                        </button>
                    ))}
                </nav>

                <div className="admin-side__footer">
                    <button onClick={() => setCurrentPage('home')} className="admin-side__link admin-side__link--muted"><Globe size={17} strokeWidth={1.8} /> <span>School website</span></button>
                    <button onClick={handleLogout} className="admin-side__link admin-side__link--danger"><LogOut size={17} strokeWidth={1.8} /> <span>Sign out</span></button>
                </div>
            </aside>

            {/* ── Main ── */}
            <main className="dashboard-main admin-main">
                <header className="dashboard-header admin-topbar">
                    <div className="admin-topbar__title">
                        <button className="mobile-menu-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)} aria-label="Open menu"><Menu size={22} /></button>
                        <div>
                            <h1>{active?.label}</h1>
                            <p>{active?.desc}</p>
                        </div>
                    </div>
                    <div className="admin-topbar__actions">
                        <span className="admin-pill">{rawStudent.grade}{selectedTerm ? ` · ${selectedTerm}` : ''}</span>
                    </div>
                </header>

                <div className="dashboard-content admin-content">
                    {/* ════ OVERVIEW ════ */}
                    {activeTab === 'overview' && (
                        <div className="stack animate-fade-in">
                            <section className="admin-welcome">
                                <div className="welcome-id">
                                    <span className="welcome-id__avatar">
                                        {(rawStudent.photo || rawStudent.image) ? <img src={rawStudent.photo || rawStudent.image} alt="" /> : initials}
                                    </span>
                                    <div>
                                        <span className="eyebrow">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                                        <h2>Assalam-o-Alaikum, {firstName}.</h2>
                                        <p>{rawStudent.grade} · Student ID {rawStudent.id}</p>
                                    </div>
                                </div>
                                <TermSwitcher />
                            </section>

                            <section className="kpi-row">
                                <button type="button" className="kpi" onClick={() => go('results')}>
                                    <span className="kpi__icon"><TrendingUp size={18} /></span>
                                    <span className="kpi__label">Term average</span>
                                    <span className="kpi__value">{termResults.length ? `${avg.toFixed(1)}%` : '—'}</span>
                                    <span className="kpi__sub">{termResults.length ? `${termTotals.obt} / ${termTotals.tot} marks · Grade ${calcGrade(avg)}` : 'No marks entered yet'}</span>
                                </button>
                                <button type="button" className="kpi" onClick={() => go('attendance')}>
                                    <span className="kpi__icon"><Calendar size={18} /></span>
                                    <span className="kpi__label">Attendance</span>
                                    <span className="kpi__value">{att.total ? `${att.percentage}%` : '—'}</span>
                                    <span className="kpi__sub">{att.present} of {att.total} days present</span>
                                </button>
                                <button type="button" className="kpi" onClick={() => go('results')}>
                                    <span className="kpi__icon"><Award size={18} /></span>
                                    <span className="kpi__label">Best subject</span>
                                    <span className="kpi__value kpi__value--sm">{best ? best.subject : '—'}</span>
                                    <span className="kpi__sub">{best ? `${best.percentage}% · Grade ${best.grade}` : 'No marks entered yet'}</span>
                                </button>
                                <button type="button" className="kpi" onClick={() => go('fees')}>
                                    <span className={`kpi__icon ${dueMonths.length ? 'kpi__icon--alert' : ''}`}><Wallet size={18} /></span>
                                    <span className="kpi__label">Fees</span>
                                    <span className={`kpi__value ${dueMonths.length ? 'text-danger' : 'text-success'}`}>{dueMonths.length ? 'Due' : 'Paid'}</span>
                                    <span className="kpi__sub">{dueMonths.length ? `${rs(outstanding)} outstanding` : `${paidMonths.length} months cleared`}</span>
                                </button>
                            </section>

                            <div className="split-2">
                                <div className="panel">
                                    <div className="panel__row">
                                        <div>
                                            <div className="panel__title">Subject scores</div>
                                            <div className="panel__sub">{selectedTerm || 'All terms'}</div>
                                        </div>
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => go('results')}>Full results <ChevronRight size={15} /></button>
                                    </div>
                                    {termResults.length ? (
                                        <div className="score-list">
                                            {sorted.map((r) => (
                                                <div key={r.subject} className="score-list__row">
                                                    <span className="score-list__name">{r.subject}</span>
                                                    <div className="bar"><div className={`bar__fill bar__fill--${gradeTone(r.percentage)}`} style={{ width: `${Math.max(3, r.percentage)}%` }} /></div>
                                                    <span className="score-list__pct">{r.percentage}%</span>
                                                    <span className={`grade-pill grade-pill--${gradeTone(r.percentage)}`}>{r.grade}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <Empty icon={Award} title="No marks yet" text="Marks for this term will appear here once your teachers enter them." />
                                    )}
                                </div>

                                <div className="stack">
                                    <div className="panel panel--center">
                                        <div className="panel__title">Attendance</div>
                                        <Ring value={att.percentage} label="present" />
                                        <div className="mini-stats">
                                            <div><strong>{att.present}</strong><span>Present</span></div>
                                            <div><strong>{att.absent}</strong><span>Absent</span></div>
                                            <div><strong>{att.late}</strong><span>Late</span></div>
                                        </div>
                                    </div>
                                    {weakest && (
                                        <div className="callout">
                                            <Target size={18} />
                                            <div>
                                                <strong>Focus area: {weakest.subject}</strong>
                                                <p>You scored {weakest.percentage}% ({weakest.obtained} / {weakest.total}). Extra practice here will lift your overall average.</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ════ RESULTS ════ */}
                    {activeTab === 'results' && (
                        <div className="stack animate-fade-in">
                            <TermSwitcher />
                            {termResults.length ? (
                                <>
                                    <section className="kpi-row">
                                        <div className="kpi"><span className="kpi__label">Average</span><span className="kpi__value">{avg.toFixed(1)}%</span><span className="kpi__sub">Overall grade {calcGrade(avg)}</span></div>
                                        <div className="kpi"><span className="kpi__label">Total marks</span><span className="kpi__value">{termTotals.obt}</span><span className="kpi__sub">out of {termTotals.tot}</span></div>
                                        <div className="kpi"><span className="kpi__label">Highest</span><span className="kpi__value kpi__value--sm">{best?.subject}</span><span className="kpi__sub">{best?.percentage}%</span></div>
                                        <div className="kpi"><span className="kpi__label">Needs focus</span><span className="kpi__value kpi__value--sm">{weakest?.subject || '—'}</span><span className="kpi__sub">{weakest ? `${weakest.percentage}%` : ''}</span></div>
                                    </section>
                                    <div className="panel">
                                        <div className="panel__title">{selectedTerm || 'All terms'}</div>
                                        <div className="panel__sub">Marks are shown against each subject's total for your class.</div>
                                        <ResultsTable rows={sorted} showTrend />
                                    </div>
                                </>
                            ) : (
                                <div className="panel"><Empty icon={Award} title="No marks for this term" text="Choose another term above, or check back after your teachers enter marks." /></div>
                            )}
                        </div>
                    )}

                    {/* ════ ATTENDANCE ════ */}
                    {activeTab === 'attendance' && (
                        <div className="stack animate-fade-in">
                            <div className="split-2 split-2--narrow">
                                <div className="panel panel--center">
                                    <div className="panel__title">This session</div>
                                    <Ring value={att.percentage} size={168} stroke={14} label="attendance" />
                                    <p className="panel__sub" style={{ textAlign: 'center' }}>
                                        {att.percentage >= 90 ? 'Excellent attendance — keep it up.' : att.percentage >= 75 ? 'Good, but try not to miss more days.' : 'Attendance is low. Please speak to your class teacher.'}
                                    </p>
                                </div>
                                <div className="kpi-row kpi-row--2">
                                    <div className="kpi"><span className="kpi__label">School days</span><span className="kpi__value">{att.total}</span><span className="kpi__sub">Recorded this session</span></div>
                                    <div className="kpi"><span className="kpi__label">Present</span><span className="kpi__value text-success">{att.present}</span><span className="kpi__sub">Days in school</span></div>
                                    <div className="kpi"><span className="kpi__label">Absent</span><span className="kpi__value text-danger">{att.absent}</span><span className="kpi__sub">Days missed</span></div>
                                    <div className="kpi"><span className="kpi__label">Late</span><span className="kpi__value">{att.late}</span><span className="kpi__sub">Late arrivals</span></div>
                                </div>
                            </div>
                            {att.records.length ? (
                                <AttendanceCalendar records={att.records} />
                            ) : (
                                <div className="panel"><Empty icon={Calendar} title="No daily records yet" text="Your day-by-day attendance will appear here." /></div>
                            )}
                        </div>
                    )}

                    {/* ════ PAST RESULTS ════ */}
                    {activeTab === 'history' && (
                        <div className="stack animate-fade-in">
                            {previousResults.length ? (() => {
                                const showCurrent = selectedPrevTerm === -1;
                                const rows = (showCurrent ? results : (previousResults[selectedPrevTerm]?.results || []))
                                    .map((r) => ({ ...r, subject: canonicalSubjectName(r.subject), percentage: Number(r.percentage) || 0, grade: r.grade || calcGrade(Number(r.percentage) || 0) }))
                                    .sort((a, b) => b.percentage - a.percentage);
                                const termAvg = rows.length ? rows.reduce((s, r) => s + r.percentage, 0) / rows.length : 0;
                                return (
                                    <>
                                        <div className="seg">
                                            {previousResults.map((t, idx) => (
                                                <button key={idx} type="button" className={`seg__btn ${selectedPrevTerm === idx ? 'is-active' : ''}`} onClick={() => setSelectedPrevTerm(idx)}>{t.term}</button>
                                            ))}
                                            <button type="button" className={`seg__btn ${showCurrent ? 'is-active' : ''}`} onClick={() => setSelectedPrevTerm(-1)}>All current marks</button>
                                        </div>
                                        <div className="panel">
                                            <div className="panel__row">
                                                <div>
                                                    <div className="panel__title">{showCurrent ? 'Current session' : previousResults[selectedPrevTerm]?.term}</div>
                                                    <div className="panel__sub">{rows.length} subjects</div>
                                                </div>
                                                <div className="avg-badge"><span>Average</span><strong>{termAvg.toFixed(1)}%</strong></div>
                                            </div>
                                            {rows.length ? <ResultsTable rows={rows} /> : <Empty icon={BookMarked} title="No marks recorded" text="This term has no saved marks." />}
                                        </div>
                                    </>
                                );
                            })() : (
                                <div className="panel"><Empty icon={BookMarked} title="No past results yet" text="Results from earlier terms will appear here once they are archived by the school." /></div>
                            )}
                        </div>
                    )}

                    {/* ════ FEES ════ */}
                    {activeTab === 'fees' && (
                        <div className="stack animate-fade-in">
                            {feeHistory.length > 0 && (
                                dueMonths.length ? (
                                    <div className="banner banner--danger">
                                        <AlertCircle size={22} />
                                        <div>
                                            <strong>{dueMonths.length} month{dueMonths.length > 1 ? 's' : ''} with fees due · {rs(outstanding)}</strong>
                                            <p>Please clear the balance at the school office: {dueMonths.map((h) => h.month).join(', ')}.</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="banner banner--success">
                                        <CheckCircle2 size={22} />
                                        <div>
                                            <strong>All fees are paid</strong>
                                            <p>Thank you — all {paidMonths.length} months are cleared.</p>
                                        </div>
                                    </div>
                                )
                            )}
                            {feeHistory.length ? (
                                <div className="panel">
                                    <div className="panel__title">Monthly fee record</div>
                                    <div className="panel__sub">Newest month first.</div>
                                    <div className="table-wrap">
                                        <table className="table-clean">
                                            <thead>
                                                <tr>
                                                    <th>Month</th>
                                                    <th style={{ textAlign: 'right' }}>Fee</th>
                                                    <th style={{ textAlign: 'right' }}>Paid</th>
                                                    <th style={{ textAlign: 'right' }}>Balance</th>
                                                    <th>Status</th>
                                                    <th>Paid on</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {[...feeHistory].reverse().map((h) => {
                                                    const net = feeNet(h);
                                                    const paid = h.status === 'paid' && !h.paidAmount ? net : Number(h.paidAmount) || 0;
                                                    const bal = Math.max(0, net - paid);
                                                    return (
                                                        <tr key={h.month}>
                                                            <td className="cell-strong">{h.month}</td>
                                                            <td style={{ textAlign: 'right' }}>{net ? rs(net) : '—'}</td>
                                                            <td style={{ textAlign: 'right' }}>{paid ? rs(paid) : '—'}</td>
                                                            <td style={{ textAlign: 'right' }} className={bal ? 'text-danger' : ''}>{bal ? rs(bal) : '—'}</td>
                                                            <td><span className={`status status--${h.status === 'paid' ? 'paid' : h.status === 'partial' ? 'partial' : 'due'}`}>{h.status === 'paid' ? 'Paid' : h.status === 'partial' ? 'Part paid' : 'Due'}</span></td>
                                                            <td className="muted">{h.paidOn ? fmtDate(h.paidOn) : '—'}</td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ) : (
                                <div className="panel"><Empty icon={Wallet} title="No fee records yet" text="Your monthly fees will appear here once the school opens fee months." /></div>
                            )}
                        </div>
                    )}

                    {/* ════ PROFILE ════ */}
                    {activeTab === 'profile' && (
                        <div className="stack animate-fade-in">
                            <section className="admin-welcome">
                                <div className="welcome-id">
                                    <span className="welcome-id__avatar welcome-id__avatar--lg">
                                        {(rawStudent.photo || rawStudent.image) ? <img src={rawStudent.photo || rawStudent.image} alt="" /> : initials}
                                    </span>
                                    <div>
                                        <span className="eyebrow">Student profile</span>
                                        <h2>{displayName}</h2>
                                        <p>{rawStudent.grade} · ID {rawStudent.id}{adm.group ? ` · ${adm.group}` : ''}</p>
                                    </div>
                                </div>
                            </section>
                            <div className="info-grid">
                                {[
                                    { title: 'Personal details', icon: User, rows: [['Gender', adm.gender], ['Date of birth', fmtDate(adm.dob)], ['B-Form number', adm.bForm], ['Nationality', adm.nationality], ['Religion', adm.religion], ['Admitted on', fmtDate(adm.admissionDate)]] },
                                    { title: 'Parent & contact', icon: Phone, rows: [["Father's name", titleCase(adm.fatherName)], ["Father's CNIC", adm.fatherCnic], ['Phone', adm.contact || adm.phone], ['WhatsApp', adm.whatsapp], ['Home address', adm.address]] },
                                    { title: 'Health', icon: HeartPulse, rows: [['Allergies', adm.allergies === 'Yes' ? (adm.allergiesDetails || 'Yes') : 'None reported'], ['Medical conditions', adm.chronicCondition === 'Yes' ? (adm.chronicConditionDetails || 'Yes') : 'None reported']] }
                                ].map((card) => (
                                    <div key={card.title} className="panel">
                                        <div className="panel__title panel__title--icon"><card.icon size={17} /> {card.title}</div>
                                        <dl className="info-list">
                                            {card.rows.map(([k, v]) => (
                                                <div key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>
                                            ))}
                                        </dl>
                                    </div>
                                ))}
                            </div>
                            <p className="panel__sub" style={{ textAlign: 'center' }}>To correct any of these details, please contact the school office.</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default StudentPortal;
