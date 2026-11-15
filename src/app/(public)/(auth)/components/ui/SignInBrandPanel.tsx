import Typography from '@mui/material/Typography';

/* Company details, taken from https://dynamicdost.com */
const COMPANY = {
	name: 'Dynamic Dost',
	group: 'Group of Companies',
	headline: 'Zippers, webbing, labels and threads from one supplier.',
	summary:
		'ISO 9001 certified manufacturer serving apparel, outdoor, automotive and medical brands worldwide.',
	website: 'dynamicdost.com',
	email: 'sales@dynamicdost.com',
	phone: '+91 98432 40123',
	location: 'Asher Nagar, Gandhi Nagar Post, Tiruppur 641603, Tamil Nadu, India'
};

const products = [
	{ title: 'Zipper range', detail: 'Nine styles, from spiral and coil to metal and molded plastic' },
	{ title: 'Webbing tapes', detail: 'Woven and knitted, up to 2,500 N tensile strength' },
	{ title: 'Labels', detail: 'Woven, printed and heat-transfer, custom logos' },
	{ title: 'Threads', detail: 'Kevlar, bonded polyester, nylon and cotton in 300+ colors' }
];

const facts = [
	{ value: '40+', label: 'Production lines' },
	{ value: '40+', label: 'Countries served' },
	{ value: '1M+', label: 'Cycles tested per batch' }
];

const certifications = ['ISO 9001', 'IATF 16949', 'OEKO-TEX 100', 'GRS 4.0', 'Bluesign', 'REACH', 'RoHS'];

function CheckIcon() {
	return (
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3" aria-hidden="true">
			<path d="M5 12l5 5L20 7" />
		</svg>
	);
}

/**
 * The one signature detail: interlocking zipper teeth running down the
 * seam between the brand panel and the form. Purely decorative.
 */
function ZipperEdge() {
	return (
		<svg aria-hidden="true" className="pointer-events-none absolute top-0 right-0 z-10 h-full w-4" preserveAspectRatio="none">
			<defs>
				<pattern id="dd-zip" width="16" height="16" patternUnits="userSpaceOnUse">
					<rect x="0" y="1" width="9" height="6" rx="2" fill="#fff" fillOpacity="0.22" />
					<rect x="7" y="9" width="9" height="6" rx="2" fill="#fff" fillOpacity="0.12" />
				</pattern>
			</defs>
			<rect width="100%" height="100%" fill="url(#dd-zip)" />
		</svg>
	);
}

/**
 * Brand side of the auth pages. Visible from the `lg` breakpoint (1024px) up.
 */
function SignInBrandPanel() {
	return (
		<div className="relative flex h-full min-h-screen w-full flex-col justify-between gap-8 overflow-hidden bg-[#0B1F3A] px-12 py-10 text-white xl:px-16">
			<div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
			<div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-blue-500/25 blur-3xl" />
			<div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-32 h-[26rem] w-[26rem] rounded-full bg-indigo-500/20 blur-3xl" />
			<ZipperEdge />

			<div className="relative z-10 flex shrink-0 items-center gap-3">
				<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-lg font-extrabold text-[#0B1F3A]">D</div>
				<div className="leading-tight">
					<Typography className="text-lg font-bold tracking-tight">{COMPANY.name}</Typography>
					<Typography className="text-xs text-white/60">{COMPANY.group}</Typography>
				</div>
			</div>

			<div className="relative z-10 shrink-0">
				<Typography component="h2" className="max-w-lg text-[34px] leading-[1.15] font-bold tracking-tight xl:text-[40px]">
					{COMPANY.headline}
				</Typography>
				<Typography className="mt-4 max-w-md text-base leading-relaxed text-white/70">{COMPANY.summary}</Typography>

				<div className="mt-8 grid max-w-xl grid-cols-1 gap-3 xl:grid-cols-2">
					{products.map((p) => (
						<div key={p.title} className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5">
							<div className="text-[15px] font-semibold">{p.title}</div>
							<div className="mt-1 text-[13px] leading-snug text-white/65">{p.detail}</div>
						</div>
					))}
				</div>

				<div className="mt-6 grid max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-5">
					{facts.map((f) => (
						<div key={f.label}>
							<div className="text-2xl font-bold tabular-nums">{f.value}</div>
							<div className="mt-0.5 text-xs leading-tight text-white/60">{f.label}</div>
						</div>
					))}
				</div>

				<div className="mt-6 flex max-w-xl flex-wrap gap-2">
					{certifications.map((c) => (
						<span key={c} className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-white/85">
							<span className="text-emerald-300"><CheckIcon /></span>
							{c}
						</span>
					))}
				</div>
			</div>

			<div className="relative z-10 shrink-0 text-sm leading-relaxed text-white/60">
				<div>{COMPANY.location}</div>
				<div className="mt-1">
					{COMPANY.email} <span className="mx-1 text-white/30">|</span> {COMPANY.phone}{' '}
					<span className="mx-1 text-white/30">|</span> {COMPANY.website}
				</div>
			</div>
		</div>
	);
}

export default SignInBrandPanel;