import * as React from 'react';

export const FavoriteButton = ({active, onClick}: {active: boolean; onClick: React.MouseEventHandler<HTMLButtonElement>}) => {
    const label = active ? 'Remove Favorite' : 'Add Favorite';
    return (
        <button type='button' className='applications-list__favorite' title={label} aria-label={label} aria-pressed={active} onClick={onClick}>
            <i aria-hidden='true' className={active ? 'fas fa-star' : 'far fa-star'} />
        </button>
    );
};
