import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Navigate, Outlet } from 'react-router';

const ProductsView = lazy(() => import('./components/views/ProductsView'));
const ProductView = lazy(() => import('./components/views/ProductView'));
const UomsView = lazy(() => import('./components/views/UomsView'));
const UomView = lazy(() => import('./components/views/UomView'));
const CategoriesView = lazy(() => import('./components/views/CategoriesView'));
const CategoryView = lazy(() => import('./components/views/CategoryView'));

const route: FuseRouteItemType = {
	path: 'apps/products',
	element: <Outlet />,
	children: [
		{
			path: '',
			element: <Navigate to="list" />
		},
		{
			path: 'list',
			children: [
				{
					path: '',
					element: <ProductsView />
				},
				{
					path: ':productId',
					element: <ProductView />
				}
			]
		},
		{
			path: 'units-of-measure',
			children: [
				{
					path: '',
					element: <UomsView />
				},
				{
					path: ':uomId',
					element: <UomView />
				}
			]
		},
		{
			path: 'categories',
			children: [
				{
					path: '',
					element: <CategoriesView />
				},
				{
					path: ':categoryId',
					element: <CategoryView />
				}
			]
		}
	]
};

export default route;
