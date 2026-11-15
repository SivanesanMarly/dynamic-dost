import JwtSignInTab from '../tabs/sign-in/JwtSignInTab';
import AuthShell from '../ui/AuthShell';

function SignInPageView() {
	return (
		<AuthShell
			title="Sign in to your workspace"
			subtitle="Use your username or work email to continue."
		>
			<JwtSignInTab />
		</AuthShell>
	);
}

export default SignInPageView;