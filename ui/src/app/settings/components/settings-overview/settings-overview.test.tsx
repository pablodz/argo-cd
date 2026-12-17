import * as React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import {Provider} from '../../../shared/context';
import {SettingsOverview} from './settings-overview';

jest.mock('../../../shared/components', () => ({Page: (props: {children?: React.ReactNode}) => props.children}));

it('exposes all settings destinations as keyboard-accessible controls in navigation order', () => {
    const goto = jest.fn();
    render(
        <Provider value={{navigation: {goto}} as any}>
            <SettingsOverview />
        </Provider>
    );

    const paths = ['accounts', 'clusters', 'gpgkeys', 'projects', 'repos', 'certs', 'appearance', 'advanced'];
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(paths.length);
    buttons.forEach((button, index) => {
        expect(button.tabIndex).toBe(0);
        fireEvent.click(button);
        expect(goto).toHaveBeenNthCalledWith(index + 1, './' + paths[index]);
    });
});

it('filters settings by description and restores the complete list on Escape', () => {
    render(<SettingsOverview />);
    const input = screen.getByRole('searchbox', {name: 'Search settings'});
    fireEvent.input(input, {target: {value: '  TOKENS '}});
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByText('Accounts')).toBeTruthy();
    fireEvent.input(input, {target: {value: 'no match'}});
    expect(screen.getByRole('status')).toBeTruthy();
    fireEvent.keyDown(input, {key: 'Escape'});
    expect(screen.getAllByRole('button')).toHaveLength(8);
});
