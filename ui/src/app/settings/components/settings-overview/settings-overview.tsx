import * as React from 'react';

import {Page} from '../../../shared/components';
import {Context} from '../../../shared/context';

require('./settings-overview.scss');

const settings = [
    {
        title: 'Accounts',
        description: 'Manage local accounts and access tokens',
        icon: 'users',
        path: './accounts'
    },
    {
        title: 'Clusters',
        description: 'Manage connected Kubernetes clusters',
        icon: 'server',
        path: './clusters'
    },
    {
        title: 'GnuPG keys',
        description: 'Verify commits with trusted public keys',
        icon: 'key',
        path: './gpgkeys'
    },
    {
        title: 'Projects',
        description: 'Manage project permissions and deployment targets',
        icon: 'layer-group',
        path: './projects'
    },
    {
        title: 'Repositories',
        description: 'Manage repository connections and credentials',
        icon: 'code-branch',
        path: './repos'
    },
    {
        title: 'Repository certificates and known hosts',
        description: 'Manage TLS certificates and SSH host keys',
        icon: 'shield-alt',
        path: './certs'
    },
    {
        title: 'Appearance',
        description: 'Choose a light, dark or system theme',
        icon: 'adjust',
        path: './appearance'
    },
    {
        title: 'Advanced',
        description: 'Inspect this Argo CD instance’s configuration',
        icon: 'sliders-h',
        path: './advanced'
    }
];

export const SettingsOverview: React.FC = () => {
    const context = React.useContext(Context);
    const [query, setQuery] = React.useState('');
    const searchInput = React.useRef<HTMLInputElement>(null);
    React.useEffect(() => {
        const input = searchInput.current;
        const onInput = () => setQuery(input.value);
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                input.value = '';
                setQuery('');
            }
        };
        input.addEventListener('input', onInput);
        input.addEventListener('keydown', onKeyDown);
        return () => {
            input.removeEventListener('input', onInput);
            input.removeEventListener('keydown', onKeyDown);
        };
    }, []);

    const term = query.trim().toLowerCase();
    const matches = settings.filter(item => (item.title + ' ' + item.description).toLowerCase().includes(term));

    return (
        <Page title='Settings' topBarTitle='' toolbar={{breadcrumbs: [{title: 'Settings'}]}}>
            <div className='settings-overview'>
                <header className='settings-overview__header'>
                    <h1>Instance settings</h1>
                    <label className='settings-overview__search'>
                        <i className='fa fa-search' aria-hidden='true' />
                        <input ref={searchInput} type='search' aria-label='Search settings' placeholder='Search settings' />
                    </label>
                </header>
                {!matches.length && <p role='status'>No matching settings. Try a different name or press Escape to clear the search.</p>}
                {matches.map(item => (
                    <button key={item.path} type='button' className='settings-overview__redirect-panel' onClick={() => context.navigation.goto(item.path)}>
                        <i className={`settings-overview__icon fa fa-${item.icon}`} aria-hidden='true' />
                        <span>
                            <span className='settings-overview__title'>{item.title}</span>
                            <span className='settings-overview__description'>{item.description}</span>
                        </span>
                        <i className='fa fa-angle-right' aria-hidden='true' />
                    </button>
                ))}
            </div>
        </Page>
    );
};
