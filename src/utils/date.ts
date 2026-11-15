import { formatDate } from 'date-fns/format';

// utils/date.ts
export function toDateTimeLocal(value?: string) {
	if (!value) return '';

	const date = new Date(value);

	const pad = (n: number) => n.toString().padStart(2, '0');

	//   return (
	//     `${date.getFullYear()}-` +
	//     `${pad(date.getMonth() + 1)}-` +
	//     `${pad(date.getDate())}T` +
	//     `${pad(date.getHours())}:` +
	//     `${pad(date.getMinutes())}`
	//   );

	return formatDate(date, 'dd-MM-yyyy hh:mm a');
}
