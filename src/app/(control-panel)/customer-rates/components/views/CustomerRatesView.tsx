'use client';

import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import CustomerRatesHeader from '../ui/CustomerRatesHeader';
import CustomerRatesTable from '../ui/CustomerRatesTable';

const Root = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex', flexDirection: 'column', minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

function CustomerRatesView() {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	return (
		<Root
			header={<CustomerRatesHeader />}
			content={<CustomerRatesTable />}
			scroll={isPhone ? 'page' : 'content'}
		/>
	);
}

export default CustomerRatesView;