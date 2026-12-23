import api from '@/utils/api';
import type { JobWorkAssignment, JobWorkBill, JobWorkIssue, JobWorkReceipt, JobWorkShortage } from '../types';

type Resource = 'assignments' | 'issues' | 'receipts' | 'shortages' | 'sheets' | 'bills';
const url = (resource: Resource) => `jobwork/operations/${resource}/`;

export const jobworkOperationsApi = {
	list: <T>(resource: Resource): Promise<T[]> => api.get(url(resource)).json(),
	create: <T>(resource: Resource, data: unknown): Promise<T> => api.post(url(resource), { json: data }).json(),
	assignments: () => jobworkOperationsApi.list<JobWorkAssignment>('assignments'),
	issues: () => jobworkOperationsApi.list<JobWorkIssue>('issues'),
	receipts: () => jobworkOperationsApi.list<JobWorkReceipt>('receipts'),
	shortages: () => jobworkOperationsApi.list<JobWorkShortage>('shortages'),
	bills: () => jobworkOperationsApi.list<JobWorkBill>('bills')
};
