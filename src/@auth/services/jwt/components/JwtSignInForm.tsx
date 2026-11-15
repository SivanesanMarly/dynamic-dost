import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { z } from 'zod';
import _ from 'lodash';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';
import Link from '@fuse/core/Link';
import { useSnackbar } from 'notistack';
import useJwtAuth from '../useJwtAuth';
import PasswordField from './PasswordField';
import { fieldSx, primaryButtonSx } from './authStyles';

const schema = z.object({
	email: z
		.string()
		.min(1, 'Enter your username or email')
		.refine((val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || val.length >= 3, 'Enter a valid email or a username of at least 3 characters'),
	password: z.string().min(1, 'Enter your password').min(4, 'Password must be at least 4 characters')
});

type FormType = z.infer<typeof schema>;

const defaultValues: FormType = { email: '', password: '' };

function extractGeneralError(data: unknown): string | null {
	if (!data) return null;
	if (typeof data === 'string') return data || null;
	if (Array.isArray(data)) return data.filter(Boolean).join(' ') || null;
	if (typeof data === 'object') {
		const obj = data as Record<string, unknown>;
		if (typeof obj.detail === 'string') return obj.detail;
		if (Array.isArray(obj.non_field_errors) && obj.non_field_errors.length) {
			return (obj.non_field_errors as unknown[]).filter(Boolean).join(' ');
		}
	}
	return null;
}

function JwtSignInForm() {
	const { signIn } = useJwtAuth();
	const { enqueueSnackbar } = useSnackbar();
	const [loading, setLoading] = useState(false);

	const { control, formState, handleSubmit, setError, clearErrors } = useForm<FormType>({
		mode: 'onChange',
		defaultValues,
		resolver: zodResolver(schema)
	});

	const { isValid, dirtyFields, errors } = formState;

	async function onSubmit({ email, password }: FormType) {
		setLoading(true);
		clearErrors('root');

		try {
			const session = await signIn({ email, password });

			if (!session) {
				setError('root', { type: 'server', message: 'Sign in failed. Please try again.' });
				return;
			}

			enqueueSnackbar('Signed in successfully. Welcome back!', { variant: 'success' });
		} catch (error) {
			const err = error as { status?: number; data?: Record<string, unknown> } | undefined;
			const data = err?.data;

			if (data) {
				const fieldMap: Record<string, 'email' | 'password'> = {
					email_or_username: 'email',
					email: 'email',
					username: 'email',
					password: 'password'
				};

				Object.entries(fieldMap).forEach(([backendKey, formField]) => {
					const value = data[backendKey];
					if (Array.isArray(value) && value.length) {
						setError(formField, { type: 'server', message: value.join(' ') });
					} else if (typeof value === 'string' && value) {
						setError(formField, { type: 'server', message: value });
					}
				});
			}

			const general = extractGeneralError(data);

			if (general) {
				setError('root', { type: 'server', message: general });
			} else if (!err?.status) {
				setError('root', { type: 'server', message: 'Unable to reach the server. Check your connection and try again.' });
			} else if (err.status === 400 || err.status === 401) {
				setError('root', { type: 'server', message: 'Invalid credentials. Check your username and password.' });
			} else {
				setError('root', { type: 'server', message: 'Something went wrong while signing in. Please try again.' });
			}
		} finally {
			setLoading(false);
		}
	}

	return (
		<form
			name="loginForm"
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
					<AlertTitle className="text-[15px] font-semibold">Sign in failed</AlertTitle>
					{errors.root.message}
				</Alert>
			)}

			<Controller
				name="email"
				control={control}
				render={({ field }) => (
					<TextField
						{...field}
						sx={fieldSx}
						className="mb-5"
						label="Username or email"
						autoComplete="username"
						autoFocus
						type="text"
						error={!!errors.email}
						helperText={errors?.email?.message as string}
						variant="outlined"
						fullWidth
					/>
				)}
			/>

			<Controller
				name="password"
				control={control}
				render={({ field }) => (
					<PasswordField
						{...field}
						label="Password"
						autoComplete="current-password"
						error={!!errors.password}
						helperText={errors?.password?.message as string}
					/>
				)}
			/>

			<div className="mt-3 mb-6 flex items-center justify-end">
				<button
					type="button"
					onClick={() => enqueueSnackbar('Password reset is not enabled. Please contact your administrator.', { variant: 'info' })}
					className="rounded text-sm font-medium text-blue-600 transition-colors hover:text-blue-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none dark:text-blue-400 dark:hover:text-blue-300"
				>
					Forgot password?
				</button>
			</div>

			<Button
				variant="contained"
				disableElevation
				className="w-full rounded-[10px] py-3.5 text-base font-semibold normal-case"
				sx={primaryButtonSx}
				aria-label="Sign in"
				disabled={_.isEmpty(dirtyFields) || !isValid || loading}
				loading={loading}
				type="submit"
				size="large"
			>
				{loading ? 'Signing in...' : 'Sign in'}
			</Button>

			<Typography className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
				Don't have an account?{' '}
				<Link
					to="/sign-up"
					className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
				>
					Create one
				</Link>
			</Typography>
		</form>
	);
}

export default JwtSignInForm;