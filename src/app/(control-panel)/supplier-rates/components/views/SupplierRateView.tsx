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

import { useSupplierRate } from '../../api/hooks/useSupplierRates';
import SupplierRateHeader from '../ui/SupplierRateHeader';
import SupplierRateForm from '../forms/SupplierRateForm';
import SupplierRateModel from '../../api/models/SupplierRateModel';
import { SupplierRateSchema } from '../../api/schemas';

function SupplierRateView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { rateId } = routeParams as { rateId: string };

	const { data: rate, isLoading, isError } = useSupplierRate(Number(rateId));

	const methods = useForm({
		mode: 'onChange',
		defaultValues: {},
		resolver: zodResolver(SupplierRateSchema)
	});

	const { reset, watch } = methods;
	const form = watch();

	useEffect(() => {
		if (rateId === 'new') {
			reset(SupplierRateModel({}));
		}
	}, [rateId, reset]);

	useEffect(() => {
		if (rate) {
			reset({ ...rate });
		}
	}, [rate, reset]);

	if (isLoading) return <FuseLoading />;

	if (isError && rateId !== 'new') {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">
					Rate not found.
				</Typography>
				<Button
					className="mt-6"
					component={Link}
					variant="outlined"
					to="/apps/supplier-rates/list"
					color="inherit"
				>
					Go to Supplier Rates
				</Button>
			</motion.div>
		);
	}

	if (_.isEmpty(form) || (rate && routeParams.rateId !== String(rate.id) && routeParams.rateId !== 'new'))
		return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<SupplierRateHeader />}
				content={
					<div className="flex flex-col gap-3 p-4 sm:p-6">
						<SupplierRateForm />
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default SupplierRateView;
