import { useState } from 'react';
import {
	Box,
	Button,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

interface FilterPreset<T> {
	name: string;
	filters: T;
}

interface FilterPresetsProps<T> {
	presets: FilterPreset<T>[];
	onLoad: (filters: T) => void;
	onSave: (name: string) => void;
	onDelete: (name: string) => void;
}

export default function FilterPresets<T>({ presets, onLoad, onSave, onDelete }: FilterPresetsProps<T>) {
	const [saveOpen, setSaveOpen] = useState(false);
	const [name, setName] = useState('');

	function handleSave() {
		const trimmed = name.trim();
		if (!trimmed) return;
		onSave(trimmed);
		setName('');
		setSaveOpen(false);
	}

	return (
		<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
			{presets.map((p) => (
				<Chip
					key={p.name}
					label={p.name}
					size="small"
					variant="outlined"
					onClick={() => onLoad(p.filters)}
					onDelete={() => onDelete(p.name)}
					sx={{ cursor: 'pointer' }}
				/>
			))}
			<Tooltip title="Save current filters as preset">
				<IconButton size="small" onClick={() => setSaveOpen(true)}>
					<FuseSvgIcon size={16}>lucide:bookmark-plus</FuseSvgIcon>
				</IconButton>
			</Tooltip>

			<Dialog open={saveOpen} onClose={() => setSaveOpen(false)} maxWidth="xs" fullWidth>
				<DialogTitle>Save Filter Preset</DialogTitle>
				<DialogContent>
					<TextField
						autoFocus
						fullWidth
						size="small"
						label="Preset name"
						value={name}
						onChange={(e) => setName(e.target.value)}
						onKeyDown={(e) => e.key === 'Enter' && handleSave()}
						sx={{ mt: 1 }}
					/>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setSaveOpen(false)}>Cancel</Button>
					<Button variant="contained" onClick={handleSave} disabled={!name.trim()}>
						Save
					</Button>
				</DialogActions>
			</Dialog>
		</Box>
	);
}
