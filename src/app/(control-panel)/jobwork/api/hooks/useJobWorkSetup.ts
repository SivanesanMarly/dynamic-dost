import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage, jobworkSetupApi } from '../services/jobworkApi';
import { JobWorkStatus } from '../types';

export const useJobWorkStatus = () =>
	useQuery<JobWorkStatus>({ queryKey: ['jobwork', 'status'], queryFn: jobworkSetupApi.status, retry: false });

export const useRunJobWorkSetup = () => {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: jobworkSetupApi.runSetup,
		onSuccess: () => qc.invalidateQueries({ queryKey: ['jobwork'] })
	});
};

/** Turns a failed request into a readable line (the real server message, never a silent empty table). */
export function useErrorMessage(error: unknown): string | null {
	const [message, setMessage] = useState<string | null>(null);

	useEffect(() => {
		let alive = true;

		if (!error) {
			setMessage(null);
			return undefined;
		}

		getErrorMessage(error).then((m) => alive && setMessage(m));

		return () => {
			alive = false;
		};
	}, [error]);

	return message;
}
