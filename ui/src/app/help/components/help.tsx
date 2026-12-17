import * as React from 'react';
import {useQuery} from '@tanstack/react-query';
import {Page} from '../../shared/components';
import {Consumer} from '../../shared/context';
import {helpQueries, settingsQueries} from '../../shared/queries';
import {loading, loadFailed} from '../../shared/query-client';
import classNames from 'classnames';

require('./help.scss');

export const Help = () => {
    const settings = useQuery(settingsQueries.get());
    const version = useQuery(helpQueries.version());
    if (!settings.data) {
        return settings.isFetching || !settings.isError ? loading : loadFailed(settings.refetch);
    }
    const binaryUrls = settings.data.help.binaryUrls || {};
    // Platform is "<os>/<arch>" (e.g. "linux/amd64"); may be empty.
    const hostArch = (version.data?.Platform || '').split('/')[1] || '';
    return (
        <Consumer>
            {() => (
                <Page title='Help'>
                    {settings.isRefetchError && !settings.isFetching && loadFailed(settings.refetch)}
                    <div className='help-grid'>
                        <section className='help-box'>
                            <i className='fa fa-book-open' aria-hidden='true' />
                            <h2>User guide</h2>
                            <a className='argo-button argo-button--base' href='https://argo-cd.readthedocs.io'>
                                Read the docs
                            </a>
                        </section>
                        <section className='help-box'>
                            <i className='fa fa-terminal' aria-hidden='true' />
                            <h2>Download the CLI</h2>
                            {/* Arch-agnostic link: targets the suffix-less /argocd-linux route, which every
                                    server serves from its own embedded binary regardless of the server's architecture.
                                    This keeps the UI bundle architecture-independent (no arch baked in) and avoids
                                    404s on mixed-arch clusters. The arch label is informational only, shown when known. */}
                            <a href='download/argocd-linux' className='argo-button argo-button--base'>
                                <i className='fab fa-linux' /> Linux{hostArch && ` (${hostArch})`}
                            </a>
                            {Object.keys(binaryUrls).map(binaryName => {
                                const url = binaryUrls[binaryName];
                                const match = binaryName.match(/.*(darwin|windows|linux)-(amd64|arm64|ppc64le|s390x)/);
                                const [platform, arch] = match ? match.slice(1) : ['', ''];
                                return (
                                    <a key={binaryName} href={url} className='argo-button argo-button--base'>
                                        <i
                                            className={classNames('fab', {
                                                'fa-windows': platform === 'windows',
                                                'fa-apple': platform === 'darwin',
                                                'fa-linux': platform === 'linux'
                                            })}
                                        />
                                        {` ${platform || binaryName}`} {arch && `(${arch})`}
                                    </a>
                                );
                            })}
                        </section>
                        <section className='help-box'>
                            <i className='fa fa-code' aria-hidden='true' />
                            <h2>API reference</h2>
                            <a className='argo-button argo-button--base' href='swagger-ui'>
                                Open the API docs
                            </a>
                        </section>
                    </div>
                </Page>
            )}
        </Consumer>
    );
};
