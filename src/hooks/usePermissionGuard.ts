import { useAppPermission } from '@/contexts/PermissionProvider';

export const usePermissionGuard = () => useAppPermission();
