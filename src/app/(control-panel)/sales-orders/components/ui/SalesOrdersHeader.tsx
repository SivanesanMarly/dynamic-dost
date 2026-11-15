import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function SalesOrdersHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:customers.create']);
	const accent = ADMIN_ACCENTS.salesOrders;

	return (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:shopping-bag"
			title="Sales Orders"
			subtitle="Customer POs, approvals and dispatch pipeline"
			actions={
				canCreate && (
					<GradientButton
						accent={accent}
						component={NavLinkAdapter}
						to="/apps/sales-orders/new"
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					>
						New sales order
					</GradientButton>
				)
			}
		/>
	);
}

export default SalesOrdersHeader;