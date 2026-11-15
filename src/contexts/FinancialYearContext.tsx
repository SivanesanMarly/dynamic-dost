import { createContext, useContext, useState, ReactNode } from 'react';
import { FinancialYear } from '@/app/(control-panel)/accounting/api/types';

interface FinancialYearContextType {
	selectedFY: FinancialYear | null;
	setSelectedFY: (fy: FinancialYear | null) => void;
	selectedFYId: number | null;
}

const FinancialYearContext = createContext<FinancialYearContextType | null>(null);

const STORAGE_KEY = 'selected_financial_year';

export function FinancialYearProvider({ children }: { children: ReactNode }) {
	const [selectedFY, setFYState] = useState<FinancialYear | null>(() => {
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			return saved ? (JSON.parse(saved) as FinancialYear) : null;
		} catch {
			return null;
		}
	});

	const setSelectedFY = (fy: FinancialYear | null) => {
		setFYState(fy);
		if (fy) {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(fy));
		} else {
			localStorage.removeItem(STORAGE_KEY);
		}
	};

	return (
		<FinancialYearContext.Provider
			value={{
				selectedFY,
				setSelectedFY,
				selectedFYId: selectedFY?.id ?? null,
			}}
		>
			{children}
		</FinancialYearContext.Provider>
	);
}

export function useFinancialYearContext(): FinancialYearContextType {
	const ctx = useContext(FinancialYearContext);
	if (!ctx) {
		throw new Error('useFinancialYearContext must be used inside FinancialYearProvider');
	}
	return ctx;
}
