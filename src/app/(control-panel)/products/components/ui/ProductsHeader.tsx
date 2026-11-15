// src/app/(control-panel)/products/components/ui/ProductsHeader.tsx
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function ProductsHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:products.create']);
	const accent = ADMIN_ACCENTS.products;

	return (
		<AdminPageHeader
			accent={accent}
			icon="lucide:package"
			title="Manage Items"
			subtitle="Catalog of items, stock codes, pricing and UOM conversions"
			actions={
				canCreate && (
					<GradientButton
						accent={accent}
						component={NavLinkAdapter}
						to="/apps/products/list/new"
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					>
						Create item
					</GradientButton>
				)
			}
		/>
	);
}

export default ProductsHeader;