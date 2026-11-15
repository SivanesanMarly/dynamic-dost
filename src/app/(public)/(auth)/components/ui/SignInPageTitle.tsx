import Typography from '@mui/material/Typography';

function SignInPageTitle() {
	return (
		<div className="w-full">
			<Typography className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
				Welcome back
			</Typography>
			<Typography className="mt-2 text-sm text-slate-500 dark:text-slate-400">
				Sign in to your account to continue
			</Typography>
		</div>
	);
}

export default SignInPageTitle;