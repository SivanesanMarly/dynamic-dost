import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const BOMsView = lazy(() => import('./components/views/BOMsView'));
const BOMView = lazy(() => import('./components/views/BOMView'));
const BOMDetailView = lazy(() => import('./components/views/BOMDetailView'));
const VariantsView = lazy(() => import('./components/views/VariantsView'));
const VariantView = lazy(() => import('./components/views/VariantView'));
const AttributesView = lazy(() => import('./components/views/AttributesView'));

const route: FuseRouteItemType = {
	path: 'apps/bom',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="boms" />
		},
		{
			path: 'boms',
			children: [
				{
					path: '',
					element: <BOMsView />
				},
				{
					path: ':bomId',
					element: <BOMView />
				},
				{
					path: ':bomId/view',
					element: <BOMDetailView />
				}
			]
		},
		{
			path: 'variants',
			children: [
				{
					path: '',
					element: <VariantsView />
				},
				{
					path: ':variantId',
					element: <VariantView />
				}
			]
		},
		{
			path: 'attributes',
			children: [
				{
					path: '',
					element: <AttributesView />
				}
			]
		}
	]
};

export default route;
