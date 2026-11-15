import { useQuery } from '@tanstack/react-query';
import { PurchaseOrder, PurchaseOrderFilters, PurchaseOrdersResponse } from '../types';
import { purchasesApi } from '../services/purchasesApi';

export const PURCHASE_ORDERS_QUERY_KEY = ['purchase-orders'];

export function usePurchaseOrders(page: number, pageSize: number, filters?: PurchaseOrderFilters) {
	return useQuery<PurchaseOrdersResponse<PurchaseOrder[]>>({
		queryKey: [...PURCHASE_ORDERS_QUERY_KEY, page, pageSize, filters],
		queryFn: () => purchasesApi.getPurchaseOrdersList(page, pageSize, filters)
	});
}
