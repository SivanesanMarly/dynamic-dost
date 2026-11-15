// utils/exportUtils.ts
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const exportToCSV = (data: any[], filename: string) => {
	if (!data || data.length === 0) return;

	const csvRows: string[] = [];
	const headers = Object.keys(data[0]);
	csvRows.push(headers.join(','));

	for (const row of data) {
		const values = headers.map((h) => {
			const val = row[h];

			if (typeof val === 'string') return `"${val.replace(/"/g, '""')}"`;

			return val;
		});
		csvRows.push(values.join(','));
	}

	const csvContent = csvRows.join('\n');
	const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
	const link = document.createElement('a');
	link.href = URL.createObjectURL(blob);
	link.setAttribute('download', filename);
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
};
