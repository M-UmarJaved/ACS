import React, { useState } from 'react';
import { User, Lock, AlertCircle, GraduationCap, ArrowRight, CheckCircle2 } from 'lucide-react';
import { developerCredentials } from '../data/schoolData';
import { useSchoolData } from '../context/SchoolDataContext';

const Login = ({ setIsLoggedIn, setIsAdmin, setIsDeveloper, setCurrentPage, setLoggedInStudent }) => {
    const { schoolData, adminCredentials, loading } = useSchoolData();
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [error, setError] = useState('');

    const authenticate = (rawUser, rawPass) => {
        setError('');
        const cleanUsername = (rawUser || '').trim();
        const cleanPassword = (rawPass || '').trim();

        // 1. Check Developer
        if (cleanUsername === developerCredentials.username && cleanPassword === developerCredentials.password) {
            setIsDeveloper(true);
            setIsAdmin(false);
            setIsLoggedIn(false);
            setLoggedInStudent(null);
            setCurrentPage('developer');
            return;
        }

        // 2. Check Admin (from database or default fallback)
        const adminUser = adminCredentials?.username || 'admin';
        const adminPass = adminCredentials?.password || 'admin123';
        if (cleanUsername === adminUser && cleanPassword === adminPass) {
            setIsAdmin(true);
            setIsDeveloper(false);
            setIsLoggedIn(false);
            setLoggedInStudent(null);
            setCurrentPage('admin');
            return;
        }

        // 3. Check Student (match by student ID, serial_number, or serialNumber)
        const student = (schoolData.students || []).find((s) => {
            const idMatch = s.id === cleanUsername;
            const serialMatch =
                String(s.serial_number ?? '') === cleanUsername ||
                String(s.serialNumber ?? '') === cleanUsername;
            const passMatch = s.password === cleanPassword;
            return (idMatch || serialMatch) && passMatch;
        });
        if (student) {
            setIsLoggedIn(true);
            setIsAdmin(false);
            setIsDeveloper(false);
            setLoggedInStudent(student);
            setCurrentPage('portal');
            return;
        }

        setError(loading
            ? 'School records are still loading. Please wait a few seconds and try again.'
            : 'Invalid credentials. Please verify your ID and password.');
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        authenticate(credentials.username, credentials.password);
    };

    const handleChange = (e) => {
        setCredentials({ ...credentials, [e.target.name]: e.target.value });
        setError('');
    };

    const handleQuickDemoLogin = (role) => {
        if (role === 'admin') {
            const u = adminCredentials?.username || 'admin';
            const p = adminCredentials?.password || 'admin123';
            setCredentials({ username: u, password: p });
            authenticate(u, p);
        } else if (role === 'student') {
            const demoStu = (schoolData.students || []).find((s) => s.id === 'STU001') || (schoolData.students || [])[0];
            const u = demoStu ? demoStu.id : 'STU001';
            const p = demoStu ? demoStu.password : 'password123';
            setCredentials({ username: u, password: p });
            authenticate(u, p);
        } else if (role === 'developer') {
            setCredentials({ username: developerCredentials.username, password: developerCredentials.password });
            authenticate(developerCredentials.username, developerCredentials.password);
        }
    };

    const [showPwd, setShowPwd] = useState(false);

    return (
        <div className="auth">
            <div className="auth__panel animate-fade-in">
                <aside className="auth__aside">
                    <div>
                        <div className="auth__brand">
                            <span className="auth__crest"><GraduationCap size={18} /></span>
                            <span>
                                <strong>{schoolData?.name || 'ACS School & College'}</strong>
                                <small>Painsra · Faisalabad</small>
                            </span>
                        </div>
                        <h2 className="auth__headline">One place for students, parents and administration.</h2>
                        <ul className="auth__points">
                            <li><CheckCircle2 size={17} /> Results, attendance and fee status for parents</li>
                            <li><CheckCircle2 size={17} /> Gradebook, admissions and fee ledger for the office</li>
                            <li><CheckCircle2 size={17} /> Data warehouse, analytics and AI assistant</li>
                        </ul>
                    </div>
                    <div className="auth__foot">Session 2025 – 2026</div>
                </aside>

                <div className="auth__form-wrap">
                    <h1 className="auth__title">Welcome back</h1>
                    <p className="auth__subtitle">Sign in with your staff username or student ID.</p>

                    <form onSubmit={handleSubmit} className="auth__form">
                        <label className="form-label" htmlFor="login-username">Username or student ID</label>
                        <div className="input-icon">
                            <User size={17} />
                            <input
                                id="login-username"
                                type="text"
                                name="username"
                                value={credentials.username}
                                onChange={handleChange}
                                className="form-input"
                                required
                                placeholder="e.g. admin or STU001"
                                autoComplete="username"
                                autoFocus
                            />
                        </div>

                        <label className="form-label" htmlFor="login-password" style={{ marginTop: '1.1rem' }}>Password</label>
                        <div className="input-icon">
                            <Lock size={17} />
                            <input
                                id="login-password"
                                type={showPwd ? 'text' : 'password'}
                                name="password"
                                value={credentials.password}
                                onChange={handleChange}
                                className="form-input"
                                required
                                placeholder="Your password"
                                autoComplete="current-password"
                            />
                            <button type="button" className="input-icon__toggle" onClick={() => setShowPwd((v) => !v)}>
                                {showPwd ? 'Hide' : 'Show'}
                            </button>
                        </div>

                        {error && (
                            <div className="alert alert--danger" role="alert">
                                <AlertCircle size={17} />
                                <span>{error}</span>
                            </div>
                        )}

                        <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '1.5rem' }}>
                            Sign in <ArrowRight size={17} />
                        </button>
                    </form>

                    <div className="auth__demo">
                        <div className="auth__demo-label">Demo access</div>
                        <div className="auth__demo-row">
                            <button type="button" className="chip" onClick={() => handleQuickDemoLogin('admin')}>Administrator</button>
                            <button type="button" className="chip" onClick={() => handleQuickDemoLogin('student')}>Student</button>
                            <button type="button" className="chip" onClick={() => handleQuickDemoLogin('developer')}>Developer</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
