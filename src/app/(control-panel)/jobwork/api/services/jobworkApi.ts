import { api } from '@/utils/api';
import { JobWorkSetupResult, JobWorkStatus } from '../types';

export type DateFilterParams = { date_from?: string; date_to?: string };

/** Builds the 5 standard calls (list / create / update / delete) for one resource. */
export function crudApi<T extends { id?: number }>(resource: string) {
	return {
		list: async (params?: DateFilterParams): Promise<T[]> => {
			// DRF normally returns { results }, but accepting a plain array keeps
			// master selectors working with deployments that disable pagination.
			const searchParams: Record<string, string> = { page_size: '10000' };
			if (params?.date_from) searchParams.date_from = params.date_from;
			if (params?.date_to) searchParams.date_to = params.date_to;
			const res = await api.get(`jobwork/${resource}/`, { searchParams }).json<{ results?: T[] } | T[]>();
			return Array.isArray(res) ? res : res.results ?? [];
		},
		get: (id: number): Promise<T> => api.get(`jobwork/${resource}/${id}/`).json(),
		create: (data: T): Promise<T> => api.post(`jobwork/${resource}/`, { json: data }).json(),
		update: (data: T): Promise<T> => api.put(`jobwork/${resource}/${data.id}/`, { json: data }).json(),
		remove: async (id: number): Promise<void> => {
			await api.delete(`jobwork/${resource}/${id}/`);
		}
	};
}

/** Turns a ky HTTP error into one readable line for a snackbar. */
export async function getErrorMessage(error: unknown): Promise<string> {
	const err = error as { response?: Response; message?: string };

	if (err?.response) {
		try {
			const data = await err.response.clone().json();

			if (typeof data === 'string') return data;

			if (Array.isArray(data)) return data.join(', ');

			if (data?.detail) return String(data.detail);

			return Object.entries(data)
				.map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : String(msgs)}`)
				.join(' | ');
		} catch {
			/* fall through */
		}
	}

	return err?.message || 'Something went wrong';
}

export const jobworkSetupApi = {
	status: (): Promise<JobWorkStatus> => api.get('jobwork/status/').json(),
	runSetup: (): Promise<JobWorkSetupResult> => api.post('jobwork/setup/', { json: {} }).json()
};
