import { usePermission } from '@/hooks/usePermission';
import { createContext, useContext } from 'react';

const PermissionContext = createContext(null);

export function PermissionProvider({ children }) {
	const permission = usePermission();

	return <PermissionContext.Provider value={permission}>{children}</PermissionContext.Provider>;
}

export function useAppPermission() {
	return useContext(PermissionContext);
}
