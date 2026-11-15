import { styled } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import clsx from 'clsx';

const Root = styled('div')(() => ({
	'& > .logo-icon': {
		transition: 'all 200ms ease-in-out'
	}
}));

type LogoProps = {
	className?: string;
	tone?: 'dark' | 'light';
};

/**
 * Brand lockup — textile thread gradient "D" mark.
 */
function Logo(props: LogoProps) {
	const { className = '', tone = 'dark' } = props;
	const isDark = tone === 'dark';

	return (
		<Root
			className={clsx(
				'flex flex-shrink-0 flex-grow items-center gap-2.5',
				className
			)}
		>
			<div className="logo-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 text-lg font-extrabold text-white shadow-md shadow-indigo-600/30 ring-1 ring-white/20">
				D
			</div>
			<div className="flex min-w-0 flex-auto flex-col gap-1">
				<Typography
					className={clsx(
						'truncate text-[15px] leading-none font-bold tracking-tight',
						isDark ? 'text-white' : 'text-slate-900 dark:text-slate-100'
					)}
				>
					Dynamic Dost
				</Typography>
				<Typography
					className={clsx(
						'text-[10px] leading-none font-semibold tracking-[0.18em] uppercase',
						isDark
							? 'text-white/50'
							: 'text-slate-500 dark:text-slate-400'
					)}
				>
					Textile ERP
				</Typography>
			</div>
		</Root>
	);
}

export default Logo;