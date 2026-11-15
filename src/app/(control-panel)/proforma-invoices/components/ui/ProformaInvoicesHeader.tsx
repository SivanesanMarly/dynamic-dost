import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { ADMIN_ACCENTS, AdminPageHeader, GradientButton } from '@/components/admin/AdminUI';

function ProformaInvoicesHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:customers.create']);
	const accent = ADMIN_ACCENTS.proformaInvoices;

	return (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:file-text"
			title="Proforma Invoices"
			subtitle="Preliminary bills created from sales orders, awaiting customer approval"
			actions={
				canCreate && (
					<GradientButton
						accent={accent}
						component={NavLinkAdapter}
						to="/apps/proforma-invoices/new"
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					>
						New proforma invoice
					</GradientButton>
				)
			}
		/>
	);
}

export default ProformaInvoicesHeader;