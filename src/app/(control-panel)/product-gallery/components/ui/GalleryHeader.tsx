// src/app/(control-panel)/product-gallery/components/ui/GalleryHeader.tsx
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { useProductGalleryAppContext } from '../../contexts/ProductGalleryContext/useProductGalleryContext';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function GalleryHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:product-gallery.create']);
	const { openProductDialog } = useProductGalleryAppContext();
	const accent = ADMIN_ACCENTS.gallery;

	return (
		<AdminPageHeader
			accent={accent}
			icon="lucide:images"
			title="Item Image Gallery"
			subtitle="Photos linked to catalogue items, used in documents and quotes"
			actions={
				canCreate && (
					<GradientButton
						accent={accent}
						onClick={() => openProductDialog('new')}
						startIcon={<FuseSvgIcon size={16}>lucide:upload</FuseSvgIcon>}
					>
						Upload image
					</GradientButton>
				)
			}
		/>
	);
}

export default GalleryHeader;