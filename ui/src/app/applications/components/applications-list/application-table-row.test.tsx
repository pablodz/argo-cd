import * as React from 'react';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {fireEvent, render, screen} from '@testing-library/react';
import {AuthSettingsCtx} from '../../../shared/context';
import * as models from '../../../shared/models';
import {ApplicationTile} from './application-tile';
import {ApplicationTableRow} from './application-table-row';

const app = {
    metadata: {
        name: 'guestbook',
        namespace: 'team-a',
        creationTimestamp: '2026-01-01T00:00:00Z',
        annotations: {},
        labels: {}
    },
    spec: {
        project: 'default',
        source: {
            repoURL: 'https://github.com/example/repo',
            path: '.',
            targetRevision: 'HEAD'
        },
        destination: {
            server: 'https://kubernetes.default.svc',
            namespace: 'default'
        }
    },
    status: {
        health: {status: 'Healthy'},
        sync: {status: 'Synced'},
        summary: {}
    }
} as models.Application;

const pref = {
    appList: {
        favoritesAppList: []
    },
    appDetails: {
        view: 'tree'
    }
} as any;

const ctx = {
    baseHref: '/',
    navigation: {
        goto: jest.fn()
    },
    notifications: {
        show: jest.fn()
    }
} as any;

const renderRow = (appsInAnyNamespaceEnabled: boolean) =>
    render(
        <QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}>
            <AuthSettingsCtx.Provider value={{appsInAnyNamespaceEnabled} as models.AuthSettings}>
                <ApplicationTableRow
                    app={app}
                    selected={false}
                    pref={pref}
                    ctx={ctx}
                    syncApplication={jest.fn()}
                    refreshApplication={jest.fn()}
                    deleteApplication={jest.fn()}
                />
            </AuthSettingsCtx.Provider>
        </QueryClientProvider>
    );

describe('ApplicationTableRow', () => {
    it('exposes the favorite toggle state independently of row navigation', () => {
        renderRow(false);
        expect(screen.getByRole('button', {name: 'Add Favorite', pressed: false}).closest('a')).toBeNull();
    });

    it('displays the raw name when apps in any namespace is disabled', () => {
        renderRow(false);

        expect(screen.getAllByText('guestbook').length).toBeGreaterThan(0);
        expect(screen.queryByText('team-a/guestbook')).not.toBeInTheDocument();
    });

    it('displays the namespace-qualified name when apps in any namespace is enabled', () => {
        renderRow(true);

        expect(screen.getAllByText('team-a/guestbook').length).toBeGreaterThan(0);
    });
});

describe('ApplicationTile', () => {
    it('shows both status values and keeps quick actions accessible without visible button text', () => {
        const refresh = jest.fn();
        const remove = jest.fn();
        render(
            <QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}>
                <ApplicationTile app={app} selected={false} pref={pref} ctx={ctx} syncApplication={jest.fn()} refreshApplication={refresh} deleteApplication={remove} />
            </QueryClientProvider>
        );

        expect(screen.getByRole('button', {name: 'Add Favorite', pressed: false})).toBeVisible();
        expect(screen.getByText('Healthy')).toBeVisible();
        expect(screen.getByText('github.com/example/repo').closest('dd')).toHaveAttribute('title', app.spec.source.repoURL);
        expect(screen.getByText('Project · default')).toBeVisible();
        expect(screen.getByText('Synced')).toBeVisible();
        expect(screen.queryByText('Labels:')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', {name: 'Refresh'}));
        expect(refresh).toHaveBeenCalledWith('guestbook', 'team-a');
        fireEvent.click(screen.getByRole('button', {name: 'Delete'}));
        expect(remove).toHaveBeenCalledWith('guestbook', 'team-a');
    });
});
