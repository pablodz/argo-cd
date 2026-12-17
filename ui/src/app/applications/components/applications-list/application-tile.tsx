import {FavoriteButton} from './favorite-button';
import {Tooltip} from 'argo-ui';
import classNames from 'classnames';
import * as React from 'react';
import {Cluster, formatDate, formatTimestamp} from '../../../shared/components';
import {ContextApis, AuthSettingsCtx} from '../../../shared/context';
import * as models from '../../../shared/models';
import {NoticeIcon} from '../application-notice/notice-icon';
import {ApplicationURLs} from '../application-urls';
import * as AppUtils from '../utils';
import {getAppDefaultSource} from '../utils';
import {services, ViewPreferences} from '../../../shared/services';
import {ApplicationStatus} from './application-status';

const TileField = ({label, icon, children, title}: {label: string; icon: string; children: React.ReactNode; title?: string}) => (
    <div className='applications-tiles__field-row'>
        <dt className='applications-tiles__field-label'>
            <i className={'fas fa-' + icon} aria-hidden='true' /> {label}
        </dt>
        <dd className='applications-tiles__field-value' title={title}>
            {children}
        </dd>
    </div>
);

const TileDate = ({date}: {date: string}) => (
    <time dateTime={date} title={formatTimestamp(date)}>
        {formatDate(date)}
    </time>
);

export interface ApplicationTileProps {
    app: models.Application;
    selected: boolean;
    pref: ViewPreferences;
    ctx: ContextApis;
    tileRef?: React.RefObject<HTMLDivElement>;
    syncApplication: (appName: string, appNamespace: string) => void;
    refreshApplication: (appName: string, appNamespace: string) => void;
    deleteApplication: (appName: string, appNamespace: string) => void;
}

export const ApplicationTile = ({app, selected, pref, ctx, tileRef, syncApplication, refreshApplication, deleteApplication}: ApplicationTileProps) => {
    const useAuthSettingsCtx = React.useContext(AuthSettingsCtx);
    const favList = pref.appList.favoritesAppList || [];
    const isFav = AppUtils.isFavorite(favList, app);

    const source = getAppDefaultSource(app);
    const isOci = source?.repoURL?.startsWith('oci://');
    const targetRevision = source ? source.targetRevision || 'HEAD' : 'Unknown';
    const labels = Object.entries(app.metadata.labels || {}).map(([key, value]) => `${key}=${value}`);
    const healthStatus = app.status.health.status;

    const repo = source?.repoURL || '';
    const lastSync = app.status.operationState?.finishedAt || app.status.operationState?.startedAt;
    const view = pref.appDetails.view;
    const appLink = AppUtils.getAppListLink(ctx, app, view);

    const handleFavoriteToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        services.viewPreferences.updatePreferences({appList: {...pref.appList, favoritesAppList: AppUtils.toggleFavorite(favList, app)}});
    };

    return (
        <div
            ref={tileRef}
            className={`argo-table-list__row applications-list__entry applications-list__entry--health-${healthStatus} ${selected ? 'applications-tiles__selected' : ''}`}>
            <a
                className='applications-tiles__wrapper'
                href={appLink.href}
                onClick={appLink.onClick}
                draggable={false}
                aria-label={AppUtils.appQualifiedName(app, useAuthSettingsCtx?.appsInAnyNamespaceEnabled)}>
                <div className={`applications-list__info qe-applications-list-${AppUtils.appInstanceName(app)} applications-tiles__item`}>
                    <div className={classNames('applications-tiles__title-col', {'applications-tiles__title-col--with-links': app.status.summary?.externalURLs?.length > 0})}>
                        <i className={'icon argo-icon-' + (source?.chart != null ? 'helm' : isOci ? 'oci applications-tiles__item__small' : 'git')} />
                        <div className='applications-tiles__identity'>
                            <Tooltip content={AppUtils.appInstanceName(app)}>
                                <span className='applications-list__title'>{AppUtils.appQualifiedName(app, useAuthSettingsCtx?.appsInAnyNamespaceEnabled)}</span>
                            </Tooltip>
                            <span className='applications-tiles__project' title={app.spec.project}>
                                Project · {app.spec.project}
                            </span>
                        </div>
                        <NoticeIcon annotations={app.metadata.annotations} />
                    </div>

                    <div qe-id='applications-tiles-health-status'>
                        <ApplicationStatus app={app} />
                    </div>

                    <dl className='applications-tiles__fields'>
                        <TileField label='Repository' icon='code-branch' title={repo}>
                            <Tooltip content={repo} zIndex={4}>
                                <span>{repo.replace(/^https?:\/\//i, '').replace(/\.git$/, '') || '—'}</span>
                            </Tooltip>
                        </TileField>
                        <TileField label='Revision' icon='tag' title={targetRevision}>
                            <span className='applications-tiles__revision'>{targetRevision}</span>
                        </TileField>
                        {source?.path && (
                            <TileField label='Path' icon='folder' title={source.path}>
                                {source.path}
                            </TileField>
                        )}
                        {source?.chart && (
                            <TileField label='Chart' icon='cube' title={source.chart}>
                                {source.chart}
                            </TileField>
                        )}
                        <TileField label='Cluster' icon='server' title={app.spec.destination.server}>
                            <Cluster server={app.spec.destination.server} name={app.spec.destination.name} />
                        </TileField>
                        <TileField label='Namespace' icon='layer-group' title={app.spec.destination.namespace}>
                            {app.spec.destination.namespace || '—'}
                        </TileField>
                        {labels.length > 0 && (
                            <TileField label='Labels' icon='tags' title={labels.join(', ')}>
                                {labels.join(', ')}
                            </TileField>
                        )}
                    </dl>
                    <div className='applications-tiles__dates'>
                        {app.metadata.creationTimestamp && (
                            <span>
                                Created <TileDate date={app.metadata.creationTimestamp} />
                            </span>
                        )}
                        {lastSync && (
                            <span>
                                Last sync <TileDate date={lastSync} />
                            </span>
                        )}
                    </div>
                </div>
            </a>

            {/* Header buttons — sibling of the anchor (not nested) so the markup stays valid. */}
            <div className='applications-tiles__header-buttons applications-list__external-link'>
                <ApplicationURLs urls={app.status.summary?.externalURLs} />
                <FavoriteButton active={isFav} onClick={handleFavoriteToggle} />
            </div>

            {/* Action buttons — sibling of the anchor (not nested). */}
            <div className='applications-tiles__actions'>
                <button
                    type='button'
                    className='argo-button argo-button--base'
                    qe-id='applications-tiles-button-sync'
                    onClick={() => syncApplication(app.metadata.name, app.metadata.namespace)}>
                    <i className='fa fa-sync' /> Sync
                </button>
                <Tooltip className='custom-tooltip' content={'Refresh'}>
                    {/* Spreading refreshLinkAttrs (= {disabled: isAppRefreshing(app)}) onto a real
                        <button> would actively block clicks while a refresh is in flight, leaving
                        the user no way to retrigger a stuck refresh — that attribute only existed
                        because this used to be an <a>, where `disabled` is meaningless. */}
                    <button
                        type='button'
                        className='argo-button argo-button--base'
                        aria-label='Refresh'
                        qe-id='applications-tiles-button-refresh'
                        onClick={() => refreshApplication(app.metadata.name, app.metadata.namespace)}>
                        <i className={classNames('fa fa-redo', {'status-icon--spin': AppUtils.isAppRefreshing(app)})} /> <span className='show-for-xxlarge'>Refresh</span>
                    </button>
                </Tooltip>
                <Tooltip className='custom-tooltip' content={'Delete'}>
                    <button
                        type='button'
                        className='argo-button argo-button--base'
                        aria-label='Delete'
                        qe-id='applications-tiles-button-delete'
                        onClick={() => deleteApplication(app.metadata.name, app.metadata.namespace)}>
                        <i className='fa fa-times-circle' /> <span className='show-for-xxlarge'>Delete</span>
                    </button>
                </Tooltip>
            </div>
        </div>
    );
};
