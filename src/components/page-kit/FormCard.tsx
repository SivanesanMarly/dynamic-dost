import { ReactNode } from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

type FormCardProps = {
  title: string;
  description?: string;
  icon?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Titled card used to group related fields or sub-tables on detail pages. */
export function FormCard({ title, description, icon, action, children, className = '' }: FormCardProps) {
  return (
    <Paper variant="outlined" className={`overflow-hidden rounded-2xl ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          {icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <FuseSvgIcon size={18}>{icon}</FuseSvgIcon>
            </div>
          )}
          <div className="min-w-0">
            <Typography className="truncate text-base leading-tight font-semibold">{title}</Typography>
            {description && (
              <Typography className="text-xs" color="text.secondary">
                {description}
              </Typography>
            )}
          </div>
        </div>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </Paper>
  );
}

/** Responsive field grid: 1 column on phones, 2 from md. */
export function FieldGrid({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 | 3 }) {
  const map = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' } as const;
  return <div className={`grid grid-cols-1 gap-x-4 gap-y-5 ${map[cols]}`}>{children}</div>;
}

/** Label above input, consistent spacing everywhere. */
export function Field({
  label,
  error,
  className = '',
  children
}: {
  label: string;
  error?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <FormControl className={`w-full ${className}`} error={error}>
      <FormLabel className="mb-1.5 text-sm font-medium">{label}</FormLabel>
      {children}
    </FormControl>
  );
}
