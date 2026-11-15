import { ReactNode } from 'react';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';

type ListCardProps = {
	search: string;
	onSearch: (value: string) => void;
	placeholder: string;
	total?: number;
	noun?: string; // 'items' | 'units' ...
	children: ReactNode;
	accent?: string;
};

/** Card wrapper for list tables: search bar + result count on top, table fills the rest. */
function ListCard({
	search,
	onSearch,
	placeholder,
	total,
	noun = 'records',
	children,
	accent = '#2563eb'
}: ListCardProps) {
	return (
		<Paper
			className="flex h-full w-full flex-auto flex-col overflow-hidden"
			elevation={0}
			sx={{
				border: 1,
				borderColor: 'divider',
				borderRadius: 3,
				boxShadow: 'none',
				bgcolor: 'background.paper'
			}}
		>
			<div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:px-5">
				<div className="flex min-w-0 flex-1 items-center gap-3">
					<span className="hidden shrink-0 text-sm font-bold sm:block">All {noun}</span>
					<TextField
						size="small"
						placeholder={placeholder}
						value={search}
						onChange={(e) => onSearch(e.target.value)}
						className="w-full sm:w-80"
						sx={{
							'& .MuiOutlinedInput-root': {
								borderRadius: 2.5,
								bgcolor: 'action.hover',
								'& fieldset': { borderColor: 'transparent' },
								'&:hover fieldset': { borderColor: 'divider' },
								'&.Mui-focused fieldset': {
									borderColor: accent,
									borderWidth: 1.5
								}
							}
						}}
						slotProps={{
							input: {
								startAdornment: (
									<InputAdornment position="start">
										<FuseSvgIcon
											size={18}
											className="text-slate-400"
										>
											lucide:search
										</FuseSvgIcon>
									</InputAdornment>
								)
							}
						}}
					/>
				</div>
				<div className="ml-auto flex items-center gap-2">
					{typeof total === 'number' && (
						<Chip
							label={`${total.toLocaleString('en-IN')} total`}
							size="small"
							sx={{
								height: 26,
								fontSize: 12,
								fontWeight: 700,
								borderRadius: 1.5,
								color: accent,
								bgcolor: `${accent}18`
							}}
						/>
					)}
					{search && (
						<IconButton
							size="small"
							aria-label="Clear search"
							onClick={() => onSearch('')}
							sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5 }}
						>
							<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>
						</IconButton>
					)}
				</div>
			</div>
			<div className="flex min-h-0 flex-auto flex-col overflow-hidden">{children}</div>
		</Paper>
	);
}

export default ListCard;
