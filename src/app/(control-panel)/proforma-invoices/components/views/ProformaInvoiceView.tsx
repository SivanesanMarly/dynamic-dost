'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import Link from '@fuse/core/Link';
import useParams from '@fuse/hooks/useParams';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import useNavigate from '@fuse/hooks/useNavigate';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { enqueueSnackbar } from 'notistack';

import { useProformaInvoice, useCreatePIFromSalesOrder } from '../../api/hooks/useProformaInvoices';
import { ProformaInvoiceSchema, ProformaInvoiceFormValues } from '../../api/schemas';
import ProformaInvoiceHeader from '../ui/ProformaInvoiceHeader';
import ProformaInvoiceForm from '../forms/ProformaInvoiceForm';

function ProformaInvoiceView() {
	const isMobile    = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { piId }    = routeParams as { piId: string };
	const isNew       = piId === 'new';
	const navigate    = useNavigate();

	const [searchParams] = useSearchParams();
	const fromSoId = searchParams.get('from_so');

	const { data: pi, isLoading, isError } = useProformaInvoice(isNew ? 0 : Number(piId));
	const { mutate: createFromSO, isPending: isCreatingFromSO } = useCreatePIFromSalesOrder();

	const methods = useForm<ProformaInvoiceFormValues>({
		resolver: zodResolver(ProformaInvoiceSchema),
		defaultValues: {
			customer:           undefined as any,
			pi_date:            new Date().toISOString().split('T')[0],
			valid_until:        null,
			sales_order:        null,
			remarks_customer:   '',
			remarks_internal:   '',
			round_off:          0,
			tax_ids:            [],
			charges:            [],
			items:              [],
		},
		mode: 'onChange',
	});

	const { reset } = methods;

	// Auto-create from Sales Order when ?from_so param is present
	useEffect(() => {
		if (isNew && fromSoId) {
			createFromSO(Number(fromSoId), {
				onSuccess: (newPi) => {
					enqueueSnackbar(`Proforma Invoice ${newPi.pi_number} created from Sales Order`, { variant: 'success' });
					navigate(`/apps/proforma-invoices/${newPi.id}`);
				},
				onError: () => {
					enqueueSnackbar('Failed to create PI from Sales Order', { variant: 'error' });
				},
			});
		}
	}, []); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect(() => {
		if (!isNew && pi) {
			reset({
				customer:         pi.customer,
				pi_date:          pi.pi_date ?? new Date().toISOString().split('T')[0],
				valid_until:      pi.valid_until ?? null,
				sales_order:      pi.sales_order ?? null,
				remarks_customer: pi.remarks_customer ?? '',
				remarks_internal: pi.remarks_internal ?? '',
				round_off:        Number(pi.round_off ?? 0),
				tax_ids:          pi.tax_ids ?? [],
				charges: (pi.charges || []).map((ch) => ({
					id:               ch.id,
					name:             ch.name,
					charge_type:      ch.charge_type,
					calculation_type: ch.calculation_type,
					rate:             Number(ch.rate),
					amount:           Number(ch.amount ?? 0),
				})),
				items: (pi.items || []).map((it) => ({
					id:           it.id,
					item:         it.item,
					item_name:    it.item_name,
					item_code:    it.item_code,
					item_variant: it.item_variant ?? null,
					quantity:     Number(it.quantity),
					uom:          Number(it.uom),
					uom_code:     it.uom_code,
					rate:         Number(it.rate),
					remarks:      it.remarks ?? '',
				})),
			});
		}
	}, [pi, isNew, reset]);

	if (isNew && fromSoId && isCreatingFromSO) return <FuseLoading />;
	if (!isNew && isLoading) return <FuseLoading />;

	if (!isNew && (isError || !pi)) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">
					Proforma Invoice not found
				</Typography>
				<Button className="mt-6" component={Link} variant="outlined" to="/apps/proforma-invoices" color="inherit">
					Back to List
				</Button>
			</motion.div>
		);
	}

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<ProformaInvoiceHeader pi={pi} />}
				content={<ProformaInvoiceForm />}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default ProformaInvoiceView;
