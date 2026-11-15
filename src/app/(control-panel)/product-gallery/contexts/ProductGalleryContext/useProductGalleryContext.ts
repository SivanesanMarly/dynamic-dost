import { useContext } from 'react';
import { ProductGalleryAppContext } from './ProductGalleryAppContext';

export function useProductGalleryAppContext() {
	const context = useContext(ProductGalleryAppContext);

	if (context === undefined) {
		throw new Error('useProductGallery must be used within a ProductGalleryProvider');
	}

	return context;
}
