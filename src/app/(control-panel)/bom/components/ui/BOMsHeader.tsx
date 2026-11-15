'use client';

import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import PageBreadcrumb from 'src/components/PageBreadcrumb';

function BOMsHeader() {
	const navigate = useNavigate();

	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />

			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<motion.div
					className="flex min-w-0 flex-col"
					initial={{ x: -20 }}
					animate={{ x: 0, transition: { delay: 0.3 } }}
				>
					<Typography className="truncate text-2xl font-semibold">Bill of Materials</Typography>
					<Typography
						variant="caption"
						className="font-medium"
						color="text.secondary"
					>
						Manage weight-based BOMs for finished products
					</Typography>
				</motion.div>

				<motion.div
					className="flex w-full flex-1 justify-end"
					initial={{ opacity: 0, x: 20 }}
					animate={{ opacity: 1, x: 0, transition: { delay: 0.3 } }}
				>
					<Button
						className="mx-1 whitespace-nowrap"
						variant="contained"
						color="secondary"
						startIcon={<FuseSvgIcon>lucide:plus</FuseSvgIcon>}
						onClick={() => navigate('/apps/bom/boms/new')}
					>
						New BOM
					</Button>
				</motion.div>
			</div>
		</div>
	);
}

export default BOMsHeader;
