import {useQuery} from '@tanstack/react-query';
import {Tooltip} from 'argo-ui';
import {Boundary, Placement} from 'popper.js';
import * as React from 'react';
import {useLocation} from 'react-router';
import {Context} from '../shared/context';
import {versionQueries} from '../shared/queries';
import {services, ViewPreferences} from '../shared/services';

require('./sidebar.scss');

interface SidebarProps {
    onVersionClick: () => void;
    navItems: {path: string; iconClassName: string; title: string; tooltip?: string}[];
    pref: ViewPreferences;
}

export const SIDEBAR_TOOLS_ID = 'sidebar-tools';

export const useSidebarTarget = () => {
    const sidebarTarget = React.useRef(document.createElement('div'));

    React.useEffect(() => {
        const target = sidebarTarget.current;
        const sidebar = document.getElementById(SIDEBAR_TOOLS_ID);
        sidebar?.appendChild(target);
        return () => {
            target?.remove();
        };
    }, []);

    return sidebarTarget;
};

export const Sidebar = (props: SidebarProps) => {
    const context = React.useContext(Context);
    const {data: version, isPending, isFetching} = useQuery(versionQueries.get());
    const locationPath = useLocation().pathname;

    const [mobile, setMobile] = React.useState(() => window.matchMedia?.('(max-width: 720px)').matches ?? false);
    const [drawerOpen, setDrawerOpen] = React.useState(false);
    const collapsed = props.pref.hideSidebar || (mobile && !drawerOpen);

    React.useEffect(() => {
        const query = window.matchMedia?.('(max-width: 720px)');
        const onResize = () => {
            setMobile(query.matches);
            setDrawerOpen(false);
        };
        query?.addEventListener('change', onResize);
        return () => query?.removeEventListener('change', onResize);
    }, []);

    const navigate = (path: string) => {
        setDrawerOpen(false);
        context.history.push(path);
    };

    const toggleSidebar = () => {
        if (mobile) {
            setDrawerOpen(collapsed);
            if (!props.pref.hideSidebar) {
                return;
            }
        }
        services.viewPreferences.updatePreferences({...props.pref, hideSidebar: !props.pref.hideSidebar});
    };

    const tooltipProps = {
        placement: 'right' as Placement,
        popperOptions: {
            modifiers: {
                preventOverflow: {
                    boundariesElement: 'window' as Boundary
                }
            }
        }
    };

    return (
        <div className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
            <div className='sidebar__container'>
                <div className='sidebar__logo'>
                    <div className='sidebar__brand'>
                        <button type='button' className='sidebar__home' aria-label='Go to start page' onClick={() => navigate('/')}>
                            <img src='assets/images/logo.png' alt='Argo' className='sidebar__logo__character' />
                            {!collapsed && <span className='sidebar__logo__text-logo'>Argo CD</span>}
                        </button>
                        {!collapsed && (
                            <button type='button' className='sidebar__version' onClick={props.onVersionClick}>
                                {version ? version.Version || 'Unknown' : isPending || isFetching ? 'Loading...' : 'Unknown'}
                            </button>
                        )}
                    </div>
                    <button
                        type='button'
                        onClick={toggleSidebar}
                        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        aria-expanded={!collapsed}
                        className='sidebar__collapse-button'>
                        <i className={`fas fa-angle-${collapsed ? 'right' : 'left'}`} />
                    </button>
                </div>

                <nav aria-label='Main'>
                    <ul className='sidebar__nav'>
                        {(props.navItems || []).map(item => {
                            // Full base-href-prefixed href so native middle-click / right-click / status-bar URL preview
                            // work; navItem paths are absolute (e.g. /applications) while baseHref carries a trailing slash.
                            const href = `${context.baseHref}${item.path.replace(/^\//, '')}`;
                            const active = locationPath === item.path || locationPath.startsWith(`${item.path}/`);
                            return (
                                <li key={item.path} className='sidebar__nav-li'>
                                    <Tooltip content={<div className='sidebar__tooltip'>{item?.tooltip || item.title}</div>} {...tooltipProps}>
                                        <a
                                            href={href}
                                            // The title text is hidden when collapsed, so name the link explicitly for screen readers.
                                            aria-label={item.title}
                                            aria-current={active ? 'page' : undefined}
                                            className={`sidebar__nav-item ${active ? 'sidebar__nav-item--active' : ''}`}
                                            onClick={e => {
                                                // Let modifier- and non-left-clicks fall through to the browser (open in new tab/window).
                                                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                                                    return;
                                                }
                                                e.preventDefault();
                                                navigate(item.path);
                                            }}>
                                            <i className={item?.iconClassName || ''} />
                                            {!collapsed && item.title}
                                        </a>
                                    </Tooltip>
                                </li>
                            );
                        })}

                        {collapsed && (
                            <li className='sidebar__nav-li'>
                                <Tooltip content='Show Filters' {...tooltipProps}>
                                    <button type='button' aria-label='Show Filters' onClick={toggleSidebar} className='sidebar__nav-item sidebar__filter-button'>
                                        <div>
                                            <i className={`fas fa-filter`} />
                                        </div>
                                    </button>
                                </Tooltip>
                            </li>
                        )}
                    </ul>
                </nav>
            </div>
            <div id={SIDEBAR_TOOLS_ID} />
        </div>
    );
};
