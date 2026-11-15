import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { DeliveryScheduleSummary } from '../types';

export function usePendingDeliverySchedules() {
	return useQuery<DeliveryScheduleSummary[]>({
		queryKey: ['pending-delivery-schedules'],
		queryFn: () => purchasesApi.getPendingDeliverySchedules(),
	});
}
