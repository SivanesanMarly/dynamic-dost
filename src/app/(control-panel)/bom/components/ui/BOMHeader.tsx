'use client';

import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import { useFormContext } from 'react-hook-form';
import useParams from '@fuse/hooks/useParams';
import _ from 'lodash';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import useNavigate from '@fuse/hooks/useNavigate';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';

import { BOM, BOMCreatePayload, BOMUpdatePayload, BOMItemWrite } from '../../api/types';
import { DRFError, setDRFErrors } from '@/utils/drfErrors';
import { useCreateBOM, useNextBOMCode, useUpdateBOM } from '../../api/hooks/useBOMs';

function BOMHeader() {
	const routeParams = useParams<{ bomId: string }>();
	const { bomId } = routeParams;
	const isNew = bomId === 'new';

	const { mutate: createBOM, isPending: isCreating } = useCreateBOM();
	const { mutate: saveBOM, isPending: isSaving } = useUpdateBOM();
	const { data: nextCodeData } = useNextBOMCode(isNew);

	const methods = useFormContext<BOM>();
	const { formState, watch, getValues, setError } = methods;
	const { dirtyFields } = formState;
	const navigate = useNavigate();

	const { bom_code, item_name } = watch();

	function buildLinesPayload(items: BOM['bom_items']): BOMItemWrite[] {
		return (items || []).map((line): BOMItemWrite => {
			const inp = Number(line.input_qty ?? 0);
			const out = Number(line.output_pieces ?? 0);
			const waste = Number(line.wastage_percent ?? 0);
			if (inp > 0 && out > 0) {
				const perPiece = ((inp / out) * (1 + waste / 100)).toFixed(6);
				return {
					raw_material_id: line.raw_material,
					supplier_id: line.supplier ?? null,
					input_qty: inp,
					output_pieces: out,
					wastage_percent: waste,
					weight_grams: perPiece,
					uom: line.uom || 'PCS',
					remarks: line.remarks || ''
				};
			}
			return {
				raw_material_id: line.raw_material,
				supplier_id: line.supplier ?? null,
				weight_grams: line.weight_grams,
				uom: line.uom || 'PCS',
				remarks: line.remarks || ''
			};
		});
	}

	function handleCreate() {
		const data = getValues();
		if (!data.item) {
			enqueueSnackbar('Select a Finished Item first', { variant: 'warning' });
			return;
		}
		if (!data.bom_items?.length) {
			enqueueSnackbar('Add at least one raw material line', { variant: 'warning' });
			return;
		}
		const payload: BOMCreatePayload = {
			item_id: data.item,
			item_variant_id: data.item_variant || null,
			supplier_id: data.supplier || null,
			customer_ids: data.customers || [],
			bom_items: buildLinesPayload(data.bom_items),
			remarks: data.remarks || ''
		};

		createBOM(payload, {
			onSuccess: (response) => {
				enqueueSnackbar('BOM created with exact yield calculation', { variant: 'success' });
				navigate(`/apps/bom/boms/${response.id}`);
			},
			onError: async (error: HTTPError) => {
				const errData = (await error.response.json()) as DRFError;
				setDRFErrors(errData, setError);
				enqueueSnackbar('Failed to create BOM — check required fields', { variant: 'error' });
			}
		});
	}

	function handleSave() {
		const data = getValues();
		const payload: BOMUpdatePayload = {
			item_variant_id: data.item_variant ?? null,
			supplier_id: data.supplier ?? null,
			customer_ids: data.customers || [],
			bom_items: buildLinesPayload(data.bom_items),
			remarks: data.remarks || ''
		};

		saveBOM(
			{ id: Number(bomId), data: payload },
			{
				onSuccess: () => enqueueSnackbar('BOM saved with exact yield calculation', { variant: 'success' }),
				onError: async (error: HTTPError) => {
					const errData = (await error.response.json()) as DRFError;
					setDRFErrors(errData, setError);
					enqueueSnackbar('Failed to save BOM — check required fields', { variant: 'error' });
				}
			}
		);
	}

	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />

			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<div className="flex flex-auto items-center gap-2">
					<motion.div
						className="flex min-w-0 flex-col"
						initial={{ x: -20 }}
						animate={{ x: 0, transition: { delay: 0.3 } }}
					>
						<Typography className="truncate text-lg font-semibold sm:text-2xl">
							{isNew ? 'New BOM' : bom_code || 'BOM'}
						</Typography>
						{isNew && nextCodeData?.bom_code && (
							<Chip
								label={`Next ID: ${nextCodeData.bom_code}`}
								size="small"
								color="error"
							/>
						)}
						{!isNew && item_name && (
							<Typography variant="subtitle2" fontWeight={700} color="text.secondary">
								{item_name}
							</Typography>
						)}
					</motion.div>
				</div>

				<motion.div
					className="flex w-full flex-1 justify-end gap-2"
					initial={{ opacity: 0, x: 20 }}
					animate={{ opacity: 1, x: 0, transition: { delay: 0.3 } }}
				>
					<Button
						variant="outlined"
						color="inherit"
						onClick={() => navigate('/apps/bom/boms')}
					>
						Cancel
					</Button>

					{isNew ? (
						<Button
							variant="contained"
							color="secondary"
							disabled={isCreating}
							onClick={handleCreate}
							startIcon={isCreating ? <CircularProgress size={16} color="inherit" /> : undefined}
						>
							{isCreating ? 'Creating...' : 'Create BOM'}
						</Button>
					) : (
						<Button
							variant="contained"
							color="secondary"
							disabled={_.isEmpty(dirtyFields) || isSaving}
							onClick={handleSave}
							startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : undefined}
						>
							{isSaving ? 'Saving...' : 'Save'}
						</Button>
					)}
				</motion.div>
			</div>
		</div>
	);
}

export default BOMHeader;
