import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';

const DashboardView = lazy(() => import('./components/views/DashboardView'));

/**
 * The Example page route.
 */
const route: FuseRouteItemType = {
	path: 'dashboard',
	element: <DashboardView />,
    // auth: ['admin', 'perm:dashboard.view'] // Specify the required roles for this route
};

export default route;
