import * as React from 'react';

import './status-bar.scss';

export interface StatusBarReading {
    name: string;
    value: number;
    color: string;
}

export interface StatusBarProps {
    readings: StatusBarReading[];
    label: string;
    selected?: string[];
    onSelect?: (health: string[]) => void;
}

// The reset action stays available even when other filters narrow the result to zero.
export const StatusBar = ({readings, label, selected = [], onSelect}: StatusBarProps) => {
    const visible = readings.filter(item => item.value > 0).sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
    const total = visible.reduce((sum, item) => sum + item.value, 0);
    if (total <= 1 && !selected.length) {
        return null;
    }

    return (
        <section className='health-overview' aria-label={label + ' by health'}>
            <svg className='health-overview__contours' viewBox='0 0 360 112' preserveAspectRatio='xMinYMid slice' aria-hidden='true'>
                {Array.from({length: 12}, (_, i) => (
                    <circle key={i} cx='88' cy='-60' r={94 + i * 12} />
                ))}
            </svg>
            <div className='health-overview__summary'>
                <div className='health-overview__total'>
                    <strong>{total}</strong> {label}
                </div>
                <div className='health-overview__legend'>
                    {visible.map(item => {
                        const active = selected.length === 1 && selected[0] === item.name;
                        const content = (
                            <>
                                <i style={{backgroundColor: item.color}} />
                                <strong>{item.value}</strong> {item.name}
                            </>
                        );
                        return onSelect ? (
                            <button
                                key={item.name}
                                type='button'
                                aria-pressed={active}
                                title={active ? 'Clear health filter' : 'Show only ' + item.name}
                                onClick={() => onSelect(active ? [] : [item.name])}>
                                {content}
                            </button>
                        ) : (
                            <span key={item.name}>{content}</span>
                        );
                    })}
                    {onSelect && selected.length > 0 && (
                        <button type='button' onClick={() => onSelect([])}>
                            <i className='fas fa-times' /> Clear health filter
                        </button>
                    )}
                </div>
            </div>
            <div className='status-bar' aria-hidden='true'>
                {visible.map(item => (
                    <div
                        className='status-bar__segment'
                        style={{backgroundColor: item.color, width: (item.value / total) * 100 + '%'}}
                        key={item.name}
                        title={`${item.value} ${item.name}`}
                    />
                ))}
            </div>
        </section>
    );
};
