'use client';

import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from '@fuse/core/Link';

import { PurchaseInvoiceSchema } from '../../api/schemas';
import PurchaseInvoiceForm from '../forms/PurchaseInvoiceForm';
import PurchaseInvoiceModel from '../../api/models/PurchaseInvoiceModel';
import { usePurchaseInvoice } from '../../api/hooks/usePurchaseInvoice';
import PurchaseInvoiceHeader from '../ui/PurchaseInvoiceHeader';

function PurchaseInvoiceView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { purchaseInvoiceId } = useParams<{ purchaseInvoiceId: string }>();

	const { data, isLoading, isError } = usePurchaseInvoice(Number(purchaseInvoiceId));

	const methods = useForm({
		mode: 'onChange',
		defaultValues: {},
		resolver: zodResolver(PurchaseInvoiceSchema)
	});

	const { reset, watch } = methods;
	const form = watch();

	useEffect(() => {
		if (purchaseInvoiceId === 'new') {
			reset(PurchaseInvoiceModel({}));
		}
	}, [purchaseInvoiceId, reset]);

	useEffect(() => {
		if (data) {
			reset(data);
		}
	}, [data, reset]);

	if (isLoading) return <FuseLoading />;

	if (isError && purchaseInvoiceId !== 'new') {
		return (
			<motion.div className="flex h-full items-center justify-center">
				<Typography>Invoice not found</Typography>
				<Button
					component={Link}
					to="/apps/purchases/purchase-invoices"
				>
					Back
				</Button>
			</motion.div>
		);
	}

	if (!form) return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<PurchaseInvoiceHeader />}
				content={
					<div className="flex flex-col gap-3 p-4 sm:p-6">
						<PurchaseInvoiceForm />
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default PurchaseInvoiceView;
