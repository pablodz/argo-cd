import {hashKey, queryOptions, useQueryClient} from '@tanstack/react-query';
import * as React from 'react';
import {filter} from 'rxjs/operators';

import {Paginate, PaginateProps} from '../../../shared/components';
import {useWatchedList} from '../../../shared/hooks/use-watched-list';
import * as models from '../../../shared/models';
import {AppsListPreferences, services} from '../../../shared/services';
import {toServerLabelSelector} from '../selectors';
import * as AppUtils from '../utils';
import {getAppFilterResults} from './applications-filter';
import {showCreateFirstAppState} from './applications-list-empty-state';
import {createMatcher} from './applications-list-search';
import {AppsListSourceQuery, AppsListSourceResult} from './applications-list-source';
import {computeAppsListFacets, computeAppsListStats} from './applications-list-stats';

// Loads every application the user can see, keeps it current through the watch stream, and filters on
// the client.

// The applications list/watch API supports only selected set of fields.
// Make sure to register any new fields in the `appFields` map of `pkg/apiclient/application/forwarder_overwrite.go`.
const APP_FIELDS = [
    'metadata.name',
    'metadata.namespace',
    'metadata.annotations',
    'metadata.labels',
    'metadata.creationTimestamp',
    'metadata.deletionTimestamp',
    'spec.destination',
    'spec.project',
    'spec.source',
    'spec.sources',
    'spec.sourceHydrator',
    'spec.syncPolicy',
    'operation.sync',
    'status.sourceHydrator',
    'status.summary',
    'status.sync.status',
    'status.sync.revision',
    'status.health',
    'status.operationState.phase',
    'status.operationState.operation.sync',
    'status.operationState.startedAt',
    'status.operationState.finishedAt'
];
const APP_LIST_FIELDS = ['metadata.resourceVersion', ...APP_FIELDS.map(field => `items.${field}`)];
const APP_WATCH_FIELDS = ['result.type', ...APP_FIELDS.map(field => `result.application.${field}`)];

// Sits under applicationQueries.list's prefix, so invalidating every application list also refreshes this one.
export const listViewQuery = (projects: string[], appNamespace: string, names?: string[], selector = '') =>
    queryOptions({
        queryKey: ['applications', 'list', 'view', {projects, appNamespace, names, selector}],
        queryFn: () => {
            // Favorites-only mode with no favorites selected: an empty (but defined) names array means
            // "match nothing". The server treats an empty filter as "no filter", so short-circuit here to
            // avoid fetching and continuously watching every application only to hide them client-side.
            if (names && names.length === 0) {
                return Promise.resolve({items: [], metadata: {}} as models.ApplicationList);
            }
            return services.applications.list(projects, 'application', {appNamespace, fields: APP_LIST_FIELDS, names, selector}) as Promise<models.ApplicationList>;
        }
    });

// URL changes recreate preference arrays, even when only the page, presentation or search changed.
// The query key already covers projects and active favorites. Include the complete label filter here
// because only a subset of its expressions can be sent to the server.
function filterKey(pref: AppsListPreferences, queryHash: string) {
    return hashKey([
        queryHash,
        pref.labelsFilter,
        pref.annotationsFilter,
        pref.syncFilter,
        pref.autoSyncFilter,
        pref.healthFilter,
        pref.hydrationFilter,
        pref.namespacesFilter,
        pref.clustersFilter,
        pref.reposFilter,
        pref.targetRevisionFilter,
        pref.operationFilter
    ]);
}

export function useApplicationsList({pref, appNamespace, hydratorEnabled}: AppsListSourceQuery): AppsListSourceResult {
    const queryClient = useQueryClient();
    // The favorites list is only part of the query while the favorites filter is on, so starring an
    // application with the filter off must not restart the list and watch.
    const names = pref.showFavorites ? pref.favoritesAppList || [] : undefined;
    // The server narrows the list by the label filters it can evaluate; getAppFilterResults still applies all of them.
    const selector = toServerLabelSelector(pref.labelsFilter || []);
    // Preferences arrive as fresh objects on every emission, so pin the query to its key's content.
    const keyHash = hashKey([pref.projectsFilter, appNamespace, names, selector]);
    const options = React.useMemo(() => listViewQuery(pref.projectsFilter, appNamespace, names, selector), [keyHash]); // eslint-disable-line react-hooks/exhaustive-deps
    const {queryKey} = options;
    const watch = React.useCallback(
        (resourceVersion: string) =>
            services.applications
                .watch('application', {projects: pref.projectsFilter, appNamespace, resourceVersion}, {fields: APP_WATCH_FIELDS, names, selector})
                // The list is scoped to appNamespace, but the server only applies it to a watch for a single
                // application, so drop other namespaces' events rather than adding them to the list.
                .pipe(filter(change => !appNamespace || change.application.metadata.namespace === appNamespace)),
        [keyHash] // eslint-disable-line react-hooks/exhaustive-deps
    );
    const query = useWatchedList(options, watch);
    const {refetch} = query;

    const markRefreshing = React.useCallback(
        (appName: string, appNs: string) => {
            // app refreshing might be done too quickly so that UI might miss it due to event batching
            // add refreshing annotation in the UI to improve user experience
            queryClient.setQueryData(queryKey, list => {
                if (!list) {
                    return list;
                }
                const items = list.items.map(app => {
                    if (app.metadata.name !== appName || app.metadata.namespace !== appNs) {
                        return app;
                    }
                    const refreshing = {...app, metadata: {...app.metadata, annotations: {...app.metadata.annotations}}};
                    AppUtils.setAppRefreshing(refreshing);
                    return refreshing;
                });
                return {...list, items};
            });
            services.applications.get(appName, appNs, 'application', 'normal');
        },
        [queryClient, queryKey]
    );

    const applications = query.data?.items;
    const filters = filterKey(pref, keyHash);
    const {candidates, facets} = React.useMemo(() => {
        const processedApps = (applications || []).map(app => ({...app, isAppOfAppsPattern: app.status.summary?.isAppOfApps === true}));
        const results = getAppFilterResults(processedApps, pref, hydratorEnabled);
        return {
            candidates: results.filter(app => Object.values(app.filterResult).every(Boolean)),
            facets: computeAppsListFacets(results)
        };
    }, [applications, filters, hydratorEnabled]); // eslint-disable-line react-hooks/exhaustive-deps

    const {search, searchRegex} = pref;
    const rows = React.useMemo(() => {
        if (!search) {
            return candidates;
        }
        const matches = createMatcher(search, searchRegex);
        return candidates.filter(app => matches(app.metadata.name, app.metadata.namespace));
    }, [candidates, search, searchRegex]);
    const stats = React.useMemo(() => computeAppsListStats(rows), [rows]);

    return {
        loading: !applications && !query.isError,
        // A failed reload shows the error rather than the list it would have replaced, which the watch no
        // longer keeps current.
        failed: query.isError,
        retry: () => refetch(),
        markRefreshing,
        rows,
        facets,
        stats,
        noApplications: showCreateFirstAppState(applications || [], pref),
        searchSuggestions: applications || []
    };
}

/** Renders the list's rows through the paginator, which pages them on the client. */
export const AppsListPaginate = ({list, ...props}: {list: AppsListSourceResult} & Omit<PaginateProps<models.Application>, 'data'>) => <Paginate {...props} data={list.rows} />;
