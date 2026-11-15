// src/app/(control-panel)/product-gallery/components/ui/ImageCard.tsx
'use client';

import { Box, Typography } from '@mui/material';
import { ProductImage } from '../../api/types';
import { useProductGalleryAppContext } from '../../contexts/ProductGalleryContext/useProductGalleryContext';

export default function ImageCard({ item }: { item: ProductImage }) {
	const { openProductImageDialog } = useProductGalleryAppContext();

	return (
		<Box
			onClick={() => openProductImageDialog(String(item.id))}
			sx={{
				cursor: 'pointer',
				borderRadius: 2.5,
				overflow: 'hidden',
				border: 1,
				borderColor: 'divider',
				bgcolor: 'background.paper',
				transition: 'transform 150ms ease, box-shadow 200ms ease, border-color 150ms ease',
				'&:hover': {
					transform: 'translateY(-2px)',
					boxShadow: '0 12px 24px -14px rgba(15,23,42,0.35)',
					borderColor: 'rgba(236,72,153,0.45)'
				}
			}}
		>
			<Box
				component="img"
				src={item.thumbnail || item.image}
				alt={item.caption || item.product_detail?.name}
				sx={{
					display: 'block',
					width: '100%',
					aspectRatio: '1 / 1',
					objectFit: 'cover',
					bgcolor: 'action.hover'
				}}
			/>
			<Box sx={{ p: 1.25 }}>
				<Typography noWrap sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>
					{item.product_detail?.name || 'Untitled'}
				</Typography>
				<Typography noWrap sx={{ fontSize: 11.5, color: 'text.secondary', lineHeight: 1.4 }}>
					{item.product_detail?.product_code || '—'}
				</Typography>
				{item.caption && (
					<Typography noWrap sx={{ fontSize: 11.5, color: 'text.disabled', lineHeight: 1.4, mt: 0.25 }}>
						{item.caption}
					</Typography>
				)}
			</Box>
		</Box>
	);
}