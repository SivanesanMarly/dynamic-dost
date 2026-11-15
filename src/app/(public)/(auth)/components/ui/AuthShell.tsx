import { ReactNode } from 'react';
import Typography from '@mui/material/Typography';
import SignInBrandPanel from './SignInBrandPanel';
import SignInBackground from './SignInBackground';

export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
	return (
		<div
			className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-lg font-extrabold text-white shadow-md shadow-blue-600/30 ${className}`}
		>
			D
		</div>
	);
}

type AuthShellProps = {
	title: string;
	subtitle: string;
	children: ReactNode;
	/** Width of the form column */
	maxWidth?: number;
};

/**
 * Shared layout for sign-in and sign-up:
 *  - left: brand panel (lg and up)
 *  - right: form on a quiet background
 */
function AuthShell({ title, subtitle, children, maxWidth = 420 }: AuthShellProps) {
	return (
		<div className="flex min-h-screen w-full bg-white dark:bg-slate-950">
			<aside className="hidden lg:block lg:w-[46%] xl:w-1/2">
				<SignInBrandPanel />
			</aside>

			<main className="relative flex min-h-screen flex-1 flex-col overflow-hidden">
				<SignInBackground />

				<div className="relative z-10 flex flex-1 items-center justify-center px-6 py-10 sm:px-12">
					<div
						className="signin-rise w-full"
						style={{ maxWidth }}
					>
						<div className="mb-10 flex items-center gap-3 lg:hidden">
							<LogoMark />
							<div className="leading-tight">
								<div className="text-base font-bold text-slate-900 dark:text-slate-100">
									Dynamic Dost
								</div>
								<div className="text-xs text-slate-500 dark:text-slate-400">ERP Platform</div>
							</div>
						</div>

						<Typography
							component="h1"
							className="text-[28px] leading-tight font-bold tracking-tight text-slate-900 dark:text-slate-100"
						>
							{title}
						</Typography>
						<Typography className="mt-2 mb-8 text-[15px] text-slate-500 dark:text-slate-400">
							{subtitle}
						</Typography>

						{children}
					</div>
				</div>

				<footer className="relative z-10 px-6 pb-6 text-center text-xs text-slate-400 sm:px-12 dark:text-slate-500">
					&copy; {new Date().getFullYear()} Dynamic Dost. All rights reserved.
				</footer>
			</main>
		</div>
	);
}

export default AuthShell;