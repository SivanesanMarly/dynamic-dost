import { Controller, useForm } from 'react-hook-form';
import { useState } from 'react';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import FormHelperText from '@mui/material/FormHelperText';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';
import Link from '@fuse/core/Link';
import _ from 'lodash';
import { useSnackbar } from 'notistack';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import useJwtAuth from '../useJwtAuth';
import PasswordField from './PasswordField';
import { ACCENT, fieldSx, primaryButtonSx } from './authStyles';

const schema = z
	.object({
		displayName: z.string().trim().min(1, 'Enter your full name'),
		email: z.string().min(1, 'Enter your work email').email('Enter a valid email address'),
		password: z.string().min(1, 'Enter a password').min(8, 'Use at least 8 characters'),
		passwordConfirm: z.string().min(1, 'Confirm your password'),
		acceptTermsConditions: z.boolean().refine((val) => val === true, 'Accept the terms to continue')
	})
	.refine((data) => data.password === data.passwordConfirm, {
		message: 'Passwords do not match',
		path: ['passwordConfirm']
	});

type FormType = z.infer<typeof schema>;

const defaultValues: FormType = {
	displayName: '',
	email: '',
	password: '',
	passwordConfirm: '',
	acceptTermsConditions: false
};

/** 0 to 4: length, mixed case, digit, symbol */
function passwordScore(pw: string) {
	let score = 0;
	if (pw.length >= 8) score += 1;
	if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
	if (/\d/.test(pw)) score += 1;
	if (/[^A-Za-z0-9]/.test(pw)) score += 1;
	return score;
}

const strengthMeta = [
	{ label: 'Too weak', color: 'bg-red-500' },
	{ label: 'Weak', color: 'bg-red-500' },
	{ label: 'Fair', color: 'bg-amber-500' },
	{ label: 'Good', color: 'bg-emerald-500' },
	{ label: 'Strong', color: 'bg-emerald-600' }
];

function StrengthMeter({ password }: { password: string }) {
	if (!password) return null;
	const score = passwordScore(password);
	const meta = strengthMeta[score];

	return (
		<div
			className="mt-2 flex items-center gap-3"
			aria-live="polite"
		>
			<div className="flex flex-1 gap-1.5">
				{[1, 2, 3, 4].map((i) => (
					<div
						key={i}
						className={`h-1.5 flex-1 rounded-full transition-colors ${i <= score ? meta.color : 'bg-slate-200 dark:bg-slate-700'}`}
					/>
				))}
			</div>
			<span className="w-16 text-right text-xs font-medium text-slate-500 dark:text-slate-400">{meta.label}</span>
		</div>
	);
}

function JwtSignUpForm() {
	const { signUp } = useJwtAuth();
	const { enqueueSnackbar } = useSnackbar();
	const [loading, setLoading] = useState(false);

	const { control, formState, handleSubmit, setError, clearErrors, watch } = useForm<FormType>({
		mode: 'onChange',
		defaultValues,
		resolver: zodResolver(schema)
	});

	const { isValid, dirtyFields, errors } = formState;
	const passwordValue = watch('password');

	async function onSubmit({ displayName, email, password }: FormType) {
		setLoading(true);
		clearErrors('root');

		try {
			await signUp({ displayName, email, password });
			enqueueSnackbar('Account created. Welcome aboard!', { variant: 'success' });
			// Registered user data is set by the auth provider
		} catch (error) {
			const data = (error as { data?: unknown } | undefined)?.data;

			if (Array.isArray(data)) {
				(data as { type: 'email' | 'password' | 'root'; message: string }[]).forEach(({ type, message }) => {
					setError(type, { type: 'server', message });
				});
			} else {
				setError('root', {
					type: 'server',
					message: 'We could not create your account. Check your details and try again.'
				});
			}
		} finally {
			setLoading(false);
		}
	}

	return (
		<form
			name="registerForm"
			noValidate
			className="flex w-full flex-col"
			onSubmit={handleSubmit(onSubmit)}
		>
			{errors.root && (
				<Alert
					severity="error"
					variant="outlined"
					className="mb-6 rounded-xl text-[14.5px]"
					onClose={() => clearErrors('root')}
				>
					<AlertTitle className="text-[15px] font-semibold">Sign up failed</AlertTitle>
					{errors.root.message}
				</Alert>
			)}

			<Controller
				name="displayName"
				control={control}
				render={({ field }) => (
					<TextField
						{...field}
						sx={fieldSx}
						className="mb-5"
						label="Full name"
						autoComplete="name"
						autoFocus
						error={!!errors.displayName}
						helperText={errors?.displayName?.message}
						variant="outlined"
						fullWidth
					/>
				)}
			/>

			<Controller
				name="email"
				control={control}
				render={({ field }) => (
					<TextField
						{...field}
						sx={fieldSx}
						className="mb-5"
						label="Work email"
						type="email"
						autoComplete="email"
						error={!!errors.email}
						helperText={errors?.email?.message}
						variant="outlined"
						fullWidth
					/>
				)}
			/>

			<div className="mb-5">
				<Controller
					name="password"
					control={control}
					render={({ field }) => (
						<PasswordField
							{...field}
							label="Password"
							autoComplete="new-password"
							error={!!errors.password}
							helperText={errors?.password?.message || 'At least 8 characters'}
						/>
					)}
				/>
				<StrengthMeter password={passwordValue} />
			</div>

			<Controller
				name="passwordConfirm"
				control={control}
				render={({ field }) => (
					<PasswordField
						{...field}
						label="Confirm password"
						autoComplete="new-password"
						error={!!errors.passwordConfirm}
						helperText={errors?.passwordConfirm?.message}
					/>
				)}
			/>

			<Controller
				name="acceptTermsConditions"
				control={control}
				render={({ field }) => (
					<FormControl
						error={!!errors.acceptTermsConditions}
						className="mt-4 mb-6"
					>
						<FormControlLabel
							label={
								<span className="text-sm text-slate-600 dark:text-slate-300">
									I agree to the Terms and Privacy Policy
								</span>
							}
							control={
								<Checkbox
									size="small"
									checked={field.value}
									onChange={(e) => field.onChange(e.target.checked)}
									onBlur={field.onBlur}
									sx={{ '&.Mui-checked': { color: ACCENT } }}
								/>
							}
						/>
						<FormHelperText>{errors?.acceptTermsConditions?.message}</FormHelperText>
					</FormControl>
				)}
			/>

			<Button
				variant="contained"
				disableElevation
				className="w-full rounded-[10px] py-3.5 text-base font-semibold normal-case"
				sx={primaryButtonSx}
				aria-label="Create account"
				disabled={_.isEmpty(dirtyFields) || !isValid || loading}
				loading={loading}
				type="submit"
				size="large"
			>
				{loading ? 'Creating account...' : 'Create account'}
			</Button>

			<Typography className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
				Already have an account?{' '}
				<Link
					to="/sign-in"
					className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
				>
					Sign in
				</Link>
			</Typography>
		</form>
	);
}

export default JwtSignUpForm;