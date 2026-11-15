export const ACCENT = '#2563eb';
export const ACCENT_DARK = '#1d4ed8';

/** Shared text-field styling for sign-in and sign-up: high contrast, 48px+ targets, blue focus ring. */
export const fieldSx = {
	'& .MuiOutlinedInput-root': {
		borderRadius: '10px',
		backgroundColor: '#ffffff',
		fontSize: '15.5px',
		transition: 'border-color .15s ease, box-shadow .15s ease',
		'& fieldset': { borderColor: '#cbd5e1' },
		'&:hover fieldset': { borderColor: '#94a3b8' },
		'&.Mui-focused': { boxShadow: '0 0 0 4px rgba(37,99,235,0.14)' },
		'&.Mui-focused fieldset': { borderColor: ACCENT, borderWidth: '1.5px' },
		'&.Mui-error fieldset': { borderColor: '#ef4444' },
		'&.Mui-error.Mui-focused': { boxShadow: '0 0 0 4px rgba(239,68,68,0.14)' },
		'& input': { paddingTop: '15px', paddingBottom: '15px' }
	},
	'& .MuiInputLabel-root': {
		fontSize: '15.5px',
		color: '#64748b',
		'&.Mui-focused': { color: ACCENT },
		'&.Mui-error': { color: '#ef4444' },
		'&.MuiInputLabel-shrink': { fontSize: '13px' }
	},
	'& .MuiFormHelperText-root': { marginLeft: 0, marginTop: '6px', fontSize: '13px' },
	'& input:-webkit-autofill': {
		WebkitBoxShadow: '0 0 0 1000px #ffffff inset',
		WebkitTextFillColor: '#0f172a',
		transition: 'background-color 9999s ease-in-out 0s',
		caretColor: '#0f172a'
	},
	'.dark & .MuiOutlinedInput-root': {
		backgroundColor: '#0f172a',
		'& fieldset': { borderColor: '#334155' },
		'&:hover fieldset': { borderColor: '#475569' },
		'&.Mui-focused': { boxShadow: '0 0 0 4px rgba(96,165,250,0.18)' },
		'&.Mui-focused fieldset': { borderColor: '#60a5fa' }
	},
	'.dark & .MuiInputLabel-root': {
		color: '#94a3b8',
		'&.Mui-focused': { color: '#60a5fa' },
		'&.Mui-error': { color: '#ef4444' }
	},
	'.dark & .MuiOutlinedInput-input': { color: '#e2e8f0' },
	'.dark & input:-webkit-autofill': {
		WebkitBoxShadow: '0 0 0 1000px #0f172a inset',
		WebkitTextFillColor: '#e2e8f0',
		transition: 'background-color 9999s ease-in-out 0s',
		caretColor: '#e2e8f0'
	}
} as const;

export const primaryButtonSx = {
	backgroundColor: ACCENT,
	boxShadow: '0 1px 2px rgba(15,23,42,0.12), 0 8px 20px -8px rgba(37,99,235,0.55)',
	transition: 'background-color .15s ease, box-shadow .15s ease',
	'&:hover': {
		backgroundColor: ACCENT_DARK,
		boxShadow: '0 1px 2px rgba(15,23,42,0.12), 0 12px 24px -8px rgba(37,99,235,0.6)'
	},
	'&.Mui-disabled': { backgroundColor: '#e2e8f0', color: '#94a3b8', boxShadow: 'none' },
	'.dark &.Mui-disabled': { backgroundColor: '#1e293b', color: '#64748b' }
} as const;