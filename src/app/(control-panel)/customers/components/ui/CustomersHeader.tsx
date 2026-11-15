import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function CustomersHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:customers.create']);
	const accent = ADMIN_ACCENTS.customers;

	return (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:user-check"
			title="Manage Customers"
			subtitle="Buyers, billing addresses, contacts and commercial terms"
			actions={
				canCreate && (
					<GradientButton
						accent={accent}
						component={NavLinkAdapter}
						to="/apps/customers/list/new"
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					>
						Create customer
					</GradientButton>
				)
			}
		/>
	);
}

export default CustomersHeader;