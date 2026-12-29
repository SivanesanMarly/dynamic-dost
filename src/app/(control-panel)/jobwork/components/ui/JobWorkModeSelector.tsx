import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import type { JobWorkMode } from '../../api/types';

type ModeChoice = JobWorkMode | '';

/**
 * Prominent 2-option selector placed right at the beginning of Job Work screens:
 * 1. External Job Work  (outsourced job workers / contractors)
 * 2. Internal Job Work  (in-house factory floor / departments)
 */
export function JobWorkModeSelector({
	value,
	onChange,
	allowAll = false,
	externalCount,
	internalCount,
	showQuickLinks = false,
	canCreate = false,
	compact = false
}: {
	value: ModeChoice;
	onChange: (next: ModeChoice) => void;
	allowAll?: boolean;
	externalCount?: number;
	internalCount?: number;
	showQuickLinks?: boolean;
	canCreate?: boolean;
	compact?: boolean;
}) {
	const cards: {
		mode: JobWorkMode;
		number: string;
		title: string;
		subtitle: string;
		icon: string;
		accent: string;
		tint: string;
		count?: number;
	}[] = [
		{
			mode: 'external',
			number: '1',
			title: 'External Job Work',
			subtitle: 'Outsourced job workers & contractors · Outward/Inward DCs · Worker rates & bill passing',
			icon: 'lucide:building-2',
			accent: '#2563eb',
			tint: 'rgba(37, 99, 235, 0.08)',
			count: externalCount
		},
		{
			mode: 'internal',
			number: '2',
			title: 'Internal Job Work',
			subtitle: 'In-house factory floor & departments · Warehouse issue · Manager stage progress tracking',
			icon: 'lucide:factory',
			accent: '#059669',
			tint: 'rgba(5, 150, 105, 0.08)',
			count: internalCount
		}
	];

	return (
		<Box>
			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				flexWrap="wrap"
				gap={1}
				sx={{ mb: 1 }}
			>
				<Typography
					variant="subtitle2"
					sx={{ fontWeight: 700, fontSize: 13.5 }}
				>
					Choose Job Work Type
				</Typography>
				{allowAll && value !== '' && (
					<Button
						size="small"
						variant="text"
						onClick={() => onChange('')}
						sx={{ textTransform: 'none', py: 0, fontWeight: 600 }}
					>
						Show Both (External + Internal)
					</Button>
				)}
			</Stack>
			<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
				{cards.map((c) => {
					const active = value === c.mode;
					return (
						<Paper
							key={c.mode}
							variant="outlined"
							onClick={() => onChange(allowAll && active ? '' : c.mode)}
							sx={{
								p: compact ? 1.5 : 2,
								borderRadius: 3,
								cursor: 'pointer',
								transition: 'all 150ms ease',
								borderWidth: active ? 2 : 1,
								borderColor: active ? c.accent : 'divider',
								bgcolor: active ? c.tint : 'background.paper',
								'&:hover': {
									borderColor: c.accent,
									bgcolor: c.tint
								}
							}}
						>
							<Stack
								direction="row"
								spacing={1.5}
								alignItems="flex-start"
							>
								<Box
									sx={{
										width: compact ? 36 : 42,
										height: compact ? 36 : 42,
										borderRadius: 2.5,
										bgcolor: active ? c.accent : c.tint,
										color: active ? '#fff' : c.accent,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0
									}}
								>
									<FuseSvgIcon size={compact ? 18 : 22}>{c.icon}</FuseSvgIcon>
								</Box>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Stack
										direction="row"
										spacing={1}
										alignItems="center"
										flexWrap="wrap"
										useFlexGap
									>
										<Typography sx={{ fontWeight: 800, fontSize: compact ? 14 : 15 }}>
											{c.number}. {c.title}
										</Typography>
										{typeof c.count === 'number' && (
											<Chip
												size="small"
												label={`${c.count} order${c.count === 1 ? '' : 's'}`}
												sx={{
													fontWeight: 700,
													bgcolor: active ? c.accent : c.tint,
													color: active ? '#fff' : c.accent
												}}
											/>
										)}
										{active && (
											<Chip
												size="small"
												label="Selected"
												color={c.mode === 'internal' ? 'success' : 'primary'}
												sx={{ fontWeight: 700, height: 20, fontSize: 11 }}
											/>
										)}
									</Stack>
									<Typography
										variant="caption"
										color="text.secondary"
										display="block"
										sx={{ mt: 0.4, lineHeight: 1.4 }}
									>
										{c.subtitle}
									</Typography>
									{showQuickLinks && (
										<Stack
											direction="row"
											spacing={1}
											sx={{ mt: 1.25 }}
											flexWrap="wrap"
											useFlexGap
											onClick={(e) => e.stopPropagation()}
										>
											<Button
												size="small"
												variant={active ? 'contained' : 'outlined'}
												color={c.mode === 'internal' ? 'success' : 'primary'}
												component={Link}
												to={`/apps/jobwork/orders?mode=${c.mode}`}
												sx={{ textTransform: 'none', fontWeight: 600 }}
											>
												Open {c.title}
											</Button>
											{canCreate && (
												<Button
													size="small"
													variant="text"
													color={c.mode === 'internal' ? 'success' : 'primary'}
													component={Link}
													to={`/apps/jobwork/orders/new?mode=${c.mode}`}
													startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>}
													sx={{ textTransform: 'none', fontWeight: 600 }}
												>
													New {c.mode === 'internal' ? 'Internal' : 'External'}
												</Button>
											)}
										</Stack>
									)}
								</Box>
							</Stack>
						</Paper>
					);
				})}
			</div>
		</Box>
	);
}
