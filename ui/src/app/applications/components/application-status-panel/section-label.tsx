import {HelpIcon} from 'argo-ui';
import * as React from 'react';

export interface SectionInfo {
    title: string;
    helpContent?: string;
}

export const SectionLabel = ({title, helpContent}: SectionInfo) => (
    <span className='application-status-panel__label'>
        {title}
        {helpContent && <HelpIcon title={helpContent} />}
    </span>
);
