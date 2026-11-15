'use client';

import { useNavigate, useParams } from 'react-router';
import FuseLoading from '@fuse/core/FuseLoading';
import { enqueueSnackbar } from 'notistack';

import { usePICreatePOPreview, useCreatePOFromProformaInvoice } from '../../api/hooks/useProformaInvoices';
import { CreatePOPreviewContent } from 'src/app/(control-panel)/sales-orders/components/views/CreatePOPreviewView';

export default function PICreatePOPreviewView() {
	const { piId } = useParams<{ piId: string }>();
	const navigate = useNavigate();
	const id = Number(piId);

	const { data: preview, isLoading } = usePICreatePOPreview(id);
	const { mutate: createPO, isPending: isCreating } = useCreatePOFromProformaInvoice();

	if (isLoading) return <FuseLoading />;
	if (!preview) return null;

	const handleConfirm = () => {
		createPO(id, {
			onSuccess: (result) => {
				const pos = result.purchase_orders_created;
				if (pos.length > 0) {
					enqueueSnackbar(
						`${pos.length} PO${pos.length !== 1 ? 's' : ''} created: ${pos.map((p) => p.order_number).join(', ')}`,
						{ variant: 'success' }
					);
					navigate(`/apps/purchases/orders/${pos[0].id}`);
				} else {
					enqueueSnackbar('No purchase orders created', { variant: 'warning' });
					navigate(-1);
				}
			},
			onError: async (err: any) => {
				const d = await err.response?.json?.() as { detail?: string } | undefined;
				enqueueSnackbar(d?.detail || 'Failed to create purchase orders', { variant: 'error' });
			},
		});
	};

	return (
		<CreatePOPreviewContent
			preview={preview}
			sourceLabel="Proforma Invoice"
			onConfirm={handleConfirm}
			isCreating={isCreating}
			onBack={() => navigate(`/apps/proforma-invoices/${piId}/view`)}
		/>
	);
}
