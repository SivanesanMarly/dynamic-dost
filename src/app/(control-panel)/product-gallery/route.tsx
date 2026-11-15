import { lazy } from 'react';
import { FuseRouteItemType } from '@fuse/utils/FuseUtils';
import { Outlet } from 'react-router';

const ProductGalleryView = lazy(() => import('./components/views/ProductGalleryView'));

/**
 * The File Manager App Route.
 */
const route: FuseRouteItemType = {
	path: 'apps/product-gallery',
	element: <Outlet />,
	children: [
		{
			element: <ProductGalleryView />,
			path: ''
		},
		// {
		// 	element: <ProductGalleryView />,
		// 	path: ':folderId'
		// }
	]
};

export default route;
