import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import { useAppPermission } from '@/contexts/PermissionProvider';
// import { useExportPurchaseInvoices } from '../../api/hooks/useExportPurchaseInvoices';

/**
 * Purchase Invoices header
 */
function PurchaseInvoicesHeader() {
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:purchase-invoices.create']);
	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />

			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<div className="flex flex-auto items-center gap-2">
					<motion.span
						initial={{ x: -20 }}
						animate={{ x: 0, transition: { delay: 0.2 } }}
					>
						<Typography className="text-4xl leading-none font-extrabold tracking-tight">
							Purchase Invoices
						</Typography>
					</motion.span>

					<div className="flex flex-1 items-center justify-end gap-2">
						<motion.div
							className="flex grow-0 gap-2"
							initial={{ opacity: 0, x: 20 }}
							animate={{ opacity: 1, x: 0, transition: { delay: 0.2 } }}
						>
							{/* {canExport && (
								<Button
									variant="outlined"
									color="primary"
									onClick={handleExport}
									startIcon={<FuseSvgIcon>lucide:download</FuseSvgIcon>}
								>
									Export
								</Button>
							)} */}
							{canCreate && (
								<Button
									variant="contained"
									color="secondary"
									component={NavLinkAdapter}
									to="/apps/purchases/invoices/new"
									startIcon={<FuseSvgIcon>lucide:plus</FuseSvgIcon>}
								>
									Create New
								</Button>
							)}
						</motion.div>
					</div>
				</div>
			</div>
		</div>
	);
}

export default PurchaseInvoicesHeader;
