// Shared table behaviour for Purchases + Inventory pages.
//  - the TABLE CONTAINER is the only scroller (x + y), so the header can stay sticky
//  - height is a max-height: short tables stay short, long tables scroll inside
//  - when the parent is height-constrained (desktop shell) the container also shrinks to fit
import type { MRT_RowData, MRT_TableOptions } from 'material-react-table';

export const ADMIN_TABLE_MAX_HEIGHT = { xs: '70vh', md: 'calc(100vh - 260px)' };

export const adminTableLayoutProps: Partial<MRT_TableOptions<MRT_RowData>> = {
	enableStickyHeader: true,
	muiTablePaperProps: {
		elevation: 0,
		square: true,
		className: 'admin-table-paper',
		sx: {
			boxShadow: 'none',
			bgcolor: 'transparent',
			display: 'flex',
			flexDirection: 'column',
			flex: '1 1 auto',
			minWidth: 0,
			minHeight: 0,
			maxWidth: '100%',
			overflow: 'hidden'
		}
	},
	muiTableContainerProps: {
		sx: {
			flex: '1 1 auto',
			minWidth: 0,
			minHeight: 0,
			maxHeight: ADMIN_TABLE_MAX_HEIGHT,
			overflowX: 'auto',
			overflowY: 'auto',
			overscrollBehavior: 'contain'
		}
	},
	muiTableProps: {
		sx: { width: '100%', minWidth: 720, borderCollapse: 'separate', borderSpacing: 0 }
	},
	muiTableHeadProps: {
		sx: { position: 'sticky', top: 0, zIndex: 4 }
	},
	muiTableHeadCellProps: {
		sx: {
			fontSize: 12,
			fontWeight: 700,
			color: 'text.secondary',
			backgroundColor: 'background.paper',
			backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
			position: 'sticky',
			top: 0,
			zIndex: 3,
			py: 1.25,
			whiteSpace: 'nowrap'
		}
	}
};

/** Wrapper-content rule: anything that is not the table keeps its natural height. */
export const adminContentChildrenSx = {
	'& > *:not(.admin-table-paper)': { flexShrink: 0 }
};


/* ============================================================================================
 * Scroll-safe table layout (used by the shared <AdminDataTable /> and the Purchases pages).
 *
 * Scroll model — exactly ONE scroller per table, the MRT table container:
 *   - the container scrolls on BOTH axes (overflow auto), so the horizontal bar is always at
 *     the bottom of the visible table instead of at the bottom of a very tall page
 *   - the header is `position: sticky; top: 0` inside that container, so it never scrolls away
 *   - height is a MAX-height: short tables stay short; long tables stop growing and scroll.
 *     On desktop the container also *shrinks* with the flex parent chain (flex: 0 1 auto +
 *     minHeight: 0), so it always fits whatever space is left under the header/KPIs/filters
 *   - `minTableWidth` is applied to the <table> (not the Paper), so wide tables overflow the
 *     container and scroll sideways rather than squashing columns
 * ========================================================================================= */
export const ADMIN_SCROLL_TABLE_MAX_HEIGHT = { xs: '70vh', md: 'calc(100vh - 240px)' };

export const adminScrollTableProps = (minTableWidth = 900): Partial<MRT_TableOptions<MRT_RowData>> => ({
	enableStickyHeader: true,
	muiTablePaperProps: {
		elevation: 0,
		square: true,
		className: 'admin-table-paper',
		sx: {
			boxShadow: 'none',
			bgcolor: 'transparent',
			display: 'flex',
			flexDirection: 'column',
			flex: '0 1 auto',
			minWidth: 0,
			minHeight: 0,
			maxWidth: '100%',
			overflow: 'hidden'
		}
	},
	muiTableContainerProps: {
		sx: {
			flex: '0 1 auto',
			minWidth: 0,
			minHeight: 0,
			maxWidth: '100%',
			maxHeight: ADMIN_SCROLL_TABLE_MAX_HEIGHT,
			overflowX: 'auto',
			overflowY: 'auto',
			overscrollBehavior: 'contain',
			'&::-webkit-scrollbar': { width: 8, height: 8 },
			'&::-webkit-scrollbar-thumb': { bgcolor: 'divider', borderRadius: 4 },
			'&::-webkit-scrollbar-thumb:hover': { bgcolor: 'text.disabled' }
		}
	},
	muiTableProps: {
		sx: { width: '100%', minWidth: minTableWidth, borderCollapse: 'separate', borderSpacing: 0 }
	},
	muiTableHeadProps: {
		sx: { position: 'sticky', top: 0, zIndex: 4 }
	},
	muiTableHeadCellProps: {
		sx: {
			fontSize: 12,
			fontWeight: 700,
			color: 'text.secondary',
			backgroundColor: 'background.paper',
			backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
			position: 'sticky',
			top: 0,
			zIndex: 3,
			py: 1.25,
			whiteSpace: 'nowrap'
		}
	},
	// pagination bar (when a table enables it) stays outside the scroller, always visible
	muiBottomToolbarProps: {
		sx: {
			flexShrink: 0,
			boxShadow: 'none',
			borderTop: 1,
			borderColor: 'divider',
			bgcolor: 'background.paper',
			minHeight: 48
		}
	}
});

/** Natural width of a table = sum of its column sizes (+ row-actions column), so wide tables
 *  overflow their container and scroll sideways instead of squeezing every column. */
export function estimateTableWidth(
	columns: ReadonlyArray<{ size?: number }> | undefined,
	{ hasRowActions = true, min = 720, max = 3200 }: { hasRowActions?: boolean; min?: number; max?: number } = {}
): number {
	const total = (columns ?? []).reduce((sum, c) => sum + (c.size ?? 180), hasRowActions ? 64 : 0);
	return Math.min(max, Math.max(min, total));
}
