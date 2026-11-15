'use client';

import { useEffect } from 'react';
import { useParams } from 'react-router';
import { useForm, FormProvider } from 'react-hook-form';
import { styled } from '@mui/material/styles';
import FusePageSimple from '@fuse/core/FusePageSimple';
import FuseLoading from '@fuse/core/FuseLoading';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import CompanyForm from '../forms/CompanyForm';
import CompanyHeader from '../ui/CompanyHeader';
import { useCompany } from '../../api/hooks/useCompany';
import { CompanyFormValues } from '../../api/types';

const Root = styled(FusePageSimple)(() => ({
	'& .container': { maxWidth: '100%!important' }
}));

function CompanyView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { companyId } = useParams<{ companyId: string }>();

	const methods = useForm<CompanyFormValues>({
		mode: 'onChange',
		defaultValues: {
			name: '',
			company_prefix: '',
			gst_no: '',
			email: '',
			phone: '',
			email_purchase_order: '',
			email_proforma_invoice: '',
			email_sales_invoice: '',
			email_delivery: '',
			is_active: true,
			is_default: false,
			addresses: []
		}
	});

	const { reset } = methods;
	const { data: companyData, isLoading } = useCompany(companyId !== 'new' ? companyId : null);

	useEffect(() => {
		if (companyData) {
			reset({
				name: companyData.name,
				company_prefix: companyData.company_prefix,
				gst_no: companyData.gst_no ?? '',
				email: companyData.email ?? '',
				phone: companyData.phone ?? '',
				email_purchase_order: companyData.email_purchase_order ?? '',
				email_proforma_invoice: companyData.email_proforma_invoice ?? '',
				email_sales_invoice: companyData.email_sales_invoice ?? '',
				email_delivery: companyData.email_delivery ?? '',
				is_active: companyData.is_active,
				is_default: companyData.is_default,
				addresses: companyData.addresses || []
			});
		}
	}, [companyData, reset]);

	if (isLoading) return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<Root
				header={<CompanyHeader />}
				scroll={isMobile ? 'page' : 'content'}
				content={
					<div className="p-4 sm:p-6">
						<CompanyForm initialData={companyData} />
					</div>
				}
			/>
		</FormProvider>
	);
}

export default CompanyView;
