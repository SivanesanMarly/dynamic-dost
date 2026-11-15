import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function SuppliersHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:suppliers.create']);
	const accent = ADMIN_ACCENTS.suppliers;

	return (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:users"
			title="Manage Suppliers"
			subtitle="Contacts, ledgers, addresses and commercial terms"
			actions={
				canCreate && (
					<GradientButton
						accent={accent}
						component={NavLinkAdapter}
						to="/apps/suppliers/list/new"
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					>
						Create supplier
					</GradientButton>
				)
			}
		/>
	);
}

export default SuppliersHeader;