/* eslint-disable react-hooks/exhaustive-deps */
import { useMemo } from 'react';
import FuseUtils from '@fuse/utils/FuseUtils';
import useUser from '@auth/useUser';

export function usePermission() {
	const { data: user } = useUser();

	const userRole = user?.auth_role || [];
	const userPermissions = user?.permissions || {};

	const hasPermission = useMemo(() => {
		return (requiredAuth: string[] | undefined) => {
			// if no auth defined → allow
			if (!requiredAuth || requiredAuth.length === 0) return true;

			return FuseUtils.hasPermission(requiredAuth, userRole, userPermissions);
		};
	}, [userRole, userPermissions]);

	return {
		hasPermission,
		userRole,
		userPermissions
	};
}
