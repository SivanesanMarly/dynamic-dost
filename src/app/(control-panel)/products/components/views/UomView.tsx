// src/app/(control-panel)/products/components/views/UomView.tsx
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
import { UomSchema } from '../../api/schemas';
import { useUom } from '../../api/hooks/useUoms';
import UomHeader from '../ui/UomHeader';
import UomForm from '../forms/UomForm';

function UomView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { uomId } = useParams() as { uomId: string };
	const { data: uom, isLoading, isError } = useUom(Number(uomId));

	const methods = useForm({
		mode: 'onChange',
		defaultValues: { name: '', code: '', is_weight_based: false },
		resolver: zodResolver(UomSchema)
	});
	const { reset } = methods;

	useEffect(() => {
		if (uomId === 'new') reset({ name: '', code: '', is_weight_based: false });
	}, [uomId, reset]);

	useEffect(() => {
		if (uom) reset({ ...uom });
	}, [uom, reset]);

	if (isLoading && uomId !== 'new') return <FuseLoading />;

	if (isError && uomId !== 'new') {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center gap-2"
			>
				<Typography variant="h5" sx={{ fontWeight: 700 }}>Unit not found</Typography>
				<Typography color="text.secondary">It may have been removed, or the link is incorrect.</Typography>
				<Button className="mt-4" component={Link} variant="outlined" to="/apps/products/units-of-measure" color="inherit">
					Back to units
				</Button>
			</motion.div>
		);
	}

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<UomHeader />}
				content={<div className="p-4 sm:p-6"><UomForm /></div>}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default UomView;