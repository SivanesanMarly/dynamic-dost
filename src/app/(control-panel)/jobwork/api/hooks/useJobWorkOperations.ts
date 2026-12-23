import { useQuery } from '@tanstack/react-query';
import { jobworkOperationsApi as api } from '../services/jobworkOperationsApi';

export const useJobWorkAssignments = () => useQuery({ queryKey: ['jobwork', 'assignments'], queryFn: api.assignments });
export const useJobWorkIssues = () => useQuery({ queryKey: ['jobwork', 'issues'], queryFn: api.issues });
export const useJobWorkReceipts = () => useQuery({ queryKey: ['jobwork', 'receipts'], queryFn: api.receipts });
export const useJobWorkShortages = () => useQuery({ queryKey: ['jobwork', 'shortages'], queryFn: api.shortages });
export const useJobWorkBills = () => useQuery({ queryKey: ['jobwork', 'bills'], queryFn: api.bills });
