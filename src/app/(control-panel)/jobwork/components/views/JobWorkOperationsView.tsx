import { Alert, Box, CircularProgress, Paper, Tab, Tabs, Typography } from '@mui/material';
import { useState } from 'react';
import PageShell from '../ui/PageShell';
import { fmtQty } from '../ui/format';
import { useJobWorkAssignments, useJobWorkBills, useJobWorkIssues, useJobWorkReceipts, useJobWorkShortages } from '../../api/hooks/useJobWorkOperations';

const Row = ({ children }: { children: React.ReactNode }) => <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', gap: 2, py: 1, borderBottom: 1, borderColor: 'divider', fontSize: 13 }}>{children}</Box>;
const Cell = ({ children }: { children: React.ReactNode }) => <Typography variant="body2">{children}</Typography>;

export default function JobWorkOperationsView() {
	const [tab, setTab] = useState(0);
	const assignments = useJobWorkAssignments(); const issues = useJobWorkIssues(); const receipts = useJobWorkReceipts(); const shortages = useJobWorkShortages(); const bills = useJobWorkBills();
	const source = [assignments, issues, receipts, shortages, bills][tab];
	if (source.isLoading) return <PageShell title="Job Work Operations"><Box sx={{ py: 8, textAlign: 'center' }}><CircularProgress /></Box></PageShell>;
	if (source.isError) return <PageShell title="Job Work Operations"><Alert severity="error">Unable to load operational records.</Alert></PageShell>;
	return <PageShell title="Job Work Operations" subtitle="Track worker allocations, DC outward/inward, shortages and bill passing.">
		<Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
			<Tabs value={tab} onChange={(_, n) => setTab(n)} variant="scrollable"><Tab label="Assignments" /><Tab label="Issue DC" /><Tab label="Receipt DC" /><Tab label="Shortages" /><Tab label="Bills" /></Tabs>
			<Box sx={{ p: 2 }}>
				{tab === 0 && (assignments.data ?? []).map(x => <Row key={x.id}><Cell>{x.worker_name}</Cell><Cell>{x.job_type_name}</Cell><Cell>Assigned {fmtQty(x.assigned_qty)}</Cell><Cell>Received {fmtQty(x.received_qty)}</Cell><Cell>{x.status}</Cell></Row>)}
				{tab === 1 && (issues.data ?? []).map(x => <Row key={x.id}><Cell>{x.issue_number}</Cell><Cell>Assignment #{x.assignment}</Cell><Cell>{x.issue_date}</Cell><Cell>{x.status}</Cell><Cell>{x.remarks || '—'}</Cell></Row>)}
				{tab === 2 && (receipts.data ?? []).map(x => <Row key={x.id}><Cell>{x.receipt_number}</Cell><Cell>Assignment #{x.assignment}</Cell><Cell>Good {fmtQty(x.good_qty)}</Cell><Cell>Waste {fmtQty(x.waste_qty)}</Cell><Cell>{x.receipt_date}</Cell></Row>)}
				{tab === 3 && (shortages.data ?? []).map(x => <Row key={x.id}><Cell>{x.material_name}</Cell><Cell>Issued {fmtQty(x.issued_qty)}</Cell><Cell>Used {fmtQty(x.used_qty)}</Cell><Cell>Short {fmtQty(x.shortage_qty)}</Cell><Cell>Deduction ₹{x.deduction_amount}</Cell></Row>)}
				{tab === 4 && (bills.data ?? []).map(x => <Row key={x.id}><Cell>{x.bill_number}</Cell><Cell>{x.bill_date}</Cell><Cell>Gross ₹{x.gross_amount}</Cell><Cell>Deduction ₹{x.deduction_amount}</Cell><Cell>Payable ₹{x.payable_amount}</Cell></Row>)}
				{((source.data as unknown[]) ?? []).length === 0 && <Typography color="text.secondary">No records yet. Create an assignment from the job order, then issue and receive material.</Typography>}
			</Box>
		</Paper>
	</PageShell>;
}
