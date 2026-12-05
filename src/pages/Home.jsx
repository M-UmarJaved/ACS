import React from 'react';
import {
    ArrowRight,
    BookOpen,
    FlaskConical,
    GraduationCap,
    Sprout,
    ShieldCheck,
    LineChart,
    CalendarDays,
    Quote,
    MapPin,
    Phone
} from 'lucide-react';
import { useSchoolData } from '../context/SchoolDataContext';
import useReveal from '../hooks/useReveal';

const DIVISIONS = [
    {
        icon: Sprout,
        level: 'Early Years & Primary',
        classes: 'Playgroup – Class 5',
        focus: 'Reading and numeracy in English and Urdu, Nazra Quran, and good habits from day one.'
    },
    {
        icon: BookOpen,
        level: 'Middle School',
        classes: 'Class 6 – Class 8',
        focus: 'General Science, computer skills, Tarjuma-tul-Quran and confident written expression.'
    },
    {
        icon: FlaskConical,
        level: 'Matriculation',
        classes: '9th & 10th · BISE Faisalabad',
        focus: 'Science and Humanities groups with weekly tests and full board preparation.'
    },
    {
        icon: GraduationCap,
        level: 'Intermediate',
        classes: 'F.Sc · ICS · FA',
        focus: 'Pre-Medical, Pre-Engineering, ICS and Humanities with laboratory practicals.'
    }
];

const PILLARS = [
    {
        icon: ShieldCheck,
        title: 'Disciplined, caring campus',
        text: 'Small classes and a safe, well-run environment where every child is known by name.'
    },
    {
        icon: LineChart,
        title: 'Progress you can see',
        text: 'Parents follow attendance, results and fee status online through the student portal.'
    },
    {
        icon: FlaskConical,
        title: 'Modern laboratories',
        text: 'Science and computer labs where students learn through hands-on practical work for BISE examinations.'
    }
];

// '2026-09-25' or an ISO timestamp → '25 Sep 2026'; anything else is shown as-is
const formatNoticeDate = (value) => {
    const s = String(value || '');
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return s;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

const Home = ({ setCurrentPage }) => {
    const { schoolData, biSummary, loading } = useSchoolData();
    useReveal(schoolData?.announcements?.length);

    const totalStudents = biSummary?.kpis?.totalStudents || schoolData?.students?.length || 0;
    const { CLASSES } = useSchoolData();
    const classCount = (CLASSES || []).length;
    const passRate = biSummary?.kpis?.overallPassRate;
    const attendance = biSummary?.kpis?.overallAttendancePct;

    // Show a dash until real figures have loaded (avoids flashing placeholder numbers)
    const stats = [
        { value: !loading && totalStudents ? totalStudents.toLocaleString() : '—', label: 'Students enrolled' },
        { value: !loading && classCount ? classCount : '—', label: 'Classes offered' },
        { value: !loading && passRate ? `${passRate}%` : '—', label: 'Exam pass rate' },
        { value: !loading && attendance ? `${attendance}%` : '—', label: 'Average attendance' }
    ];

    const go = (page) => {
        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const announcements = schoolData?.announcements || [];
    const testimonials = schoolData?.testimonials || [];

    return (
        <div className="home">
            {/* ─── Hero ─── */}
            <section className="hero">
                <div className="container hero__grid">
                    <div className="hero__copy">
                        <span className="eyebrow animate-fade-up">Admissions open · Session 2026</span>
                        <h1 className="hero__title animate-fade-up delay-1">
                            Where every student is <em>known</em>, guided and prepared to lead.
                        </h1>
                        <p className="hero__lead animate-fade-up delay-2">
                            {schoolData?.description ||
                                'ACS Higher Secondary School & College serves Painsra and Faisalabad with strong board preparation, modern laboratories and clear, transparent progress tracking for every family.'}
                        </p>
                        <div className="hero__actions animate-fade-up delay-3">
                            <button className="btn btn-primary btn-lg" onClick={() => go('contact')}>
                                Apply for admission <ArrowRight size={18} />
                            </button>
                            <button className="btn btn-outline btn-lg" onClick={() => go('login')}>
                                Parent & student portal
                            </button>
                        </div>
                        <div className="hero__meta animate-fade-up delay-4">
                            <span><MapPin size={15} /> Jhang Road, Painsra</span>
                            <span><Phone size={15} /> {schoolData?.contact?.phone || '0300 1333275'}</span>
                        </div>
                    </div>

                    <div className="hero__visual animate-fade-in delay-2" aria-hidden="true">
                        <div className="hero__card">
                            <div className="hero__crest">
                                <img src="/logo.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                            </div>
                            <div className="hero__motto">Ready to Lead.<br />Ready to Inspire.</div>
                            <div className="hero__rule" />
                            <div className="hero__affil">Affiliated with BISE Faisalabad</div>
                        </div>
                        <div className="hero__badge">
                            <span className="hero__badge-num">Playgroup → Intermediate</span>
                            <span className="hero__badge-label">One campus, one standard</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── Stats ─── */}
            <section className="stats-band">
                <div className="container stats-band__grid">
                    {stats.map((s, i) => (
                        <div key={s.label} className={`stat reveal delay-${i + 1}`}>
                            <div className="stat__value">{s.value}</div>
                            <div className="stat__label">{s.label}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ─── Programmes ─── */}
            <section className="section-block">
                <div className="container">
                    <div className="section-head reveal">
                        <span className="eyebrow">Academic programmes</span>
                        <h2 className="section-title">A clear path from the first day of school to university.</h2>
                    </div>
                    <div className="programme-grid">
                        {DIVISIONS.map((d, i) => (
                            <article key={d.level} className={`programme reveal delay-${i + 1}`}>
                                <div className="programme__icon"><d.icon size={22} strokeWidth={1.6} /></div>
                                <div className="programme__classes">{d.classes}</div>
                                <h3 className="programme__title">{d.level}</h3>
                                <p className="programme__text">{d.focus}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── Why ACS ─── */}
            <section className="section-block section-block--tinted">
                <div className="container split">
                    <div className="reveal">
                        <span className="eyebrow">Why families choose ACS</span>
                        <h2 className="section-title" style={{ marginTop: '0.9rem' }}>
                            High standards, delivered with warmth.
                        </h2>
                        <p className="section-lead" style={{ marginTop: '1rem' }}>
                            We combine traditional discipline with modern tools, so parents always know how their
                            child is doing and the school can act early when support is needed.
                        </p>
                        <button className="btn btn-outline" style={{ marginTop: '1.75rem' }} onClick={() => go('about')}>
                            Learn about our school <ArrowRight size={16} />
                        </button>
                    </div>
                    <div className="pillars">
                        {PILLARS.map((p, i) => (
                            <div key={p.title} className={`pillar reveal delay-${i + 1}`}>
                                <div className="pillar__icon"><p.icon size={20} strokeWidth={1.7} /></div>
                                <div>
                                    <h3 className="pillar__title">{p.title}</h3>
                                    <p className="pillar__text">{p.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── Notices ─── */}
            {announcements.length > 0 && (
                <section className="section-block">
                    <div className="container">
                        <div className="section-head section-head--row reveal">
                            <div>
                                <span className="eyebrow">Noticeboard</span>
                                <h2 className="section-title">Latest from campus</h2>
                            </div>
                            <button className="btn btn-ghost" onClick={() => go('blog')}>
                                All news <ArrowRight size={16} />
                            </button>
                        </div>
                        <div className="notice-grid">
                            {announcements.slice(0, 3).map((ann, i) => (
                                <article key={ann.id ?? i} className={`notice reveal delay-${i + 1}`}>
                                    <div className="notice__date"><CalendarDays size={14} /> {formatNoticeDate(ann.date)}</div>
                                    <h3 className="notice__title">{ann.title}</h3>
                                    <p className="notice__text">{ann.content}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ─── Testimonials ─── */}
            {testimonials.length > 0 && (
                <section className="section-block section-block--tinted">
                    <div className="container">
                        <div className="section-head reveal" style={{ textAlign: 'center', marginInline: 'auto' }}>
                            <span className="eyebrow">Parents & alumni</span>
                            <h2 className="section-title">In their words</h2>
                        </div>
                        <div className="quote-grid">
                            {testimonials.slice(0, 3).map((t, i) => (
                                <figure key={t.id ?? i} className={`quote reveal delay-${i + 1}`}>
                                    <Quote size={22} className="quote__mark" />
                                    <blockquote>{t?.text || ''}</blockquote>
                                    <figcaption>
                                        <span className="quote__avatar">{String(t?.name || 'A').charAt(0).toUpperCase()}</span>
                                        <span>
                                            <strong>{t?.name || 'Parent'}</strong>
                                            <small>{t?.role || 'Community member'}</small>
                                        </span>
                                    </figcaption>
                                </figure>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ─── CTA ─── */}
            <section className="section-block">
                <div className="container">
                    <div className="cta-panel reveal">
                        <div>
                            <h2 className="cta-panel__title">Visit the campus or start an application today.</h2>
                            <p className="cta-panel__text">
                                Our admissions office is open {schoolData?.contact?.hours || 'Monday – Saturday, 7:30 AM – 2:30 PM'}.
                            </p>
                        </div>
                        <div className="cta-panel__actions">
                            <button className="btn btn-gold btn-lg" onClick={() => go('contact')}>
                                Contact admissions <ArrowRight size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;
