'use client';

import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import ProformaInvoicesHeader from '../ui/ProformaInvoicesHeader';
import ProformaInvoicesTable from '../ui/ProformaInvoicesTable';

const Root = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex', flexDirection: 'column', minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

function ProformaInvoicesView() {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	return <Root header={<ProformaInvoicesHeader />} content={<ProformaInvoicesTable />} scroll={isPhone ? 'page' : 'content'} />;
}

export default ProformaInvoicesView;