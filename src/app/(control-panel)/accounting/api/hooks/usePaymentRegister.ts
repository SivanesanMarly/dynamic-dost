import { useQuery } from '@tanstack/react-query';
import { purchasesApi } from '@/app/(control-panel)/purchases/api/services/purchasesApi';
import { PurchasePayment } from '@/app/(control-panel)/purchases/api/types';

export interface PaymentRegisterFilters {
	supplier?: number;
	date_from?: string;
	date_to?: string;
	bill_no?: string;
	page?: number;
	page_size?: number;
}

export const usePaymentRegister = (filters: PaymentRegisterFilters) => {
	return useQuery<{ results: PurchasePayment[]; count: number }>({
		queryKey: ['payment-register', filters],
		queryFn: () => purchasesApi.getPurchasePaymentsList(filters),
	});
};
