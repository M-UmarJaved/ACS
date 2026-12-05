import React, { useEffect, useState } from 'react';
import { Menu, X, ArrowRight, GraduationCap } from 'lucide-react';
import { useSchoolData } from '../context/SchoolDataContext';

const NAV_ITEMS = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'faculty', label: 'Faculty' },
    { id: 'facilities', label: 'Campus' },
    { id: 'blog', label: 'News' },
    { id: 'contact', label: 'Admissions' }
];

const Navbar = ({ currentPage, setCurrentPage, isLoggedIn, isAdmin, isDeveloper }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const { schoolData } = useSchoolData();

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const signedIn = isLoggedIn || isAdmin || isDeveloper;
    const portalLabel = isLoggedIn ? 'My Portal' : isAdmin ? 'Admin Dashboard' : isDeveloper ? 'System Console' : 'Sign In';

    const go = (page) => {
        setCurrentPage(page);
        setIsOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handlePortalClick = () => go(isLoggedIn ? 'portal' : isAdmin ? 'admin' : isDeveloper ? 'developer' : 'login');

    return (
        <nav className={`site-nav ${scrolled ? 'is-scrolled' : ''}`}>
            <div className="container site-nav__inner">
                <button className="site-brand" onClick={() => go('home')} aria-label="Go to home page">
                    <span className="site-brand__crest">
                        <img
                            src="/logo.png"
                            alt=""
                            onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                e.currentTarget.nextSibling.style.display = 'flex';
                            }}
                        />
                        <span className="site-brand__fallback"><GraduationCap size={18} /></span>
                    </span>
                    <span className="site-brand__text">
                        <span className="site-brand__name">{schoolData?.name || 'ACS School & College'}</span>
                        <span className="site-brand__place">Painsra · Faisalabad</span>
                    </span>
                </button>

                <div className="site-nav__links">
                    {NAV_ITEMS.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => go(item.id)}
                            className={`site-nav__link ${currentPage === item.id ? 'is-active' : ''}`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="site-nav__actions">
                    <button className="btn btn-primary btn-sm site-nav__cta" onClick={handlePortalClick}>
                        {signedIn && <span className="status-dot" />}
                        {portalLabel}
                        <ArrowRight size={15} />
                    </button>
                    <button
                        className="site-nav__toggle"
                        onClick={() => setIsOpen((v) => !v)}
                        aria-label="Toggle navigation menu"
                        aria-expanded={isOpen}
                    >
                        {isOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>

            <div className={`site-nav__drawer ${isOpen ? 'is-open' : ''}`}>
                {NAV_ITEMS.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => go(item.id)}
                        className={`site-nav__drawer-link ${currentPage === item.id ? 'is-active' : ''}`}
                    >
                        {item.label}
                    </button>
                ))}
                <button className="btn btn-primary" style={{ marginTop: '0.5rem' }} onClick={handlePortalClick}>
                    {portalLabel} <ArrowRight size={16} />
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
