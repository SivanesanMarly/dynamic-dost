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

import { useSupplier, useNextSupplierCode } from '../../api/hooks/useSuppliers';
import SupplierHeader from '../ui/SupplierHeader';
import SupplierForm from '../forms/SupplierForm';
import SupplierModel from '../../api/models/SupplierModel';
import { SupplierSchema } from '../../api/schemas';

/**
 * Supplier View (Create / Edit)
 */
function SupplierView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { supplierId } = routeParams as { supplierId: string };

	const isNew = supplierId === 'new';

	// Fetch supplier data
	const { data: supplier, isLoading: supplierLoading, isError } = useSupplier(Number(supplierId));

	// Fetch auto-generated code only when creating
	const { data: nextCode } = useNextSupplierCode(isNew);

	// React Hook Form setup
	const methods = useForm({
		mode: 'onChange',
		defaultValues: {},
		resolver: zodResolver(SupplierSchema)
	});

	const { reset, watch, setValue } = methods;
	const form = watch();

	// Reset form for new supplier
	useEffect(() => {
		if (isNew) {
			reset(SupplierModel({}));
		}
	}, [isNew, reset]);

	// Set auto-generated supplier code once it arrives
	useEffect(() => {
		if (isNew && nextCode) {
			setValue('supplier_code', nextCode, { shouldValidate: true });
		}
	}, [isNew, nextCode, setValue]);

	// Reset form with existing supplier
	useEffect(() => {
		if (supplier) {
			reset({ ...supplier });
		}
	}, [supplier, reset]);

	// Loading & Error handling
	if (supplierLoading) return <FuseLoading />;

	if (isError && supplierId !== 'new') {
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
					There is no such supplier!
				</Typography>
				<Button
					className="mt-6"
					component={Link}
					variant="outlined"
					to="/apps/suppliers"
					color="inherit"
				>
					Go to Suppliers Page
				</Button>
			</motion.div>
		);
	}

	if (_.isEmpty(form) || (supplier && routeParams.supplierId !== String(supplier.id) && routeParams.supplierId !== 'new'))
		return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<SupplierHeader />}
				content={
					<div className="flex flex-col gap-3 p-4 sm:p-6">
						<SupplierForm />
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default SupplierView;
