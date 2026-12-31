// src/app/(control-panel)/products/components/forms/UomForm.tsx
import { useMemo } from 'react';
import {
	Alert,
	Box,
	Chip,
	FormLabel,
	MenuItem,
	Paper,
	Stack,
	Switch,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	TextField,
	Typography
} from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { useParams } from 'react-router';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.uoms;

type UomConversionRule = {
	targetCode: string;
	targetName: string;
	factor: string;
	formula: string;
};

type StandardUomMeta = {
	code: string;
	name: string;
	family: 'Weight' | 'Length' | 'Count / Packing' | 'Roll / Fabric' | 'Volume';
	isWeightBased: boolean;
	baseRule: string;
	conversions: UomConversionRule[];
};

export const STANDARD_UOM_CATALOG: StandardUomMeta[] = [
	{
		code: 'KG',
		name: 'Kilogram',
		family: 'Weight',
		isWeightBased: true,
		baseRule: 'Standard weight base unit (1 KG = 1,000 G)',
		conversions: [
			{ targetCode: 'G', targetName: 'Gram', factor: '1000', formula: '1 KG = 1,000 G' },
			{ targetCode: 'MG', targetName: 'Milligram', factor: '1000000', formula: '1 KG = 1,000,000 MG' },
			{ targetCode: 'TON', targetName: 'Metric Ton', factor: '0.001', formula: '1,000 KG = 1 TON' },
			{ targetCode: 'LB', targetName: 'Pound', factor: '2.20462', formula: '1 KG = 2.2046 LB' }
		]
	},
	{
		code: 'G',
		name: 'Gram',
		family: 'Weight',
		isWeightBased: true,
		baseRule: 'Fine weight unit used in BOM & slider/tape weights',
		conversions: [
			{ targetCode: 'KG', targetName: 'Kilogram', factor: '0.001', formula: '1,000 G = 1 KG' },
			{ targetCode: 'MG', targetName: 'Milligram', factor: '1000', formula: '1 G = 1,000 MG' },
			{ targetCode: 'OZ', targetName: 'Ounce', factor: '0.03527', formula: '1 G = 0.0353 OZ' }
		]
	},
	{
		code: 'TON',
		name: 'Metric Ton',
		family: 'Weight',
		isWeightBased: true,
		baseRule: 'Bulk raw material weight unit',
		conversions: [
			{ targetCode: 'KG', targetName: 'Kilogram', factor: '1000', formula: '1 TON = 1,000 KG' },
			{ targetCode: 'G', targetName: 'Gram', factor: '1000000', formula: '1 TON = 1,000,000 G' }
		]
	},
	{
		code: 'MTR',
		name: 'Meter',
		family: 'Length',
		isWeightBased: false,
		baseRule: 'Standard zipper chain / tape length base unit',
		conversions: [
			{ targetCode: 'CM', targetName: 'Centimeter', factor: '100', formula: '1 MTR = 100 CM' },
			{ targetCode: 'MM', targetName: 'Millimeter', factor: '1000', formula: '1 MTR = 1,000 MM' },
			{ targetCode: 'INCH', targetName: 'Inch', factor: '39.3701', formula: '1 MTR = 39.37 INCH' },
			{ targetCode: 'YD', targetName: 'Yard', factor: '1.09361', formula: '1 MTR = 1.0936 YD' },
			{ targetCode: 'FT', targetName: 'Foot', factor: '3.28084', formula: '1 MTR = 3.2808 FT' }
		]
	},
	{
		code: 'CM',
		name: 'Centimeter',
		family: 'Length',
		isWeightBased: false,
		baseRule: 'Cut-length unit for zippers & garments',
		conversions: [
			{ targetCode: 'MTR', targetName: 'Meter', factor: '0.01', formula: '100 CM = 1 MTR' },
			{ targetCode: 'MM', targetName: 'Millimeter', factor: '10', formula: '1 CM = 10 MM' },
			{ targetCode: 'INCH', targetName: 'Inch', factor: '0.3937', formula: '2.54 CM = 1 INCH' }
		]
	},
	{
		code: 'INCH',
		name: 'Inch',
		family: 'Length',
		isWeightBased: false,
		baseRule: 'Zipper cut-length unit (e.g. 26" Hoodie Zipper)',
		conversions: [
			{ targetCode: 'CM', targetName: 'Centimeter', factor: '2.54', formula: '1 INCH = 2.54 CM' },
			{ targetCode: 'MTR', targetName: 'Meter', factor: '0.0254', formula: '39.37 INCH = 1 MTR' },
			{ targetCode: 'FT', targetName: 'Foot', factor: '0.08333', formula: '12 INCH = 1 FT' },
			{ targetCode: 'YD', targetName: 'Yard', factor: '0.02778', formula: '36 INCH = 1 YD' }
		]
	},
	{
		code: 'YD',
		name: 'Yard',
		family: 'Length',
		isWeightBased: false,
		baseRule: 'Fabric & roll chain length unit',
		conversions: [
			{ targetCode: 'MTR', targetName: 'Meter', factor: '0.9144', formula: '1 YD = 0.9144 MTR' },
			{ targetCode: 'INCH', targetName: 'Inch', factor: '36', formula: '1 YD = 36 INCH' },
			{ targetCode: 'FT', targetName: 'Foot', factor: '3', formula: '1 YD = 3 FT' }
		]
	},
	{
		code: 'ROLL',
		name: 'Roll',
		family: 'Roll / Fabric',
		isWeightBased: false,
		baseRule: 'Custom roll length — user enters exact meters/yards per roll in BOM',
		conversions: [
			{ targetCode: 'MTR', targetName: 'Meter', factor: 'Custom', formula: '1 ROLL = User-defined MTR (set in BOM)' },
			{ targetCode: 'YD', targetName: 'Yard', factor: 'Custom', formula: '1 ROLL = User-defined YD' },
			{ targetCode: 'INCH', targetName: 'Inch', factor: 'Custom', formula: '1 ROLL = (Roll MTR × 39.37) INCH' },
			{ targetCode: 'PCS', targetName: 'Pieces', factor: 'Custom', formula: '1 ROLL = Roll Length ÷ Zipper Cut Length' }
		]
	},
	{
		code: 'PCS',
		name: 'Pieces',
		family: 'Count / Packing',
		isWeightBased: false,
		baseRule: 'Standard discrete count base unit',
		conversions: [
			{ targetCode: 'DOZ', targetName: 'Dozen', factor: '0.08333', formula: '12 PCS = 1 DOZ' },
			{ targetCode: 'GRS', targetName: 'Gross', factor: '0.00694', formula: '144 PCS = 1 GRS' },
			{ targetCode: 'PKT', targetName: 'Packet', factor: 'Custom', formula: 'Pack size set per product' },
			{ targetCode: 'BOX', targetName: 'Box', factor: 'Custom', formula: 'Box qty set per product' }
		]
	},
	{
		code: 'DOZ',
		name: 'Dozen',
		family: 'Count / Packing',
		isWeightBased: false,
		baseRule: 'Count pack of 12 pieces',
		conversions: [
			{ targetCode: 'PCS', targetName: 'Pieces', factor: '12', formula: '1 DOZ = 12 PCS' },
			{ targetCode: 'GRS', targetName: 'Gross', factor: '0.08333', formula: '12 DOZ = 1 GRS' }
		]
	},
	{
		code: 'GRS',
		name: 'Gross',
		family: 'Count / Packing',
		isWeightBased: false,
		baseRule: 'Standard zipper industry pack of 144 pieces (12 dozen)',
		conversions: [
			{ targetCode: 'PCS', targetName: 'Pieces', factor: '144', formula: '1 GRS = 144 PCS' },
			{ targetCode: 'DOZ', targetName: 'Dozen', factor: '12', formula: '1 GRS = 12 DOZ' }
		]
	},
	{
		code: 'BOX',
		name: 'Box',
		family: 'Count / Packing',
		isWeightBased: false,
		baseRule: 'Packing carton / dispatch box',
		conversions: [
			{ targetCode: 'PCS', targetName: 'Pieces', factor: 'Custom', formula: '1 BOX = Configured PCS per box' },
			{ targetCode: 'DOZ', targetName: 'Dozen', factor: 'Custom', formula: '1 BOX = Configured DOZ per box' },
			{ targetCode: 'PKT', targetName: 'Packet', factor: 'Custom', formula: '1 BOX = Configured PKT per box' }
		]
	},
	{
		code: 'PKT',
		name: 'Packet',
		family: 'Count / Packing',
		isWeightBased: false,
		baseRule: 'Inner packing pouch / packet',
		conversions: [
			{ targetCode: 'PCS', targetName: 'Pieces', factor: 'Custom', formula: '1 PKT = Configured PCS per packet' },
			{ targetCode: 'BOX', targetName: 'Box', factor: 'Custom', formula: 'Multiple PKTs packed per BOX' }
		]
	},
	{
		code: 'LTR',
		name: 'Litre',
		family: 'Volume',
		isWeightBased: false,
		baseRule: 'Liquid / dye / chemical volume unit',
		conversions: [
			{ targetCode: 'ML', targetName: 'Millilitre', factor: '1000', formula: '1 LTR = 1,000 ML' }
		]
	},
	{
		code: 'ML',
		name: 'Millilitre',
		family: 'Volume',
		isWeightBased: false,
		baseRule: 'Fine liquid / dye chemical unit',
		conversions: [
			{ targetCode: 'LTR', targetName: 'Litre', factor: '0.001', formula: '1,000 ML = 1 LTR' }
		]
	}
];

export function findStandardUomMeta(code?: string | null): StandardUomMeta | null {
	const norm = (code || '').trim().toUpperCase();
	if (!norm) return null;
	if (norm === 'GM' || norm === 'GRAM' || norm === 'GRAMS') return STANDARD_UOM_CATALOG.find((u) => u.code === 'G') ?? null;
	if (norm === 'KGS' || norm === 'KILOGRAM') return STANDARD_UOM_CATALOG.find((u) => u.code === 'KG') ?? null;
	if (norm === 'M' || norm === 'METER' || norm === 'METERS' || norm === 'METRE') return STANDARD_UOM_CATALOG.find((u) => u.code === 'MTR') ?? null;
	if (norm === 'IN' || norm === 'INCHES') return STANDARD_UOM_CATALOG.find((u) => u.code === 'INCH') ?? null;
	if (norm === 'PC' || norm === 'PIECE' || norm === 'PIECES' || norm === 'NOS') return STANDARD_UOM_CATALOG.find((u) => u.code === 'PCS') ?? null;
	if (norm === 'ROLLS') return STANDARD_UOM_CATALOG.find((u) => u.code === 'ROLL') ?? null;
	if (norm === 'GROSS') return STANDARD_UOM_CATALOG.find((u) => u.code === 'GRS') ?? null;
	if (norm === 'DOZEN') return STANDARD_UOM_CATALOG.find((u) => u.code === 'DOZ') ?? null;
	return STANDARD_UOM_CATALOG.find((u) => u.code === norm) ?? null;
}

function UomForm() {
	const { uomId } = useParams() as { uomId: string };
	const { control, watch, setValue } = useFormContext();
	const isNew = uomId === 'new';

	const watchedCode = watch('code');
	const matchedMeta = useMemo(() => findStandardUomMeta(watchedCode), [watchedCode]);

	const handleSelectStandardUnit = (code: string) => {
		const meta = findStandardUomMeta(code);
		if (!meta) return;
		if (isNew) {
			setValue('code', meta.code, { shouldDirty: true, shouldValidate: true });
		}
		setValue('name', meta.name, { shouldDirty: true, shouldValidate: true });
		setValue('is_weight_based', meta.isWeightBased, { shouldDirty: true });
	};

	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
			<div className="flex min-w-0 flex-col gap-5">
				<FormSectionCard
					accent={accent}
					icon="lucide:ruler"
					title="Unit details"
					subtitle="Select a standard unit or enter a custom code — valid conversions populate automatically"
				>
					{isNew && (
						<Box sx={{ mb: 2.5 }}>
							<TextField
								select
								fullWidth
								size="small"
								label="Quick Pick Standard Unit (auto-fills Name, Type & Conversions)"
								value={matchedMeta?.code ?? ''}
								onChange={(e) => handleSelectStandardUnit(e.target.value)}
								sx={inputSx}
							>
								<MenuItem value="">
									<em>— Choose a standard unit or type manually below —</em>
								</MenuItem>
								{STANDARD_UOM_CATALOG.map((u) => (
									<MenuItem
										key={u.code}
										value={u.code}
									>
										{u.code} — {u.name} ({u.family})
									</MenuItem>
								))}
							</TextField>
						</Box>
					)}

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="code"
							control={control}
							rules={{ required: 'Code is required' }}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									onChange={(e) => {
										const upper = e.target.value.toUpperCase();
										field.onChange(upper);
										if (isNew) {
											const auto = findStandardUomMeta(upper);
											if (auto) {
												setValue('name', auto.name, { shouldDirty: true });
												setValue('is_weight_based', auto.isWeightBased, { shouldDirty: true });
											}
										}
									}}
									label="Code"
									required
									fullWidth
									disabled={!isNew}
									error={!!fieldState.error}
									helperText={fieldState.error?.message ?? 'Short code, e.g. KG, PCS, MTR, ROLL, GRS'}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="name"
							control={control}
							rules={{ required: 'Name is required' }}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Name"
									required
									autoFocus
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message ?? 'e.g. Kilogram, Pieces, Meter, Roll'}
									sx={inputSx}
								/>
							)}
						/>
					</div>
				</FormSectionCard>

				{/* Auto-Populated Valid Target Units & Conversion Rules */}
				<FormSectionCard
					accent={accent}
					icon="lucide:arrow-left-right"
					title="Automatic Unit Conversions"
					subtitle={
						matchedMeta
							? `${matchedMeta.family} family — valid target units & standard factors for ${matchedMeta.code}`
							: 'Enter or select a unit code above to preview valid target units and conversion factors'
					}
				>
					{matchedMeta ? (
						<Stack spacing={2}>
							<Stack
								direction="row"
								spacing={1}
								alignItems="center"
								flexWrap="wrap"
								useFlexGap
							>
								<Chip
									size="small"
									color="primary"
									label={`Family: ${matchedMeta.family}`}
									sx={{ fontWeight: 700 }}
								/>
								<Chip
									size="small"
									color={matchedMeta.isWeightBased ? 'warning' : 'info'}
									variant="outlined"
									label={matchedMeta.isWeightBased ? 'Weight-Based Unit' : 'Count / Length / Volume Unit'}
									sx={{ fontWeight: 600 }}
								/>
								<Typography
									variant="caption"
									color="text.secondary"
								>
									{matchedMeta.baseRule}
								</Typography>
							</Stack>

							<TableContainer
								component={Paper}
								variant="outlined"
								sx={{ borderRadius: 2 }}
							>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Target Unit</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Factor</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Conversion Rule</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{matchedMeta.conversions.map((c) => (
											<TableRow
												key={c.targetCode}
												hover
											>
												<TableCell>
													<Stack
														direction="row"
														spacing={1}
														alignItems="center"
													>
														<Chip
															size="small"
															label={c.targetCode}
															variant="outlined"
															sx={{ fontWeight: 700, height: 22 }}
														/>
														<Typography variant="body2">{c.targetName}</Typography>
													</Stack>
												</TableCell>
												<TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
													{c.factor}
												</TableCell>
												<TableCell>
													<Typography
														variant="body2"
														color="text.secondary"
													>
														{c.formula}
													</Typography>
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</TableContainer>
						</Stack>
					) : (
						<Alert severity="info">
							Select a standard unit (e.g. <b>KG</b>, <b>G</b>, <b>MTR</b>, <b>INCH</b>, <b>ROLL</b>,{' '}
							<b>PCS</b>, <b>DOZ</b>, <b>GRS</b>, <b>BOX</b>) to automatically display its valid target
							units and conversion factors.
						</Alert>
					)}
				</FormSectionCard>
			</div>

			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				<FormSectionCard
					accent={accent}
					icon="lucide:scale"
					title="Weight based"
					subtitle="Auto-detected from unit family (editable)"
				>
					<Controller
						name="is_weight_based"
						control={control}
						defaultValue={false}
						render={({ field }) => (
							<div className="flex items-center justify-between gap-2">
								<div>
									<FormLabel component="div">Weight based</FormLabel>
									<div className="text-xs text-slate-500">
										{field.value ? 'Yes — stock tracked by weight' : 'No — stock tracked by count / length'}
									</div>
								</div>
								<Switch
									checked={!!field.value}
									onChange={(e) => field.onChange(e.target.checked)}
									inputProps={{ 'aria-label': 'Weight based' }}
								/>
							</div>
						)}
					/>
				</FormSectionCard>
			</div>
		</div>
	);
}

export default UomForm;