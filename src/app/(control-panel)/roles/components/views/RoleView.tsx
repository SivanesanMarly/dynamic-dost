'use client';

import { useEffect } from 'react';
import { useParams } from 'react-router';
import { useForm, FormProvider } from 'react-hook-form';
import { styled } from '@mui/material/styles';
import FusePageSimple from '@fuse/core/FusePageSimple';
import FuseLoading from '@fuse/core/FuseLoading';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import RoleForm from '../forms/RoleForm';
import RoleHeader from '../ui/RoleHeader';
import { useRole } from '../../api/hooks/useRole';
import { RoleFormValues } from '../../api/types';

const Root = styled(FusePageSimple)(() => ({
	'& .container': { maxWidth: '100%!important' }
}));

function RoleView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { roleId } = useParams<{ roleId: string }>();

	const methods = useForm<RoleFormValues>({
		mode: 'onChange',
		defaultValues: { name: '', display_name: '', description: '', is_active: true, permissions: [] }
	});

	const { reset } = methods;
	const { data: roleData, isLoading } = useRole(roleId);

	useEffect(() => {
		if (roleData) {
			reset({
				name: roleData.name,
				display_name: roleData.display_name ?? '',
				description: roleData.description ?? '',
				is_active: roleData.is_active,
				permissions: roleData.permissions || []
			});
		}
	}, [roleData, reset]);

	if (isLoading) return <FuseLoading />;

	return (
		<FormProvider {...methods}>
			<Root
				header={<RoleHeader />}
				scroll={isMobile ? 'page' : 'content'}
				content={
					<div className="p-4 sm:p-6">
						<RoleForm initialData={roleData} />
					</div>
				}
			/>
		</FormProvider>
	);
}

export default RoleView;
