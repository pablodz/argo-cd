import * as React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import '@testing-library/jest-dom';
import {StatusBar} from './status-bar';

const readings = [
    {name: 'Degraded', value: 1, color: 'red'},
    {name: 'Healthy', value: 3, color: 'green'},
    {name: 'Missing', value: 0, color: 'orange'}
];

test('reports totals and nonempty health groups in descending order without a hover', () => {
    const {container} = render(<StatusBar label='Applications' readings={readings} />);
    expect(screen.getByRole('region', {name: 'Applications by health'})).toHaveTextContent('4 Applications3 Healthy1 Degraded');
    expect(screen.queryByText('Missing')).toBeNull();
    expect(container.querySelector('.status-bar__segment')).toHaveStyle({width: '75%'});
});

test('omits the summary when there is only one item', () => {
    render(<StatusBar label='Resources' readings={readings.slice(0, 1)} />);
    expect(screen.queryByRole('region')).toBeNull();
});

test('filters by health and can reset the filter even after the last result disappears', () => {
    const onSelect = jest.fn();
    const {rerender} = render(<StatusBar label='Applications' readings={readings} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', {name: '1 Degraded'}));
    expect(onSelect).toHaveBeenCalledWith(['Degraded']);
    rerender(<StatusBar label='Applications' readings={[]} selected={['Degraded']} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', {name: 'Clear health filter'}));
    expect(onSelect).toHaveBeenLastCalledWith([]);
});
