import { Typography, Box, Divider } from '@mui/material';
import { ReactNode } from 'react';

interface FormSectionProps {
	title: string;
	children: ReactNode;
	noDivider?: boolean;
}

export default function FormSection({ title, children, noDivider }: FormSectionProps) {
	return (
		<Box mb={3}>
			<Typography variant="subtitle2" fontWeight={700} color="text.secondary" mb={1.5} textTransform="uppercase" letterSpacing={0.5}>
				{title}
			</Typography>
			{children}
			{!noDivider && <Divider sx={{ mt: 3 }} />}
		</Box>
	);
}
