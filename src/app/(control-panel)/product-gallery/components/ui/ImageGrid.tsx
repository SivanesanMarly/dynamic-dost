// src/app/(control-panel)/product-gallery/components/ui/ImageGrid.tsx
'use client';

import { Box, Skeleton, Typography } from '@mui/material';
import { useProductImages } from '../../api/hooks/useProductImages';
import ImageCard from './ImageCard';

function ImageGrid() {
	const { data, isLoading } = useProductImages();
	const images = data ?? [];

	if (isLoading) {
		return (
			<Box sx={{ p: { xs: 2, sm: 3 } }}>
				<Box
					sx={{
						display: 'grid',
						gap: 1.5,
						gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)', lg: 'repeat(5, 1fr)' }
					}}
				>
					{Array.from({ length: 10 }).map((_, i) => (
						<Skeleton key={i} variant="rounded" sx={{ borderRadius: 3, aspectRatio: '1 / 1', height: 'auto' }} />
					))}
				</Box>
			</Box>
		);
	}

	if (images.length === 0) {
		return (
			<Box sx={{ py: { xs: 6, sm: 9 }, px: 3, textAlign: 'center' }}>
				<Box sx={{ width: 56, height: 56, mx: 'auto', mb: 2, borderRadius: 3, bgcolor: 'rgba(236,72,153,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
					<Typography sx={{ fontWeight: 800, fontSize: 22, color: '#ec4899' }}>🖼</Typography>
				</Box>
				<Typography sx={{ fontWeight: 700, fontSize: 16 }}>No images yet</Typography>
				<Typography sx={{ color: 'text.secondary', fontSize: 13.5, mt: 0.5, maxWidth: 360, mx: 'auto' }}>
					Upload the first item photo to start building the gallery.
				</Typography>
			</Box>
		);
	}

	return (
		<Box sx={{ p: { xs: 2, sm: 3 } }}>
			<Box
				sx={{
					display: 'grid',
					gap: 1.5,
					gridTemplateColumns: {
						xs: 'repeat(2, 1fr)',
						sm: 'repeat(3, 1fr)',
						md: 'repeat(4, 1fr)',
						lg: 'repeat(5, 1fr)',
						xl: 'repeat(6, 1fr)'
					}
				}}
			>
				{images.map((item) => (
					<ImageCard key={item.id} item={item} />
				))}
			</Box>
		</Box>
	);
}

export default ImageGrid;