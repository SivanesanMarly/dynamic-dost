import { createContext } from 'react';

type ProductGalleryAppContextType = {
	productDialogId: string | null;
	productImageId: string | null;
	searchText: string;
	variateDesc: boolean;
	openProductDialog: (id: string) => void;
	closeProductDialog: () => void;
	openProductImageDialog: (id: string) => void;
	closeProductImageDialog: () => void;
	setSearchText: (event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => void;
	toggleVariateDescSize: () => void;
};

export const ProductGalleryAppContext = createContext<ProductGalleryAppContextType | undefined>(undefined);
