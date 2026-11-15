import { useMutation } from '@tanstack/react-query';
import { purchasesApi } from '../services/purchasesApi';

export function useExportPurchaseInvoices() {
	return useMutation({
		mutationFn: purchasesApi.exportPurchaseInvoices,

		onSuccess: (blob) => {
			const url = window.URL.createObjectURL(blob);

			const link = document.createElement('a');
			link.href = url;
			link.download = 'purchase_export.xlsx'; // or .csv
			document.body.appendChild(link);
			link.click();
			link.remove();
		}
	});
}