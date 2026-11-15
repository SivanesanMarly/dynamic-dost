import { useQuery } from '@tanstack/react-query';
import { DebitNoteMinimal } from '../types';
import { purchasesApi } from '../services/purchasesApi';

export function useAvailableDebitNotes(supplierId?: number) {
	return useQuery<DebitNoteMinimal[]>({
		queryKey: ['available-debit-notes', supplierId],
		queryFn: () => purchasesApi.getAvailableDebitNotes(supplierId!),
		enabled: !!supplierId,
	});
}
