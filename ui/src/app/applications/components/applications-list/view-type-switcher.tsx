import * as React from 'react';
import {ContextApis} from '../../../shared/context';
import {AppsListPreferences, AppsListViewKey, services} from '../../../shared/services';

interface ViewTypeSwitcherProps {
    pref: AppsListPreferences & {page: number; search: string};
    ctx: ContextApis;
}

export const ViewTypeSwitcher: React.FC<ViewTypeSwitcherProps> = ({pref, ctx}) => {
    const views = [
        {view: AppsListViewKey.Tiles, title: 'Tiles', icon: 'th'},
        {view: AppsListViewKey.List, title: 'List', icon: 'th-list'},
        {view: AppsListViewKey.Summary, title: 'Summary', icon: 'chart-pie'}
    ];

    return (
        <div className='applications-list__view-type' role='group' aria-label='Application view'>
            {views.map(({view, title, icon}) => (
                <button
                    key={view}
                    type='button'
                    title={title}
                    aria-label={title}
                    aria-pressed={pref.view === view}
                    onClick={() => {
                        if (pref.view !== view) {
                            ctx.navigation.goto('.', {view});
                            services.viewPreferences.updatePreferences({appList: {...pref, view}});
                        }
                    }}>
                    <i className={`fa fa-${icon} menu_icon`} aria-hidden='true' />
                </button>
            ))}
        </div>
    );
};
