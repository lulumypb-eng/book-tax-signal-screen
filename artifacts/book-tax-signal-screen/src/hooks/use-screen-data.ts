import { useEffect } from 'react';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { loadByoModel, loadScreenData } from '@/lib/screen';

const once = { staleTime: Infinity, gcTime: Infinity, retry: 1, networkMode: 'always' } as const;

export const screenDataQuery = queryOptions({ queryKey: ['screen-data'], queryFn: loadScreenData, ...once });
export const byoModelQuery = queryOptions({ queryKey: ['byo-model'], queryFn: loadByoModel, ...once });

export const useScreenData = () => useQuery(screenDataQuery);
/** Downloads the scoring model. Only the private-figures page uses it. */
export const useByoModel = () => useQuery(byoModelQuery);

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Book–Tax Signal Screen`;
  }, [title]);
}
