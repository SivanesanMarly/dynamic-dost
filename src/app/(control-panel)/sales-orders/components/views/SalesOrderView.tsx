'use client';

import { useEffect } from 'react';
import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import Link from '@fuse/core/Link';
import useParams from '@fuse/hooks/useParams';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { useSalesOrder } from '../../api/hooks/useSalesOrders';
import { SalesOrderSchema, SalesOrderFormValues } from '../../api/schemas';
import SalesOrderModel from '../../api/models/SalesOrderModel';
import SalesOrderHeader from '../ui/SalesOrderHeader';
import SalesOrderForm from '../forms/SalesOrderForm';

function SalesOrderView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { orderId } = routeParams as { orderId: string };
	const isNew = orderId === 'new';

	const { data: order, isLoading, isError } = useSalesOrder(isNew ? 0 : Number(orderId));

	const methods = useForm<SalesOrderFormValues>({
		resolver: zodResolver(SalesOrderSchema),
		defaultValues: {
			customer: undefined as any,
			delivery_date: null,
			priority: 'normal',
			customer_po_ref: '',
			sales_staff: null,
			remarks_customer: '',
			remarks_sales_team: '',
			round_off: 0,
			tax_ids: [],
			charges: [],
			items: [],
		},
		mode: 'onChange',
	});

	const { reset } = methods;

	useEffect(() => {
		if (!isNew && order) {
			reset({
				customer: order.customer,
				delivery_date: order.delivery_date ?? null,
				priority: (order.priority ?? 'normal') as SalesOrderFormValues['priority'],
				customer_po_ref: order.customer_po_ref ?? '',
				sales_staff: order.sales_staff ?? null,
				remarks_customer: order.remarks_customer ?? '',
				remarks_sales_team: order.remarks_sales_team ?? '',
				round_off: Number(order.round_off ?? 0),
				tax_ids: order.tax_ids ?? [],
				charges: (order.charges || []).map((ch) => ({
					id: ch.id,
					name: ch.name,
					charge_type: ch.charge_type,
					calculation_type: ch.calculation_type,
					rate: Number(ch.rate),
					amount: Number(ch.amount ?? 0),
				})),
				items: (order.items || []).map((it) => ({
					id: it.id,
					item: it.item,
					item_name: it.item_name,
					item_code: it.item_code,
					item_variant: it.item_variant ?? null,
					quantity: Number(it.quantity),
					uom: Number(it.uom),
					uom_code: it.uom_code,
					rate: Number(it.rate),
					rate_source: (it.rate_source ?? 'manual_override') as 'customer_rate' | 'manual_override',
					remarks: it.remarks ?? '',
				})),
			});
		}
	}, [order, isNew, reset]);

	if (!isNew && isLoading) return <FuseLoading />;

	if (!isNew && (isError || !order)) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">
					Sales order not found
				</Typography>
				<Button className="mt-6" component={Link} variant="outlined" to="/apps/sales-orders" color="inherit">
					Back to Sales Orders
				</Button>
			</motion.div>
		);
	}

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<SalesOrderHeader order={order} />}
				content={<SalesOrderForm />}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default SalesOrderView;
