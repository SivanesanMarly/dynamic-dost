/**
 * Background for the form side of the sign-in page.
 * Static and quiet: a fine grid that fades out toward the centre,
 * with soft light in two corners. No distracting motion behind the form.
 */
function SignInBackground() {
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-0 overflow-hidden"
		>
			<div className="absolute inset-0 bg-slate-50 dark:bg-slate-950" />

			{/* Fine grid, masked so it fades around the form */}
			<div
				className="absolute inset-0 opacity-70 dark:opacity-30"
				style={{
					backgroundImage:
						'linear-gradient(to right, rgba(100,116,139,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.14) 1px, transparent 1px)',
					backgroundSize: '40px 40px',
					maskImage: 'radial-gradient(ellipse 70% 60% at 50% 50%, transparent 25%, black 100%)',
					WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 50%, transparent 25%, black 100%)'
				}}
			/>

			{/* Corner light */}
			<div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-blue-300/30 blur-3xl dark:bg-blue-500/10" />
			<div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl dark:bg-indigo-500/10" />
		</div>
	);
}

export default SignInBackground;