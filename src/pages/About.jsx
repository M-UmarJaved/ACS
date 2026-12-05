import React from 'react';
import { Target, Eye, Award, CheckCircle2 } from 'lucide-react';
import { useSchoolData } from '../context/SchoolDataContext';

const About = () => {
    const { schoolData } = useSchoolData();

    const accreditations = schoolData?.about?.accreditations || [
        'Board of Intermediate and Secondary Education (BISE), Faisalabad',
        'Punjab School Education Department Registration',
        'Higher Secondary Science & Computer Laboratories Certification'
    ];

    const values = schoolData?.about?.values || [
        'Academic Rigor & Board Exam Readiness',
        'Integrity, Discipline & Character Formation',
        'Practical Scientific Inquiry & Lab Competence',
        'Partnership with Parents & Local Community',
        'Meritocracy & Need-Based Educational Access'
    ];

    return (
        <div style={{ background: '#FAF9F6', color: '#1E1C19' }}>
            {/* Page Header */}
            <section
                style={{
                    background: 'radial-gradient(700px 300px at 90% 0%, rgba(194, 155, 92, 0.22), transparent 60%), linear-gradient(160deg, #183129, #0F201B)',
                    color: '#ffffff',
                    padding: '3.5rem 0 3rem',
                    borderBottom: '1px solid rgba(255,255,255,0.06)'
                }}
            >
                <div className="container">
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#A8A196', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                        Institution Profile
                    </div>
                    <h1 style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.5rem)', fontWeight: 700, color: '#FAF9F6', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
                        About {schoolData?.name || 'ACS School & College'}
                    </h1>
                    <p style={{ fontSize: '0.98rem', color: '#A8A196', maxWidth: '640px', lineHeight: 1.6, margin: 0 }}>
                        Committed to structured, disciplined, and accessible education from early childhood through Higher Secondary (F.Sc / ICS / FA) in Painsra, Faisalabad.
                    </p>
                </div>
            </section>

            {/* Mission & Vision */}
            <section style={{ padding: '3.5rem 0', background: '#ffffff', borderBottom: '1px solid #F3F1EC' }}>
                <div className="container">
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                            gap: '1.5rem'
                        }}
                    >
                        <div className="card" style={{ background: '#FAF9F6' }}>
                            <div
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    background: '#ffffff',
                                    border: '1px solid #F3F1EC',
                                    borderRadius: '8px',
                                    color: '#1E1C19',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginBottom: '1rem'
                                }}
                            >
                                <Target size={20} />
                            </div>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.6rem', color: '#1E1C19' }}>
                                Institutional Mission
                            </h2>
                            <p style={{ fontSize: '0.92rem', lineHeight: 1.7, color: '#5C574F', margin: 0 }}>
                                {schoolData?.about?.mission ||
                                    'To provide students in Painsra and surrounding Faisalabad localities with rigorous academic preparation, strong moral grounding, and practical analytical skills for board examinations and university studies.'}
                            </p>
                        </div>

                        <div className="card" style={{ background: '#FAF9F6' }}>
                            <div
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    background: '#ffffff',
                                    border: '1px solid #F3F1EC',
                                    borderRadius: '8px',
                                    color: '#1E1C19',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginBottom: '1rem'
                                }}
                            >
                                <Eye size={20} />
                            </div>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.6rem', color: '#1E1C19' }}>
                                Educational Vision
                            </h2>
                            <p style={{ fontSize: '0.92rem', lineHeight: 1.7, color: '#5C574F', margin: 0 }}>
                                {schoolData?.about?.vision ||
                                    'To stand as a benchmark regional institution recognized for consistent BISE Faisalabad board distinctions, disciplined campus life, and data-informed academic mentorship.'}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* History & Core Values */}
            <section style={{ padding: '3.5rem 0', background: '#FAF9F6', borderBottom: '1px solid #F3F1EC' }}>
                <div className="container">
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                            gap: '2.5rem',
                            alignItems: 'start'
                        }}
                    >
                        <div>
                            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#5C574F', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.35rem' }}>
                                Institutional Background
                            </div>
                            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1E1C19', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
                                Serving Painsra &amp; District Faisalabad
                            </h2>
                            <p style={{ fontSize: '0.94rem', lineHeight: 1.8, color: '#5C574F', margin: 0 }}>
                                {schoolData?.about?.history ||
                                    'Established to bring quality secondary and higher secondary education directly to families along Jhang Road and Gojra Road in Painsra, ACS Higher Secondary School & College combines dedicated subject faculty, modern laboratories, and structured assessment tracking.'}
                            </p>
                        </div>

                        <div>
                            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#5C574F', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.35rem' }}>
                                Guiding Principles
                            </div>
                            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1E1C19', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
                                Core Academic Values
                            </h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                {values.map((val, idx) => (
                                    <div
                                        key={idx}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.65rem',
                                            padding: '0.75rem 1rem',
                                            background: '#ffffff',
                                            border: '1px solid #F3F1EC',
                                            borderRadius: '8px',
                                            fontSize: '0.88rem',
                                            fontWeight: 600,
                                            color: '#2E2B27'
                                        }}
                                    >
                                        <CheckCircle2 size={16} color="#2F6E4E" style={{ flexShrink: 0 }} />
                                        <span>{val}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Accreditations */}
            <section style={{ padding: '3.5rem 0', background: '#ffffff' }}>
                <div className="container">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
                        <Award size={20} color="#1E1C19" />
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#1E1C19', margin: 0 }}>
                            Affiliations &amp; Regulatory Standing
                        </h2>
                    </div>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                            gap: '1rem'
                        }}
                    >
                        {accreditations.map((accred, idx) => (
                            <div
                                key={idx}
                                style={{
                                    padding: '1.1rem 1.25rem',
                                    background: '#FAF9F6',
                                    borderRadius: '8px',
                                    border: '1px solid #F3F1EC',
                                    fontSize: '0.88rem',
                                    fontWeight: 600,
                                    color: '#1E1C19'
                                }}
                            >
                                {accred}
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default About;
