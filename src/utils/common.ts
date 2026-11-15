const getStateCode = (gstin?: string) => gstin?.slice(0, 2);

export function getGSTType(companyGST: string, supplierGST: string) {
	return companyGST.slice(0, 2) === supplierGST.slice(0, 2) ? 'intra' : 'inter';
};
