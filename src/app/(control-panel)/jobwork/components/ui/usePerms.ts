import { useAppPermission } from '@/contexts/PermissionProvider';

/** Permission switches for the Job Work screens. The super admin gives these to roles/users. */
export function useJobWorkPerms() {
	const { hasPermission } = useAppPermission();
	const can = (code: string) => hasPermission(['admin', `perm:${code}`]) as boolean;
	const canViewClientDetails = hasPermission([
		'admin',
		'sales',
		'accounts',
		'perm:customers.view',
		'perm:accounts.view',
		'perm:accounts.payment.view'
	]) as boolean;

	return {
		masterCreate: can('jobwork.create'),
		masterEdit: can('jobwork.edit'),
		masterDelete: can('jobwork.delete'),
		createOrder: can('jobwork.order.create'),
		editOrder: can('jobwork.order.edit'),
		confirmStage: can('jobwork.stage.confirm'),
		manageReservation: can('jobwork.reservation.manage'),
		canViewClientDetails
	};
}
