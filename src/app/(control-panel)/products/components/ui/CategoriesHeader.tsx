// src/app/(control-panel)/products/components/ui/CategoriesHeader.tsx
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function CategoriesHeader() {
	const accent = ADMIN_ACCENTS.categories;
	return (
		<AdminPageHeader
			accent={accent}
			icon="lucide:layers"
			title="Product Categories"
			subtitle="Groups and prefixes used to organise the item catalogue"
			actions={
				<GradientButton
					accent={accent}
					component={NavLinkAdapter}
					to="/apps/products/categories/new"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
				>
					Create category
				</GradientButton>
			}
		/>
	);
}

export default CategoriesHeader;