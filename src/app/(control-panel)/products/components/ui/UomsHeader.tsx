// src/app/(control-panel)/products/components/ui/UomsHeader.tsx
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function UomsHeader() {
	const accent = ADMIN_ACCENTS.uoms;
	return (
		<AdminPageHeader
			accent={accent}
			icon="lucide:ruler"
			title="Units of Measure"
			subtitle="Base units, weight-based flags and conversion rules"
			actions={
				<GradientButton
					accent={accent}
					component={NavLinkAdapter}
					to="/apps/products/units-of-measure/new"
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
				>
					Create UOM
				</GradientButton>
			}
		/>
	);
}

export default UomsHeader;