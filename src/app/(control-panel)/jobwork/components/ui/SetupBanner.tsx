import { Alert, Button } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import { useJobWorkStatus, useRunJobWorkSetup, useErrorMessage } from '../../api/hooks/useJobWorkSetup';
import { getErrorMessage } from '../../api/services/jobworkApi';

/**
 * Explains in plain words why Job Work may look empty or blocked:
 *  - the module is not set up yet (permissions / default categories)
 *  - the logged-in user does not have the "view" permission
 *  - the server could not be reached (e.g. migration not run)
 */
function SetupBanner() {
	const { data: status, error } = useJobWorkStatus();
	const run = useRunJobWorkSetup();
	const errorText = useErrorMessage(error);

	const runSetup = async () => {
		try {
			const r = await run.mutateAsync();
			enqueueSnackbar(
				`Setup done: ${r.permissions_created.length} permissions, ${r.categories_created.length} categories, ${r.admin_roles_updated} admin role(s) updated`,
				{ variant: 'success' }
			);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	if (error) {
		return (
			<Alert severity="error">
				Job Work could not be loaded from the server: {errorText}. If this is a new install, run{' '}
				<b>python manage.py migrate jobwork</b> on the backend.
			</Alert>
		);
	}

	if (!status) return null;

	const needsSetup = !status.permissions_ready || status.categories_count === 0;

	if (needsSetup) {
		return (
			<Alert
				severity="warning"
				action={
					status.is_admin ? (
						<Button
							color="inherit"
							size="small"
							disabled={run.isPending}
							onClick={runSetup}
						>
							{run.isPending ? 'Setting up…' : 'Run setup'}
						</Button>
					) : undefined
				}
			>
				Job Work is not set up yet
				{!status.permissions_ready && ' (permissions missing)'}
				{status.categories_count === 0 && ' (no process categories)'}.{' '}
				{status.is_admin
					? 'Press “Run setup” to create the permissions and the 4 default categories.'
					: 'Please ask an admin to open this page and run the setup.'}
			</Alert>
		);
	}

	if (!status.access['jobwork.view']) {
		return (
			<Alert severity="warning">
				You do not have the <b>jobwork.view</b> permission, so the lists will stay empty. Ask the super admin to
				give it to your role.
			</Alert>
		);
	}

	return null;
}

export default SetupBanner;
