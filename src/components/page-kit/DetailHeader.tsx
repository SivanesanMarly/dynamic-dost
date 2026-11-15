import { ReactNode } from 'react';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import PageBreadcrumb from 'src/components/PageBreadcrumb';

type DetailHeaderProps = {
  title: string;
  caption: string;
  backTo: string;
  backLabel: string;
  badge?: string;
  actions?: ReactNode;
};

/** Header for create/edit pages: back link, title with caption, save/delete actions. */
function DetailHeader({ title, caption, backTo, backLabel, badge, actions }: DetailHeaderProps) {
  return (
    <div className="flex w-full flex-col gap-3 py-4">
      <PageBreadcrumb />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <Typography
            component={Link}
            to={backTo}
            role="button"
            color="text.secondary"
            className="flex w-fit items-center gap-1 text-sm font-medium hover:underline"
          >
            <FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>
            {backLabel}
          </Typography>
          <div className="flex min-w-0 items-center gap-2">
            <Typography className="truncate text-2xl leading-tight font-bold tracking-tight">{title}</Typography>
            {badge && <Chip label={badge} size="small" color="secondary" sx={{ fontWeight: 600 }} />}
          </div>
          <Typography className="text-sm" color="text.secondary">
            {caption}
          </Typography>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
      </div>
    </div>
  );
}

export default DetailHeader;
