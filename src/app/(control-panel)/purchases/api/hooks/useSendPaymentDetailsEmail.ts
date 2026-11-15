import { useMutation } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function useSendPaymentDetailsEmail() {
	return useMutation({
		mutationFn: ({ paymentId, emails }: { paymentId: number; emails: string[] }) =>
			purchasesApi.sendPaymentDetailsEmail(paymentId, emails)
	});
}
