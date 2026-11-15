'use client';

import { Card, Typography } from '@mui/material';
import { useProductImage } from '../../api/hooks/useProductImage';
import { useProductGalleryAppContext } from '../../contexts/ProductGalleryContext/useProductGalleryContext';

export default function ImageDetailSidebar() {
	const { productImageId } = useProductGalleryAppContext();
	const { data, isLoading, error } = useProductImage(Number(productImageId));

	if (!data) return <div className="p-16">Select an image</div>;

	return (
		<div className="grid min-h-[70vh] gap-6 p-2 md:grid-cols-3">
			<div className="col-span-2 grid items-start">
				<Card className="mb-4">
					<img
						src={data.image}
						className="w-full rounded"
					/>
					{/* <CardMedia
                        component="img"
                        image={imageUrl}
                        alt={prompt}
                    /> */}
				</Card>
			</div>
			<div className="col-span-1 flex flex-col">
				<div className="flex flex-col gap-6">
					<div className="flex flex-col gap-2">
						<Typography>
							<strong>Name :</strong> {data?.product_detail?.name}
						</Typography>
						<Typography>
							<strong>Code :</strong> {data?.product_detail?.product_code}
						</Typography>
						<Typography>
							<strong>Caption :</strong> {data?.caption}
						</Typography>
					</div>
				</div>
			</div>
		</div>
	);
}
