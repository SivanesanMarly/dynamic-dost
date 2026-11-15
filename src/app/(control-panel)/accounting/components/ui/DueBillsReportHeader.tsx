import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import PageBreadcrumb from 'src/components/PageBreadcrumb';

/**
 * Supplier Aging Report header
 */
function DueBillsReportHeader() {
	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />

			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<div className="flex flex-auto items-center gap-2">
					<motion.span
						initial={{ x: -20 }}
						animate={{ x: 0, transition: { delay: 0.2 } }}
					>
						<Typography className="text-4xl leading-none font-extrabold tracking-tight">
							Due Bills Report
						</Typography>
					</motion.span>

					<div className="flex flex-1 items-center justify-end gap-2">
						<motion.div
							className="flex grow-0"
							initial={{ opacity: 0, x: 20 }}
							animate={{ opacity: 1, x: 0, transition: { delay: 0.2 } }}
						>
							{/* Optional actions, e.g., Export or Refresh buttons */}
							{/*
                            <Button
                                variant="contained"
                                color="secondary"
                                startIcon={<SomeIcon />}
                                onClick={handleExport}
                            >
                                Export
                            </Button>
                            */}
						</motion.div>
					</div>
				</div>
			</div>
		</div>
	);
}

export default DueBillsReportHeader;
