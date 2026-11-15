import { FieldValues, Path, UseFormSetError } from 'react-hook-form';

export type DRFError = string | string[] | { [key: string]: DRFError } | DRFError[];

export function setDRFErrors<TFieldValues extends FieldValues>(
	data: DRFError,
	setError: UseFormSetError<TFieldValues>,
	parentKey = ''
): string[] {
	const nonFieldErrors: string[] = [];

	// ✅ STRING
	if (typeof data === 'string') {
		if (parentKey) {
			setError(parentKey as Path<TFieldValues>, {
				type: 'server',
				message: data
			});
		}

		return nonFieldErrors;
	}

	// ✅ STRING ARRAY
	if (Array.isArray(data) && data.every((v) => typeof v === 'string')) {
		const message = data.join(' ');

		if (parentKey === 'non_field_errors') {
			setError('root.serverError' as Path<TFieldValues>, {
				type: 'server',
				message
			});
			nonFieldErrors.push(message);
		} else if (parentKey) {
			setError(parentKey as Path<TFieldValues>, {
				type: 'server',
				message
			});
		}

		return nonFieldErrors;
	}

	// ✅ ARRAY (nested / field arrays)
	if (Array.isArray(data)) {
		data.forEach((item, index) => {
			const path = parentKey ? `${parentKey}.${index}` : `${index}`;
			nonFieldErrors.push(...setDRFErrors(item, setError, path));
		});
		return nonFieldErrors;
	}

	// ✅ OBJECT
	Object.entries(data).forEach(([key, value]) => {
		const path = parentKey ? `${parentKey}.${key}` : key;
		nonFieldErrors.push(...setDRFErrors(value, setError, path));
	});

	return nonFieldErrors;
}

/**
 * Parses any API error into human-readable messages and the raw DRF error body.
 * Always returns at least one message (either from the response JSON or a fallback).
 */
export async function parseApiError(
	err: unknown,
	fallback = 'An error occurred'
): Promise<{ data: DRFError | null; messages: string[] }> {
	let data: DRFError | null = null;
	if (err && typeof err === 'object' && 'response' in err) {
		const response = (err as { response: { json?: () => Promise<unknown> } }).response;
		if (response?.json) {
			data = (await response.json().catch(() => null)) as DRFError | null;
		}
	}
	if (data) {
		const messages = flattenErrorsWithKeys(data);
		if (messages.length > 0) return { data, messages };
	}
	return { data, messages: [(err as { message?: string })?.message ?? fallback] };
}

export function flattenErrorsWithKeys(data): string[] {
	const messages: string[] = [];

	function toLabel(key: string): string {
		if (key === 'non_field_errors' || key === 'detail') return '';
		return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
	}

	function recurse(obj, prefix = '') {
		if (typeof obj === 'string') {
			messages.push(prefix ? `${prefix}: ${obj}` : obj);
		} else if (Array.isArray(obj)) {
			obj.forEach((item, index) => {
				if (typeof item === 'string') {
					messages.push(prefix ? `${prefix}: ${item}` : item);
				} else {
					const newPrefix = prefix && typeof index === 'number' ? `${prefix} ${index + 1}` : prefix;
					recurse(item, newPrefix);
				}
			});
		} else if (typeof obj === 'object' && obj !== null) {
			Object.keys(obj).forEach((key) => {
				const label = toLabel(key);
				const newPrefix = prefix
					? key.match(/^\d+$/)
						? `${prefix} ${Number(key) + 1}`
						: label
							? `${prefix} - ${label}`
							: prefix
					: label;
				recurse(obj[key], newPrefix);
			});
		}
	}

	recurse(data);
	return messages;
}
