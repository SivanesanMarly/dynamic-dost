import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function SupplierRatesHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:suppliers.create']);
	const accent = ADMIN_ACCENTS.supplierRates;

	return (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:badge-indian-rupee"
			title="Supplier Rate Master"
			subtitle="Tiered pricing per supplier and item with effective dates"
			actions={
				canCreate && (
					<GradientButton
						accent={accent}
						component={NavLinkAdapter}
						to="/apps/supplier-rates/list/new"
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					>
						Create rate
					</GradientButton>
				)
			}
		/>
	);
}

export default SupplierRatesHeader;