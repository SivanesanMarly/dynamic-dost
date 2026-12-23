import { ReactNode } from 'react';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import { Box } from '@mui/material';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { AdminPageHeader } from '@/components/admin/AdminUI';
import { jobworkAccent } from './accent';

const Root = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'auto' }
}));

type Props = { title: string; subtitle?: string; icon?: string; actions?: ReactNode; children: ReactNode };

/** Same page frame for every Job Work screen. */
function PageShell({ title, subtitle, icon = 'lucide:hammer', actions, children }: Props) {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));

	return (
		<Root
			header={
				<AdminPageHeader
					dense
					accent={jobworkAccent}
					icon={icon}
					title={title}
					subtitle={subtitle}
					actions={actions}
				/>
			}
			content={
				<Box sx={{ p: { xs: 1.5, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>{children}</Box>
			}
			scroll={isPhone ? 'page' : 'content'}
		/>
	);
}

export default PageShell;
