// src/app/(control-panel)/products/components/views/CategoryView.tsx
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
import { CategorySchema } from '../../api/schemas';
import { useCategory } from '../../api/hooks/useCategories';
import CategoryHeader from '../ui/CategoryHeader';
import CategoryForm from '../forms/CategoryForm';

function CategoryView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { categoryId } = useParams() as { categoryId: string };
	const { data: category, isLoading, isError } = useCategory(Number(categoryId));

	const methods = useForm({
		mode: 'onChange',
		defaultValues: { name: '', parent: null },
		resolver: zodResolver(CategorySchema)
	});
	const { reset } = methods;

	useEffect(() => {
		if (categoryId === 'new') reset({ name: '', parent: null });
	}, [categoryId, reset]);

	useEffect(() => {
		if (category) reset({ ...category });
	}, [category, reset]);

	if (isLoading && categoryId !== 'new') return <FuseLoading />;

	if (isError && categoryId !== 'new') {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center gap-2"
			>
				<Typography variant="h5" sx={{ fontWeight: 700 }}>Category not found</Typography>
				<Typography color="text.secondary">It may have been removed, or the link is incorrect.</Typography>
				<Button className="mt-4" component={Link} variant="outlined" to="/apps/products/categories" color="inherit">
					Back to categories
				</Button>
			</motion.div>
		);
	}

	return (
		<FormProvider {...methods}>
			<FusePageCarded
				header={<CategoryHeader />}
				content={<div className="p-4 sm:p-6"><CategoryForm /></div>}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</FormProvider>
	);
}

export default CategoryView;