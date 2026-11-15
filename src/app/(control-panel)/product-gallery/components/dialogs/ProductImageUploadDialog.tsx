'use client';

import Dialog from '@mui/material/Dialog';
import Slide from '@mui/material/Slide';
import { ReactElement, ReactNode } from 'react';
import ProductGalleryUploadForm from '../forms/ProductGalleryUploadForm';
import { useProductGalleryAppContext } from '../../contexts/ProductGalleryContext/useProductGalleryContext';

type TransitionProps = { children: ReactElement<ReactNode>; ref?: React.Ref<HTMLDivElement> };

const Transition = function Transition(props: TransitionProps) {
  const { children, ref, ...other } = props;
  return (
    <Slide direction="up" ref={ref} {...other}>
      {children}
    </Slide>
  );
};

function ProductImageUploadDialog() {
  const { closeProductDialog, productDialogId } = useProductGalleryAppContext();
  return (
    <Dialog
      classes={{ paper: 'w-full max-w-xl m-3 sm:m-6 rounded-2xl' }}
      slots={{ transition: Transition }}
      onClose={() => closeProductDialog()}
      open={Boolean(productDialogId)}
    >
      <ProductGalleryUploadForm onClose={() => closeProductDialog()} />
    </Dialog>
  );
}

export default ProductImageUploadDialog;
