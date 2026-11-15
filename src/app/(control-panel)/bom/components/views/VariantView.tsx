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

import VariantHeader from '../ui/VariantHeader';
import VariantForm from '../forms/VariantForm';
import { useVariant } from '../../api/hooks/useVariants';
import { VariantSchema, VariantFormData } from '../../api/schemas';

const defaultVariant: VariantFormData = {
	product: undefined as any,
	variant_code: '',
	sort_order: 0,
	notes: '',
	attribute_values: []
};

function VariantView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { variantId } = routeParams as { variantId: string };
	const isNew = variantId === 'new';

	const { data: variant, isLoading, isError } = useVariant(isNew ? 0 : Number(variantId));

	const methods = useForm<VariantFormData>({
		mode: 'onChange',
		defaultValues: defaultVariant,
		resolver: zodResolver(VariantSchema)
	});

	const { reset, watch } = methods;
	const form = watch();

	useEffect(() => {
		if (isNew) reset(defaultVariant);
	}, [isNew, reset]);

	useEffect(() => {
		if (variant) {
			reset({
				product: variant.product,
				variant_code: variant.variant_code,
				sort_order: variant.sort_order,
				notes: variant.notes,
				attribute_values: variant.attributes.map((a) => ({
					attribute_value_id: a.attribute_value
				}))
			});
		}
	}, [variant, reset]);

	if (isLoading && !isNew) return <FuseLoading />;

	if (isError && !isNew) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">
					Variant not found
				</Typography>
				<Button className="mt-6" component={Link} variant="outlined" to="/apps/bom/variants" color="inherit">
					Back to Variants
				</Button>
			</motion.div>
		);
	}

	if (!isNew && _.isEmpty(form)) return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<VariantHeader />}
				content={
					<div className="flex flex-col gap-3 p-4 sm:p-6">
						<VariantForm />
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default VariantView;
