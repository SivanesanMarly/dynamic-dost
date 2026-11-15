// src/components/admin/AdminPageCarded.tsx
// FusePageCarded with the layout overrides the admin list pages need:
//  - the content container uses the full width (no centred max-width => no big side gutters)
//  - the content area is a flex column that can shrink, so the list card + table can size to the
//    remaining height and only the table scrolls
import { styled } from '@mui/material/styles';
import FusePageCarded from '@fuse/core/FusePageCarded';

const AdminPageCarded = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

export default AdminPageCarded;
