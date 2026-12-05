import React from 'react';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';
import { useSchoolData } from '../context/SchoolDataContext';

const LINKS = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About the school' },
    { id: 'faculty', label: 'Faculty' },
    { id: 'facilities', label: 'Campus & labs' },
    { id: 'blog', label: 'News & notices' },
    { id: 'contact', label: 'Admissions' },
    { id: 'login', label: 'Portal sign in' }
];

const Footer = ({ setCurrentPage }) => {
    const { schoolData } = useSchoolData();
    const go = (id) => {
        setCurrentPage?.(id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <footer className="site-footer">
            <div className="container">
                <div className="site-footer__grid">
                    <div>
                        <div className="site-footer__brand">{schoolData?.name || 'ACS School & College'}</div>
                        <p className="site-footer__text">
                            {schoolData?.description ||
                                'Affiliated with BISE Faisalabad, offering education from Playgroup to Intermediate (F.Sc, ICS and FA).'}
                        </p>
                        <div className="site-footer__motto">Ready to Lead. Ready to Inspire.</div>
                    </div>

                    <div>
                        <h4 className="site-footer__heading">Explore</h4>
                        <ul className="site-footer__links">
                            {LINKS.map((l) => (
                                <li key={l.id}>
                                    <button type="button" onClick={() => go(l.id)}>{l.label}</button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h4 className="site-footer__heading">Visit us</h4>
                        <ul className="site-footer__contact">
                            <li><MapPin size={16} /><span>{schoolData?.contact?.address || 'Main Jhang Road, Painsra, District Faisalabad'}</span></li>
                            <li><Phone size={16} /><span>{schoolData?.contact?.phone || '0300 1333275'}</span></li>
                            <li><Mail size={16} /><span>{schoolData?.contact?.email || 'Infoacspainsra@gmail.com'}</span></li>
                            <li><Clock size={16} /><span>{schoolData?.contact?.hours || 'Mon – Sat: 7:30 AM – 2:30 PM'}</span></li>
                        </ul>
                    </div>
                </div>

                <div className="site-footer__bottom">
                    <span>© {new Date().getFullYear()} {schoolData?.name || 'ACS School & College'}. All rights reserved.</span>
                    <span>BISE Faisalabad affiliated · Painsra campus</span>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
