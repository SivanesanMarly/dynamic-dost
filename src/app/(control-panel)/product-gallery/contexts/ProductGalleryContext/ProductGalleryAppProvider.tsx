import { useState, ReactNode } from 'react';
import { ProductGalleryAppContext } from './ProductGalleryAppContext';

export function ProductGalleryAppContextProvider({ children }: { children: ReactNode }) {
	const [productDialogId, setProductDialogId] = useState<string | null>(null);
	const [productImageId, setProductImageId] = useState<string | null>(null);
	const [searchText, setSearchTextValue] = useState('');
	const [variateDesc, setVariateDesc] = useState(false);

	const openProductDialog = (id: string) => setProductDialogId(id);
	const closeProductDialog = () => setProductDialogId(null);
	const openProductImageDialog = (id: string) => setProductImageId(id);
	const closeProductImageDialog = () => setProductImageId(null);
	const setSearchText = (event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
		setSearchTextValue(event.target.value || '');
	};
	const toggleVariateDescSize = () => setVariateDesc((prev) => !prev);

	const value = {
		productDialogId,
		productImageId,
		searchText,
		variateDesc,
		openProductDialog,
		closeProductDialog,
		openProductImageDialog,
		closeProductImageDialog,
		setSearchText,
		toggleVariateDescSize
	};

	return <ProductGalleryAppContext.Provider value={value}>{children}</ProductGalleryAppContext.Provider>;
}
