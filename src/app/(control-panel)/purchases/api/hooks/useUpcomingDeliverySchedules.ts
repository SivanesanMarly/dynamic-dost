import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';
import { DeliveryScheduleSummary } from '../types';

export function useUpcomingDeliverySchedules(days = 30) {
	return useQuery<DeliveryScheduleSummary[]>({
		queryKey: ['upcoming-delivery-schedules', days],
		queryFn: () => purchasesApi.getUpcomingDeliverySchedules(days),
	});
}
