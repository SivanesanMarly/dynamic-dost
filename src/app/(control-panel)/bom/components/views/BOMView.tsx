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

import BOMHeader from '../ui/BOMHeader';
import BOMForm from '../forms/BOMForm';
import { useBOM } from '../../api/hooks/useBOMs';
import { BOM } from '../../api/types';
import { BOMSchema } from '../../api/schemas';

const defaultBOM: Partial<BOM> = {
	item: undefined,
	item_variant: null,
	supplier: null,
	customers: [],
	bom_items: [],
	remarks: ''
};

function BOMView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { bomId } = routeParams as { bomId: string };
	const isNew = bomId === 'new';

	const { data: bom, isLoading, isError } = useBOM(isNew ? 0 : Number(bomId));

	const methods = useForm<BOM>({
		mode: 'onChange',
		defaultValues: defaultBOM as BOM,
		resolver: zodResolver(BOMSchema) as any
	});

	const { reset, watch } = methods;
	const form = watch();

	useEffect(() => {
		if (isNew) reset(defaultBOM as BOM);
	}, [isNew, reset]);

	useEffect(() => {
		if (bom) reset(bom as BOM);
	}, [bom, reset]);

	if (isLoading && !isNew) return <FuseLoading />;

	if (isError && !isNew) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">
					BOM not found
				</Typography>
				<Button className="mt-6" component={Link} variant="outlined" to="/apps/bom/boms" color="inherit">
					Back to BOMs
				</Button>
			</motion.div>
		);
	}

	if (!isNew && _.isEmpty(form)) return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<BOMHeader />}
				content={
					<div className="flex flex-col gap-3 p-4 sm:p-6">
						<BOMForm />
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default BOMView;
