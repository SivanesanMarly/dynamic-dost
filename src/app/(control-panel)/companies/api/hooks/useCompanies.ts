import { useQuery } from '@tanstack/react-query';
import { companiesApi } from '../services/companiesApi';
import { Company } from '../types';

export const companiesListQueryKey = ['companies', 'list'];

export const useCompaniesList = () => {
  return useQuery<Company[]>({
    queryFn: companiesApi.getCompaniesList,
    queryKey: companiesListQueryKey
  });
};