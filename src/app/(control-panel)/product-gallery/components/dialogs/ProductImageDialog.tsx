import { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Typography, IconButton, Button, Skeleton } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import { DRFError } from '@/utils/drfErrors';
import { useAppPermission } from '@/contexts/PermissionProvider';
import ConfirmDialog from 'src/components/page-kit/ConfirmDialog';
import { useProductGalleryAppContext } from '../../contexts/ProductGalleryContext/useProductGalleryContext';
import { useProductImage } from '../../api/hooks/useProductImage';
import { useDeleteProductImage } from '../../api/hooks/useDeleteProductImage';

function Detail({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border p-3">
      <Typography className="text-xs" color="text.secondary">{label}</Typography>
      <Typography className="font-semibold break-words">{value}</Typography>
    </div>
  );
}

function ProductImageDialog() {
  const { hasPermission } = useAppPermission();
  const canDelete = hasPermission(['perm:product-gallery.delete']);
  const { closeProductImageDialog, productImageId } = useProductGalleryAppContext();
  const { data: img, isLoading } = useProductImage(Number(productImageId));
  const { mutate: deleteImage, isPending } = useDeleteProductImage();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!productImageId) return null;

  const handleDelete = () =>
    deleteImage(Number(productImageId), {
      onSuccess: () => {
        enqueueSnackbar('Image deleted', { variant: 'success' });
        setConfirmOpen(false);
        closeProductImageDialog();
      },
      onError: async (error: HTTPError) => {
        const data = (await error.response.json().catch(() => null)) as DRFError | null;
        const message = data ? Object.values(data as object).flat().join(', ') : 'Could not delete the image';
        enqueueSnackbar(message, { variant: 'error' });
      }
    });

  return (
    <>
      <Dialog open onClose={closeProductImageDialog} maxWidth="lg" fullWidth scroll="body">
        <DialogTitle className="flex items-center justify-between gap-2 border-b pr-2">
          <span className="text-lg font-semibold">Image details</span>
          <IconButton onClick={closeProductImageDialog} aria-label="Close"><FuseSvgIcon>lucide:x</FuseSvgIcon></IconButton>
        </DialogTitle>
        <DialogContent className="p-4! sm:p-6!">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 md:col-span-2 dark:bg-slate-800">
              {isLoading || !img?.image ? (
                <Skeleton variant="rectangular" className="aspect-video h-auto w-full" />
              ) : (
                <img src={img.image} alt={img.caption || img.product_detail?.name} className="max-h-[70vh] w-full object-contain" />
              )}
            </div>
            <div className="flex flex-col gap-3">
              <Detail label="Item code" value={img?.product_detail?.product_code} />
              <Detail label="Item name" value={img?.product_detail?.name} />
              <Detail label="Caption" value={img?.caption} />
              {canDelete && (
                <Button
                  variant="outlined"
                  color="error"
                  className="mt-2"
                  startIcon={<FuseSvgIcon>lucide:trash</FuseSvgIcon>}
                  onClick={() => setConfirmOpen(true)}
                >
                  Delete image
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        title="Delete this image?"
        message="The image will be permanently removed from the gallery."
        loading={isPending}
        onConfirm={handleDelete}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
}

export default ProductImageDialog;
