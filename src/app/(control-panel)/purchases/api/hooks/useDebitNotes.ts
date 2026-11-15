import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DebitNote, DebitNoteFilters } from '../types';
import { purchasesApi } from '../services/purchasesApi';

export const DEBIT_NOTES_QUERY_KEY = ['debit-notes'];

export function useDebitNotes(filters?: DebitNoteFilters) {
	return useQuery<{ results: DebitNote[]; count: number }>({
		queryKey: [...DEBIT_NOTES_QUERY_KEY, filters],
		queryFn: () => purchasesApi.getDebitNotesList(filters)
	});
}

export function useDebitNote(id: number) {
	return useQuery<DebitNote>({
		queryKey: [...DEBIT_NOTES_QUERY_KEY, id],
		queryFn: () => purchasesApi.getDebitNote(id),
		enabled: !!id
	});
}

export function useCreateDebitNote() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Omit<DebitNote, 'id'>) => purchasesApi.createDebitNote(data),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: DEBIT_NOTES_QUERY_KEY })
	});
}

export function useUpdateDebitNote() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: DebitNote) => purchasesApi.updateDebitNote(data),
		onSuccess: (updated) => {
			queryClient.invalidateQueries({ queryKey: DEBIT_NOTES_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: [...DEBIT_NOTES_QUERY_KEY, updated.id] });
		}
	});
}

export function useApproveDebitNote() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => purchasesApi.approveDebitNote(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: DEBIT_NOTES_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
			queryClient.invalidateQueries({ queryKey: ['approved-purchase-invoices'] });
		}
	});
}

export function useCancelDebitNote() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: number) => purchasesApi.cancelDebitNote(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: DEBIT_NOTES_QUERY_KEY });
			queryClient.invalidateQueries({ queryKey: ['supplier-outstanding-report'] });
		}
	});
}
