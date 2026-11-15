import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function CustomerRatesHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:customers.create']);
	const accent = ADMIN_ACCENTS.customerRates;

	return (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:badge-indian-rupee"
			title="Customer Rate Master"
			subtitle="Item pricing per customer with validity windows"
			actions={
				canCreate && (
					<GradientButton
						accent={accent}
						component={NavLinkAdapter}
						to="/apps/customer-rates/list/new"
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					>
						Create rate
					</GradientButton>
				)
			}
		/>
	);
}

export default CustomerRatesHeader;