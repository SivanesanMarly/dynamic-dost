import { useState, RefObject } from 'react';
import { useReactToPrint } from 'react-to-print';

interface UsePrintableTableOptions {
	ref: RefObject<HTMLElement>;
	title?: string;
	marginMM?: number; // default margin in mm
	landscape?: boolean; // default false
}

export function usePrintableTable({
	ref,
	title = 'Print Report',
	marginMM = 10,
	landscape = false
}: UsePrintableTableOptions) {
	const [showPrint, setShowPrint] = useState(false);
	const [loadingPrint, setLoadingPrint] = useState(false);

	const handlePrint = useReactToPrint({
		contentRef: ref,
		documentTitle: title,
		pageStyle: `
      @page {
        size: ${landscape ? 'landscape' : 'auto'};
        margin: ${marginMM}mm;
      }
      body {
        -webkit-print-color-adjust: exact;
        font-family: Arial, sans-serif;
      }
      table {
        border-collapse: collapse;
        width: 100%;
      }
      th, td {
        padding: 6px;
        border: 1px solid #000;
      }
    `,
		onBeforePrint: () => {
			setShowPrint(true);
			setLoadingPrint(true);
			return Promise.resolve(); // ensures .then exists
		},
		onAfterPrint: () => {
			setShowPrint(false);
			setLoadingPrint(false);
		}
	});

	return { handlePrint, showPrint, loadingPrint, setShowPrint };
}
