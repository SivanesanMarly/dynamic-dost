// src/app/(control-panel)/jobwork/api/hooks/useJobWork.ts

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { crudApi, DateFilterParams } from '../services/jobworkApi';
import { ItemRollSpec, JobWorkCategory, JobWorker, JobWorkerRate, JobWorkType } from '../types';

function makeHooks<T extends { id?: number }>(resource: string) {
	const api = crudApi<T>(resource);
	const key = ['jobwork', resource];

	const useList = (params?: DateFilterParams) =>
		useQuery<T[]>({
			queryKey: params && (params.date_from || params.date_to) ? [...key, params] : key,
			queryFn: () => api.list(params),
			// Master data must be refreshed after a user changes the active company.
			refetchOnMount: 'always'
		});

	const useSave = () => {
		const qc = useQueryClient();
		return useMutation({
			mutationFn: (data: T) => (data.id ? api.update(data) : api.create(data)),
			onSuccess: () => qc.invalidateQueries({ queryKey: ['jobwork'] })
		});
	};

	const useRemove = () => {
		const qc = useQueryClient();
		return useMutation({
			mutationFn: api.remove,
			onSuccess: () => qc.invalidateQueries({ queryKey: ['jobwork'] })
		});
	};

	return { useList, useSave, useRemove };
}

const categories = makeHooks<JobWorkCategory>('categories');
const types = makeHooks<JobWorkType>('types');
const workers = makeHooks<JobWorker>('workers');
const rates = makeHooks<JobWorkerRate>('rates');
const rollSpecs = makeHooks<ItemRollSpec>('roll-specs');

export const useJobWorkCategories = categories.useList;
export const useSaveJobWorkCategory = categories.useSave;
export const useRemoveJobWorkCategory = categories.useRemove;

export const useJobWorkTypes = types.useList;
export const useSaveJobWorkType = types.useSave;
export const useRemoveJobWorkType = types.useRemove;

export const useJobWorkers = workers.useList;
export const useSaveJobWorker = workers.useSave;
export const useRemoveJobWorker = workers.useRemove;

export const useJobWorkerRates = rates.useList;
export const useSaveJobWorkerRate = rates.useSave;
export const useRemoveJobWorkerRate = rates.useRemove;

export const useItemRollSpecs = rollSpecs.useList;
export const useSaveItemRollSpec = rollSpecs.useSave;
export const useRemoveItemRollSpec = rollSpecs.useRemove;
