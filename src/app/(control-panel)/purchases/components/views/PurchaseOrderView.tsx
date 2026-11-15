'use client';

import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import useParams from '@fuse/hooks/useParams';
import Link from '@fuse/core/Link';
import _ from 'lodash';
import { FormProvider, useForm } from 'react-hook-form';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { zodResolver } from '@hookform/resolvers/zod';

import PurchaseOrderHeader from '../ui/PurchaseOrderHeader';
import PurchaseOrderForm from '../forms/PurchaseOrderForm';
import { usePurchaseOrder } from '../../api/hooks/usePurchaseOrder';
import PurchaseOrderModel from '../../api/models/PurchaseOrderModel';
import { PurchaseOrderSchema } from '../../api/schemas';

/**
 * Purchase Order View (Create / Edit)
 */
function PurchaseOrderView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { purchaseOrderId } = routeParams as { purchaseOrderId: string };

	// Fetch purchase order
	const { data: purchaseOrder, isLoading, isError } = usePurchaseOrder(Number(purchaseOrderId));

	const methods = useForm({
		mode: 'onChange',
		defaultValues: {},
		resolver: zodResolver(PurchaseOrderSchema)
	});

	const { reset, watch } = methods;
	const form = watch();

	// New purchase order
	useEffect(() => {
		if (purchaseOrderId === 'new') {
			reset(PurchaseOrderModel({}));
		}
	}, [purchaseOrderId, reset]);

	// Existing purchase order
	useEffect(() => {
		if (purchaseOrder) {
			reset({ ...purchaseOrder } as any);
		}
	}, [purchaseOrder, reset]);

	if (isLoading) return <FuseLoading />;

	if (isError && purchaseOrderId !== 'new') {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography
					color="text.secondary"
					variant="h5"
				>
					There is no such purchase order!
				</Typography>

				<Button
					className="mt-6"
					component={Link}
					variant="outlined"
					to="/apps/purchases/orders"
					color="inherit"
				>
					Go to Purchase Orders
				</Button>
			</motion.div>
		);
	}

	if (
		_.isEmpty(form) ||
		(purchaseOrder && purchaseOrderId !== String(purchaseOrder.id) && purchaseOrderId !== 'new')
	) {
		return <FuseLoading />;
	}

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<PurchaseOrderHeader />}
				content={
					<div className="flex flex-col gap-3 p-4 sm:p-6">
						<PurchaseOrderForm />
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default PurchaseOrderView;
