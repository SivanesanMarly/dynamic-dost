import { ReactNode, useMemo, useState } from 'react';
import {
	Alert,
	Box,
	CircularProgress,
	IconButton,
	InputAdornment,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TablePagination,
	TableRow,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { GradientButton } from '@/components/admin/AdminUI';
import { jobworkAccent } from './accent';

export type MasterColumn<T> = {
	header: string;
	render: (row: T, index: number) => ReactNode;
	width?: number | string;
	align?: 'left' | 'right' | 'center';
};

type Props<T> = {
	rows: T[];
	columns: MasterColumn<T>[];
	isLoading?: boolean;
	/** Shown in red above the table when the list could not be loaded. */
	errorMessage?: string | null;
	searchPlaceholder?: string;
	/** Text used for the search box. Return everything searchable as one string. */
	searchText: (row: T) => string;
	addLabel: string;
	canCreate?: boolean;
	canEdit?: boolean;
	canDelete?: boolean;
	onAdd: () => void;
	onEdit: (row: T) => void;
	onDelete: (row: T) => void;
	/** Extra controls shown next to the search box (e.g. a filter). */
	toolbarExtra?: ReactNode;
};

function MasterTable<T extends { id?: number }>({
	rows,
	columns,
	isLoading,
	errorMessage,
	searchPlaceholder = 'Search…',
	searchText,
	addLabel,
	canCreate = true,
	canEdit = true,
	canDelete = true,
	onAdd,
	onEdit,
	onDelete,
	toolbarExtra
}: Props<T>) {
	const [search, setSearch] = useState('');
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(10);

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		return q ? rows.filter((r) => searchText(r).toLowerCase().includes(q)) : rows;
	}, [rows, search, searchText]);

	const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize);
	const showActions = canEdit || canDelete;

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField
					size="small"
					value={search}
					onChange={(e) => {
						setSearch(e.target.value);
						setPage(0);
					}}
					placeholder={searchPlaceholder}
					sx={{ minWidth: 260, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
					slotProps={{
						input: {
							startAdornment: (
								<InputAdornment position="start">
									<FuseSvgIcon size={16}>lucide:search</FuseSvgIcon>
								</InputAdornment>
							)
						}
					}}
				/>
				{toolbarExtra}
				<Box sx={{ flex: 1 }} />
				{canCreate && (
					<GradientButton
						accent={jobworkAccent}
						onClick={onAdd}
						startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					>
						{addLabel}
					</GradientButton>
				)}
			</Box>

			{errorMessage && <Alert severity="error">Could not load the list: {errorMessage}</Alert>}

			<Paper
				variant="outlined"
				sx={{ borderRadius: 3, overflow: 'hidden' }}
			>
				<TableContainer>
					<Table size="small">
						<TableHead>
							<TableRow>
								<TableCell
									sx={{ width: 56, fontWeight: 700 }}
									align="center"
								>
									#
								</TableCell>
								{columns.map((c) => (
									<TableCell
										key={c.header}
										align={c.align}
										sx={{ fontWeight: 700, width: c.width, whiteSpace: 'nowrap' }}
									>
										{c.header}
									</TableCell>
								))}
								{showActions && (
									<TableCell
										align="right"
										sx={{ fontWeight: 700, width: 110 }}
									>
										Actions
									</TableCell>
								)}
							</TableRow>
						</TableHead>
						<TableBody>
							{isLoading && (
								<TableRow>
									<TableCell
										colSpan={columns.length + 2}
										align="center"
										sx={{ py: 6 }}
									>
										<CircularProgress size={26} />
									</TableCell>
								</TableRow>
							)}

							{!isLoading && pageRows.length === 0 && (
								<TableRow>
									<TableCell
										colSpan={columns.length + 2}
										align="center"
										sx={{ py: 6 }}
									>
										<Typography color="text.secondary">No records found</Typography>
									</TableCell>
								</TableRow>
							)}

							{!isLoading &&
								pageRows.map((row, i) => (
									<TableRow
										key={row.id ?? i}
										hover
									>
										<TableCell align="center">
											<Typography
												variant="caption"
												color="text.secondary"
												fontWeight={600}
											>
												{page * pageSize + i + 1}
											</Typography>
										</TableCell>
										{columns.map((c) => (
											<TableCell
												key={c.header}
												align={c.align}
											>
												{c.render(row, i)}
											</TableCell>
										))}
										{showActions && (
											<TableCell
												align="right"
												sx={{ whiteSpace: 'nowrap' }}
											>
												{canEdit && (
													<Tooltip title="Edit">
														<IconButton
															size="small"
															onClick={() => onEdit(row)}
														>
															<FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon>
														</IconButton>
													</Tooltip>
												)}
												{canDelete && (
													<Tooltip title="Delete">
														<IconButton
															size="small"
															color="error"
															onClick={() => onDelete(row)}
														>
															<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
														</IconButton>
													</Tooltip>
												)}
											</TableCell>
										)}
									</TableRow>
								))}
						</TableBody>
					</Table>
				</TableContainer>
				<TablePagination
					component="div"
					count={filtered.length}
					page={page}
					onPageChange={(_, p) => setPage(p)}
					rowsPerPage={pageSize}
					onRowsPerPageChange={(e) => {
						setPageSize(Number(e.target.value));
						setPage(0);
					}}
					rowsPerPageOptions={[10, 25, 50, 100]}
				/>
			</Paper>
		</Box>
	);
}

export default MasterTable;
