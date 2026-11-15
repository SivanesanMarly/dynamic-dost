'use client';

import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import useParams from '@fuse/hooks/useParams';
import Link from '@fuse/core/Link';
import { FormProvider, useForm } from 'react-hook-form';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { zodResolver } from '@hookform/resolvers/zod';
import { styled } from '@mui/material/styles';

import { useCustomer } from '../../api/hooks/useCustomers';
import CustomerHeader from '../ui/CustomerHeader';
import CustomerForm from '../forms/CustomerForm';
import CustomerModel from '../../api/models/CustomerModel';
import { CustomerSchema } from '../../api/schemas';

const Root = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

function CustomerView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { customerId } = routeParams as { customerId: string };

	const isNew = customerId === 'new';
	const numericId = isNew ? 0 : Number(customerId);

	const { data: customer, isLoading: customerLoading, isError } = useCustomer(numericId);

	const methods = useForm({
		mode: 'onChange',
		defaultValues: CustomerModel({}),
		resolver: zodResolver(CustomerSchema)
	});

	const { reset, watch } = methods;
	const form = watch();

	useEffect(() => {
		if (isNew) {
			reset(CustomerModel({}));
		}
	}, [isNew, reset]);

	useEffect(() => {
		if (customer) {
			reset({ ...customer });
		}
	}, [customer, reset]);

	if (customerLoading) return <FuseLoading />;

	if (isError && !isNew) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center gap-2"
			>
				<Typography color="text.secondary" variant="h5" sx={{ fontWeight: 700 }}>
					Customer not found
				</Typography>
				<Typography color="text.secondary">
					It may have been removed, or the link is incorrect.
				</Typography>
				<Button
					className="mt-4"
					component={Link}
					variant="outlined"
					to="/apps/customers/list"
					color="inherit"
				>
					Back to customers
				</Button>
			</motion.div>
		);
	}

	if (!isNew && !customer && !form.name) return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<Root
				header={<CustomerHeader />}
				content={
					<div className="flex flex-col gap-5 p-4 sm:p-6">
						<CustomerForm />
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default CustomerView;