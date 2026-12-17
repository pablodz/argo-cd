import * as React from 'react';
import {Application} from '../../../shared/models';
import {ComparisonStatusIcon, HealthStatusIcon, HydrateOperationPhaseIcon, OperationState} from '../utils';

export const ApplicationStatus = ({app}: {app: Application}) => {
    const {health, sourceHydrator, sync} = app.status;
    const hydration = sourceHydrator?.currentOperation;

    return (
        <span className='applications-list__status'>
            <span data-status={health.status}>
                <HealthStatusIcon state={health} /> {health.status}
            </span>
            {hydration && (
                <span>
                    <HydrateOperationPhaseIcon operationState={hydration} /> {hydration.phase}
                </span>
            )}
            <span data-status={sync.status}>
                <ComparisonStatusIcon status={sync.status} /> {sync.status} <OperationState app={app} quiet={true} />
            </span>
        </span>
    );
};
