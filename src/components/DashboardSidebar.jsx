import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

const DashboardSidebar = ({
    brandSubtitle = 'Administration',
    profile = null,
    groups = [],
    activeId,
    onSelect,
    footerActions = [],
    open = false,
    onClose,
    collapsed = false,
    onToggleCollapse
}) => {
    const navRef = useRef(null);
    const [hasMoreBelow, setHasMoreBelow] = useState(false);
    const [tabletExpanded, setTabletExpanded] = useState(false);

    // Check if nav has scrollable content below the fold
    const checkScrollMask = useCallback(() => {
        const el = navRef.current;
        if (!el) return;
        const more = el.scrollHeight > el.clientHeight + 2 && el.scrollTop + el.clientHeight < el.scrollHeight - 4;
        setHasMoreBelow(more);
    }, []);

    useEffect(() => {
        checkScrollMask();
        window.addEventListener('resize', checkScrollMask);
        return () => window.removeEventListener('resize', checkScrollMask);
    }, [checkScrollMask, groups, collapsed, tabletExpanded, open]);

    // Close mobile drawer or tablet overlay on Escape key
    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (open && onClose) onClose();
                if (tabletExpanded) setTabletExpanded(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose, tabletExpanded]);

    // Lock body scrolling while mobile drawer is open
    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [open]);

    const handleItemClick = (id) => {
        if (onSelect) onSelect(id);
        if (onClose) onClose();
        if (tabletExpanded) setTabletExpanded(false);
    };

    const handleToggleDesktopOrTablet = () => {
        if (typeof window !== 'undefined' && window.innerWidth >= 900 && window.innerWidth < 1200) {
            setTabletExpanded((prev) => !prev);
        } else if (onToggleCollapse) {
            onToggleCollapse();
        }
    };

    const accountInitials = profile?.initials || (brandSubtitle.toLowerCase().includes('student') ? 'S' : 'A');
    const accountName = profile?.name || 'Administrator';
    const accountMeta = profile?.meta || brandSubtitle;

    const sidebarClasses = [
        'dashboard-sidebar',
        'admin-side',
        open ? 'open' : '',
        collapsed ? 'is-collapsed' : '',
        tabletExpanded ? 'is-tablet-expanded' : ''
    ].filter(Boolean).join(' ');

    return (
        <>
            {/* Mobile drawer overlay & tablet expanded overlay */}
            <div
                className={`sidebar-overlay ${open ? 'open' : ''} ${tabletExpanded ? 'is-tablet-open' : ''}`}
                onClick={() => {
                    if (open && onClose) onClose();
                    if (tabletExpanded) setTabletExpanded(false);
                }}
                aria-hidden="true"
            />

            <aside className={sidebarClasses} aria-label={`${brandSubtitle} navigation`}>
                {/* Brand row */}
                <div className="admin-side__brand">
                    <span className="admin-side__crest">
                        <img src="/logo.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    </span>
                    <span className="admin-side__brand-text">
                        <strong>ACS School &amp; College</strong>
                        <small>{brandSubtitle}</small>
                    </span>

                    {/* Desktop collapse / Tablet overlay expand toggle */}
                    <button
                        type="button"
                        className="admin-side__collapse-btn"
                        onClick={handleToggleDesktopOrTablet}
                        title={collapsed || !tabletExpanded ? 'Toggle sidebar' : 'Collapse sidebar'}
                        aria-label="Toggle sidebar width"
                    >
                        <ChevronLeft size={16} className="icon-collapse" />
                        <ChevronRight size={16} className="icon-expand" />
                    </button>

                    {/* Mobile close button */}
                    <button
                        type="button"
                        className="mobile-menu-btn admin-side__close"
                        onClick={onClose}
                        aria-label="Close menu"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Optional Student Profile Card */}
                {profile && (
                    <div className="side-profile" title={`${profile.name}${profile.meta ? ` · ${profile.meta}` : ''}`}>
                        <span className="side-profile__avatar">
                            {profile.photo ? <img src={profile.photo} alt="" /> : profile.initials}
                        </span>
                        <span className="side-profile__text">
                            <strong>{profile.name}</strong>
                            {profile.meta && <small>{profile.meta}</small>}
                        </span>
                    </div>
                )}

                {/* Navigation groups */}
                <nav
                    ref={navRef}
                    onScroll={checkScrollMask}
                    className={`admin-side__nav ${hasMoreBelow ? 'has-more-below' : ''}`}
                >
                    {groups.map((group, gIdx) => (
                        <div key={group.label || `group-${gIdx}`} className="admin-side__section">
                            {group.label && (
                                <div className="admin-side__group" aria-hidden="true">
                                    <span>{group.label}</span>
                                </div>
                            )}
                            {gIdx > 0 && <div className="admin-side__divider" aria-hidden="true" />}
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const isActive = activeId === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => handleItemClick(item.id)}
                                        className={`admin-side__link ${isActive ? 'is-active' : ''}`}
                                        title={item.label}
                                        aria-label={item.label}
                                        aria-current={isActive ? 'page' : undefined}
                                    >
                                        <span className="admin-side__icon-wrap">
                                            <Icon size={17} strokeWidth={1.85} />
                                            {item.badge && (
                                                <span
                                                    className={`admin-side__dot ${item.badgeTone === 'alert' ? 'admin-side__dot--alert' : ''}`}
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </span>
                                        <span className="admin-side__label">{item.label}</span>
                                        {item.badge && (
                                            <em className={`admin-side__badge ${item.badgeTone === 'alert' ? 'admin-side__badge--alert' : ''}`}>
                                                {item.badge}
                                            </em>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                {/* Compact Footer */}
                <div className="admin-side__footer">
                    <div className="admin-side__account" title={`${accountName} · ${accountMeta}`}>
                        <span className="admin-side__avatar">
                            {profile?.photo ? <img src={profile.photo} alt="" /> : accountInitials}
                        </span>
                        <span className="admin-side__account-text">
                            <strong>{accountName}</strong>
                            <small>{accountMeta}</small>
                        </span>
                    </div>
                    <div className="admin-side__footer-actions">
                        {footerActions.map((act) => {
                            const Icon = act.icon;
                            return (
                                <button
                                    key={act.id}
                                    type="button"
                                    onClick={() => {
                                        if (onClose) onClose();
                                        if (tabletExpanded) setTabletExpanded(false);
                                        act.onClick();
                                    }}
                                    className={`admin-side__icon-btn ${act.tone === 'danger' ? 'admin-side__icon-btn--danger' : ''}`}
                                    title={act.label}
                                    aria-label={act.label}
                                >
                                    <Icon size={17} strokeWidth={1.85} />
                                </button>
                            );
                        })}
                    </div>
                </div>
            </aside>
        </>
    );
};

export default DashboardSidebar;
