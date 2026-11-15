// src/app/(control-panel)/product-gallery/components/views/ProductGalleryView.tsx
'use client';

import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import ImageGrid from '../ui/ImageGrid';
import GalleryHeader from '../ui/GalleryHeader';
import { useProductGalleryAppContext } from '../../contexts/ProductGalleryContext/useProductGalleryContext';
import { ProductGalleryAppContextProvider } from '../../contexts/ProductGalleryContext/ProductGalleryAppProvider';
import ProductImageUploadDialog from '../dialogs/ProductImageUploadDialog';
import ProductImageDialog from '../dialogs/ProductImageDialog';

const Root = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex', flexDirection: 'column', minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

function ProductGalleryView() {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	void useProductGalleryAppContext();

	return (
		<Root
			header={<GalleryHeader />}
			content={
				<>
					<ImageGrid />
					<ProductImageUploadDialog />
					<ProductImageDialog />
				</>
			}
			scroll={isPhone ? 'page' : 'content'}
		/>
	);
}

const ProductGalleryAppWrapper = () => (
	<ProductGalleryAppContextProvider>
		<ProductGalleryView />
	</ProductGalleryAppContextProvider>
);

export default ProductGalleryAppWrapper;