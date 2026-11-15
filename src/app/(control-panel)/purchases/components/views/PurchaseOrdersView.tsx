'use client';

import { useNavigate } from 'react-router';
import { useMemo } from 'react';
import PurchaseOrdersTable from '../ui/PurchaseOrdersTable';
import { useKeyboardShortcuts } from 'src/hooks/useKeyboardShortcuts';
import MobileActionBar from 'src/components/MobileActionBar';
import { useAppPermission } from '@/contexts/PermissionProvider';

function PurchaseOrders() {
	const navigate = useNavigate();
	const { hasPermission } = useAppPermission();
	const canCreate = hasPermission(['perm:purchases.create']);

	useKeyboardShortcuts(
		useMemo(
			() => ({
				n: () => navigate('/apps/purchases/orders/new'),
				'/': (e) => {
					e.preventDefault();
					const input = document.querySelector<HTMLInputElement>('[placeholder="Search PO"]');
					input?.focus();
				}
			}),
			[navigate]
		)
	);

	const mobileActions = useMemo(
		() =>
			canCreate
				? [
						{
							label: 'New Purchase Order',
							icon: 'lucide:plus',
							color: 'secondary' as const,
							onClick: () => navigate('/apps/purchases/orders/new')
						}
					]
				: [],
		[canCreate, navigate]
	);

	return (
		<>
			<PurchaseOrdersTable />
			<MobileActionBar actions={mobileActions} />
		</>
	);
}

export default PurchaseOrders;