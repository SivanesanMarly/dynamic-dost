import JwtSignUpTab from '../tabs/sign-up/JwSignUpTab';
import AuthShell from '../ui/AuthShell';

/**
 * Sign-up page. Same shell as sign-in so both pages feel like one product.
 * Firebase / AWS tabs removed: the ERP authenticates against its own JWT backend.
 */
function SignUpPageView() {
	return (
		<AuthShell
			title="Create your account"
			subtitle="Set up your login for the Dynamic Dost workspace."
			maxWidth={460}
		>
			<JwtSignUpTab />
		</AuthShell>
	);
}

export default SignUpPageView;