import { useEffect, useMemo, useRef, useState } from 'react';
import {
	Dialog,
	DialogContent,
	InputAdornment,
	List,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	TextField,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate } from 'react-router';

interface Command {
	id: string;
	label: string;
	description?: string;
	icon: string;
	action: () => void;
	keywords?: string[];
}

interface CommandPaletteProps {
	open: boolean;
	onClose: () => void;
}

export function useCommandPalette() {
	const [open, setOpen] = useState(false);

	useEffect(() => {
		function onKeyDown(e: KeyboardEvent) {
			if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
				e.preventDefault();
				setOpen((v) => !v);
			}
		}
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, []);

	return { open, setOpen };
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
	const navigate = useNavigate();
	const [query, setQuery] = useState('');
	const [activeIndex, setActiveIndex] = useState(0);
	const inputRef = useRef<HTMLInputElement>(null);

	const commands: Command[] = useMemo(
		() => [
			{
				id: 'new-po',
				label: 'New Purchase Order',
				description: 'Create a new PO',
				icon: 'lucide:file-plus',
				action: () => navigate('/apps/purchases/orders/new'),
				keywords: ['purchase', 'order', 'create', 'po']
			},
			{
				id: 'new-invoice',
				label: 'New Purchase Invoice',
				description: 'Create a new invoice',
				icon: 'lucide:receipt',
				action: () => navigate('/apps/purchases/invoices/new'),
				keywords: ['invoice', 'bill', 'create']
			},
			{
				id: 'purchase-orders',
				label: 'Purchase Orders',
				description: 'View all purchase orders',
				icon: 'lucide:shopping-cart',
				action: () => navigate('/apps/purchases/orders'),
				keywords: ['purchase', 'orders', 'po', 'list']
			},
			{
				id: 'purchase-invoices',
				label: 'Purchase Invoices',
				description: 'View all invoices',
				icon: 'lucide:file-text',
				action: () => navigate('/apps/purchases/invoices'),
				keywords: ['invoices', 'bills', 'list']
			},
			{
				id: 'grns',
				label: 'Goods Receipts',
				description: 'View all GRNs',
				icon: 'lucide:package',
				action: () => navigate('/apps/purchases/goods-receipt'),
				keywords: ['grn', 'goods', 'receipt', 'list']
			},
			{
				id: 'dashboard',
				label: 'Dashboard',
				description: 'Go to dashboard',
				icon: 'lucide:layout-dashboard',
				action: () => navigate('/'),
				keywords: ['home', 'dashboard', 'overview']
			},
			{
				id: 'stock-report',
				label: 'Stock Received vs Invoiced',
				description: 'View stock report',
				icon: 'lucide:bar-chart-2',
				action: () => navigate('/apps/purchases/reports/stock-received-invoiced'),
				keywords: ['stock', 'report', 'received', 'invoiced']
			}
		],
		[navigate]
	);

	const filtered = useMemo(() => {
		const q = query.toLowerCase().trim();
		if (!q) return commands;
		return commands.filter(
			(c) =>
				c.label.toLowerCase().includes(q) ||
				c.description?.toLowerCase().includes(q) ||
				c.keywords?.some((k) => k.includes(q))
		);
	}, [query, commands]);

	useEffect(() => {
		setActiveIndex(0);
	}, [filtered.length]);

	useEffect(() => {
		if (open) {
			setQuery('');
			setActiveIndex(0);
			setTimeout(() => inputRef.current?.focus(), 50);
		}
	}, [open]);

	function handleKeyDown(e: React.KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			setActiveIndex((i) => Math.max(i - 1, 0));
		} else if (e.key === 'Enter') {
			const cmd = filtered[activeIndex];
			if (cmd) {
				cmd.action();
				onClose();
			}
		} else if (e.key === 'Escape') {
			onClose();
		}
	}

	return (
		<Dialog
			open={open}
			onClose={onClose}
			maxWidth="sm"
			fullWidth
			PaperProps={{ sx: { mt: '10vh', alignSelf: 'flex-start', borderRadius: 2 } }}
		>
			<DialogContent sx={{ p: 0 }}>
				<TextField
					inputRef={inputRef}
					fullWidth
					placeholder="Search commands..."
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					onKeyDown={handleKeyDown}
					variant="outlined"
					InputProps={{
						startAdornment: (
							<InputAdornment position="start">
								<FuseSvgIcon size={18} color="action">lucide:search</FuseSvgIcon>
							</InputAdornment>
						),
						endAdornment: (
							<InputAdornment position="end">
								<Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'monospace' }}>
									ESC
								</Typography>
							</InputAdornment>
						),
						sx: { borderRadius: '8px 8px 0 0', px: 2 }
					}}
					sx={{ '& .MuiOutlinedInput-notchedOutline': { border: 'none' } }}
				/>
				<List dense sx={{ maxHeight: 360, overflow: 'auto', py: 0.5 }}>
					{filtered.length === 0 ? (
						<Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
							No commands found
						</Typography>
					) : (
						filtered.map((cmd, i) => (
							<ListItemButton
								key={cmd.id}
								selected={i === activeIndex}
								onClick={() => {
									cmd.action();
									onClose();
								}}
								onMouseEnter={() => setActiveIndex(i)}
								sx={{ mx: 0.5, borderRadius: 1 }}
							>
								<ListItemIcon sx={{ minWidth: 36 }}>
									<FuseSvgIcon size={18}>{cmd.icon}</FuseSvgIcon>
								</ListItemIcon>
								<ListItemText
									primary={cmd.label}
									secondary={cmd.description}
									primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
									secondaryTypographyProps={{ variant: 'caption' }}
								/>
							</ListItemButton>
						))
					)}
				</List>
				<Typography
					variant="caption"
					color="text.disabled"
					sx={{ display: 'block', px: 2, py: 1, borderTop: 1, borderColor: 'divider', textAlign: 'center' }}
				>
					↑↓ navigate &nbsp;·&nbsp; Enter select &nbsp;·&nbsp; Esc close
				</Typography>
			</DialogContent>
		</Dialog>
	);
}
