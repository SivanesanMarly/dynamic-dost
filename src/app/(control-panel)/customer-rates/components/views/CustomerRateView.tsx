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
import { styled } from '@mui/material/styles';

import { useCustomerRate } from '../../api/hooks/useCustomerRates';
import CustomerRateHeader from '../ui/CustomerRateHeader';
import CustomerRateForm from '../forms/CustomerRateForm';
import CustomerRateModel from '../../api/models/CustomerRateModel';
import { CustomerRateSchema } from '../../api/schemas';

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

function CustomerRateView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { rateId } = routeParams as { rateId: string };

	const isNew = rateId === 'new';
	const numericId = isNew ? 0 : Number(rateId);

	const { data: rate, isLoading, isError } = useCustomerRate(numericId);

	const methods = useForm({
		mode: 'onChange',
		defaultValues: {},
		resolver: zodResolver(CustomerRateSchema)
	});

	const { reset, watch } = methods;
	const form = watch();

	useEffect(() => {
		if (isNew) {
			reset(CustomerRateModel({}));
		}
	}, [isNew, reset]);

	useEffect(() => {
		if (rate) {
			reset({ ...rate });
		}
	}, [rate, reset]);

	if (isLoading && !isNew) return <FuseLoading />;

	if (isError && !isNew) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center gap-2"
			>
				<Typography color="text.secondary" variant="h5" sx={{ fontWeight: 700 }}>
					Rate not found
				</Typography>
				<Typography color="text.secondary">
					It may have been removed, or the link is incorrect.
				</Typography>
				<Button
					className="mt-4"
					component={Link}
					variant="outlined"
					to="/apps/customer-rates/list"
					color="inherit"
				>
					Back to customer rates
				</Button>
			</motion.div>
		);
	}

	if (_.isEmpty(form) || (rate && rateId !== String(rate.id) && rateId !== 'new'))
		return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<Root
				header={<CustomerRateHeader />}
				content={
					<div className="flex flex-col gap-5 p-4 sm:p-6">
						<CustomerRateForm />
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default CustomerRateView;