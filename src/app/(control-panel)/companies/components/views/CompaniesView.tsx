'use client';

import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import CompaniesHeader from '../ui/CompaniesHeader';
import CompaniesTable from '../ui/CompaniesTable';

const Root = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0
	},
	/* content area itself must not scroll: the table inside it does */
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

function CompaniesView() {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));

	return <Root header={<CompaniesHeader />} content={<CompaniesTable />} scroll={isPhone ? 'page' : 'content'} />;
}

export default CompaniesView;
