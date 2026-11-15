import { useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { SendPOEmailPayload } from '../types';


export function useSendPOEmail() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: SendPOEmailPayload) => purchasesApi.sendPOEmail(data),

		onSuccess: () => {
			// Invalidate related queries to refresh data
			queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
			// queryClient.invalidateQueries({ queryKey: ['purchase-orders-detail'] });
		}
	});
}
