// src/app/(control-panel)/products/components/views/ProductView.tsx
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
import { useProduct, useNextProductCode } from '../../api/hooks/useProducts';
import { ProductSchema } from '../../api/schemas';
import ProductHeader from '../ui/ProductHeader';
import ProductUOMsSection from '../ui/ProductUOMsSection';
import ProductMinimumStockSection from '../ui/ProductMinimumStockSection';
import ProductModel from '../../api/models/ProductModel';
import ProductForm from '../forms/ProductForm';

function ProductView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { productId } = useParams() as { productId: string };
	const isNew = productId === 'new';

	const { data: product, isLoading, isError } = useProduct(Number(productId));
	const { data: nextCode } = useNextProductCode(isNew);

	const methods = useForm({
		mode: 'onChange',
		defaultValues: {},
		resolver: zodResolver(ProductSchema)
	});

	const { reset, watch, setValue } = methods;
	const form = watch();

	useEffect(() => {
		if (isNew) reset(ProductModel({}));
	}, [isNew, reset]);

	useEffect(() => {
		if (isNew && nextCode) setValue('product_code', nextCode, { shouldValidate: true });
	}, [isNew, nextCode, setValue]);

	useEffect(() => {
		if (product) reset({ ...product });
	}, [product, reset]);

	if (isLoading) return <FuseLoading />;

	if (isError && productId !== 'new') {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center gap-2"
			>
				<Typography variant="h5" sx={{ fontWeight: 700 }}>
					Item not found
				</Typography>
				<Typography color="text.secondary">It may have been removed, or the link is incorrect.</Typography>
				<Button className="mt-4" component={Link} variant="outlined" to="/apps/products/list" color="inherit">
					Back to items
				</Button>
			</motion.div>
		);
	}

	if (_.isEmpty(form) || (product && productId !== String(product.id) && productId !== 'new')) {
		return <FuseLoading />;
	}

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<ProductHeader />}
				content={
					<div className="flex flex-col gap-5 p-4 sm:p-6">
						<ProductForm />
						{productId !== 'new' && <ProductUOMsSection productId={Number(productId)} />}
						{productId !== 'new' && <ProductMinimumStockSection productId={Number(productId)} />}
					</div>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default ProductView;