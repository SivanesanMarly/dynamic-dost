import i18n from '@i18n';
import { FuseNavItemType } from '@fuse/core/FuseNavigation/types/FuseNavItemType';
import ar from './navigation-i18n/ar';
import en from './navigation-i18n/en';
import tr from './navigation-i18n/tr';

i18n.addResourceBundle('en', 'navigation', en);
i18n.addResourceBundle('tr', 'navigation', tr);
i18n.addResourceBundle('ar', 'navigation', ar);

/**
 * Navigation ordered for daily operators:
 * Dashboard → Purchases → Products → Suppliers → Accounts → Administration (admin only)
 */
const navigationConfig: FuseNavItemType[] = [
	{
		id: 'dashboard-component',
		title: 'Dashboard',
		translate: 'DASHBOARD',
		type: 'item',
		icon: 'lucide:layout-dashboard',
		url: 'dashboard'
	},
	{
		id: 'apps.purchases',
		title: 'Purchases',
		translate: 'PURCHASES',
		type: 'collapse',
		icon: 'lucide:shopping-cart',
		url: 'apps/purchases',
		auth: ['admin', 'perm:purchases.view'],
		children: [
			{
				id: 'apps.purchases.orders',
				title: 'Purchase Orders',
				type: 'item',
				url: '/apps/purchases/orders',
				end: true,
				auth: ['admin', 'perm:purchases.view']
			},
			{
				id: 'apps.purchases.goods-receipts',
				title: 'Goods Receipts',
				type: 'item',
				url: '/apps/purchases/goods-receipt',
				auth: ['admin', 'perm:goods-receipts.view'],
				end: true
			},
			{
				id: 'apps.purchases.invoices',
				title: 'Invoices',
				type: 'item',
				url: '/apps/purchases/invoices',
				auth: ['admin', 'perm:purchase-invoices.view'],
				end: true
			},
			{
				id: 'apps.purchases.stock-received',
				title: 'Stock vs Invoice',
				type: 'item',
				url: '/apps/purchases/stock-received-invoice-report',
				auth: ['admin', 'perm:stock-received.view'],
				end: true
			},
			{
				id: 'apps.purchases.purchase-returns',
				title: 'Purchase Returns',
				type: 'item',
				url: '/apps/purchases/purchase-returns',
				auth: ['admin', 'perm:purchases.view'],
				end: true
			},
			{
				id: 'apps.purchases.debit-notes',
				title: 'Debit Notes',
				type: 'item',
				url: '/apps/purchases/debit-notes',
				auth: ['admin', 'perm:purchases.view'],
				end: true
			},
			{
				id: 'apps.purchases.purchase-return-report',
				title: 'Return Report',
				type: 'item',
				url: '/apps/purchases/purchase-return-report',
				auth: ['admin', 'perm:purchases.view'],
				end: true
			},
			{
				id: 'apps.purchases.debit-note-report',
				title: 'Debit Note Report',
				type: 'item',
				url: '/apps/purchases/debit-note-report',
				auth: ['admin', 'perm:purchases.view'],
				end: true
			}
		]
	},
	{
		id: 'apps.products',
		title: 'Products',
		translate: 'PRODUCTS',
		type: 'collapse',
		icon: 'lucide:package',
		auth: ['admin', 'perm:products.view'],
		children: [
			{
				id: 'apps.products.items',
				title: 'Manage Items',
				type: 'item',
				url: '/apps/products/list',
				end: true,
				auth: ['admin', 'perm:products.view']
			},
			{
				id: 'apps.products.uoms',
				title: 'Units of Measure',
				type: 'item',
				url: '/apps/products/units-of-measure',
				end: true,
				auth: ['admin', 'perm:products.view']
			},
			{
				id: 'apps.products.categories',
				title: 'Categories',
				type: 'item',
				url: '/apps/products/categories',
				end: true,
				auth: ['admin', 'perm:products.view']
			},
			{
				id: 'apps.products.gallery',
				title: 'Item Gallery',
				type: 'item',
				url: '/apps/product-gallery',
				end: true,
				auth: ['admin', 'perm:product-gallery.view']
			}
		]
	},
	{
		id: 'apps.bom',
		title: 'Bill of Materials',
		type: 'collapse',
		icon: 'lucide:layers',
		auth: ['admin', 'perm:bom.view'],
		children: [
			{
				id: 'apps.bom.boms',
				title: 'BOMs',
				type: 'item',
				url: '/apps/bom/boms',
				end: true,
				auth: ['admin', 'perm:bom.view']
			},
			{
				id: 'apps.bom.variants',
				title: 'Item Variants',
				type: 'item',
				url: '/apps/bom/variants',
				end: true,
				auth: ['admin', 'perm:bom.view']
			},
			{
				id: 'apps.bom.attributes',
				title: 'Attributes',
				type: 'item',
				url: '/apps/bom/attributes',
				end: true,
				auth: ['admin', 'perm:bom.view']
			}
		]
	},
	{
		id: 'apps.production',
		title: 'Production',
		type: 'collapse',
		icon: 'lucide:factory',
		auth: ['admin', 'perm:production.view'],
		children: [
			{
				id: 'apps.production.entries',
				title: 'Production Entries',
				type: 'item',
				url: '/apps/production/entries',
				end: true,
				auth: ['admin', 'perm:production.view']
			}
		]
	},
	{
		id: 'apps.delivery',
		title: 'Delivery',
		type: 'collapse',
		icon: 'lucide:truck',
		auth: ['admin', 'perm:inventory.view'],
		children: [
			{
				id: 'apps.delivery.packing-boxes',
				title: 'Packing Entry Boxes',
				type: 'item',
				url: '/apps/delivery/packing-boxes',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.delivery.pre-delivery',
				title: 'Pre Delivery',
				type: 'item',
				url: '/apps/delivery/pre-delivery',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.delivery.customer-dc',
				title: 'Delivery',
				type: 'item',
				url: '/apps/delivery/customer-dc',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.delivery.job-work',
				title: 'Job Work Challan',
				type: 'item',
				url: '/apps/delivery/job-work',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			}
		]
	},
	{
		id: 'apps.sales',
		title: 'Sales',
		type: 'collapse',
		icon: 'lucide:receipt',
		auth: ['admin', 'perm:customers.view'],
		children: [
			{
				id: 'apps.sales.pre-dc',
				title: 'Pre DC',
				type: 'item',
				url: '/apps/delivery/pre-delivery',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.sales.dc',
				title: 'DC',
				type: 'item',
				url: '/apps/delivery/customer-dc',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.sales.print-dc',
				title: 'Print DC',
				type: 'item',
				url: '/apps/delivery/customer-dc',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.sales.create-invoice',
				title: 'Create Invoice',
				type: 'item',
				url: '/apps/sales/create-invoice-from-deliveries',
				end: true,
				auth: ['admin', 'perm:customers.view']
			},
			{
				id: 'apps.sales.manage-invoices',
				title: 'Manage Invoices',
				type: 'item',
				url: '/apps/sales/invoices',
				end: true,
				auth: ['admin', 'perm:customers.view']
			},
			{
				id: 'apps.sales.print-invoice',
				title: 'Print Invoice',
				type: 'item',
				url: '/apps/sales/print-invoices',
				end: true,
				auth: ['admin', 'perm:customers.view']
			}
		]
	},
	{
		id: 'apps.inventory',
		title: 'Inventory',
		type: 'collapse',
		icon: 'lucide:warehouse',
		auth: ['admin', 'perm:inventory.view'],
		children: [
			{
				id: 'apps.inventory.warehouses',
				title: 'Warehouses',
				type: 'item',
				url: '/apps/inventory/warehouses',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.inventory.departments',
				title: 'Departments',
				type: 'item',
				url: '/apps/inventory/departments',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.inventory.access',
				title: 'Employee Access',
				type: 'item',
				url: '/apps/inventory/access',
				end: true,
				auth: ['admin']
			},
			{
				id: 'apps.inventory.transfers',
				title: 'Stock Transfers',
				type: 'item',
				url: '/apps/inventory/transfers',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.inventory.opening-stock',
				title: 'Opening Stock',
				type: 'item',
				url: '/apps/inventory/opening-stock',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			},
			{
				id: 'apps.inventory.reports',
				title: 'Reports',
				type: 'collapse',
				auth: ['admin', 'perm:inventory.view'],
				children: [
					{ id: 'apps.inventory.reports.aging',      title: 'Aging Report',    type: 'item', url: '/apps/inventory/reports/aging',      end: true, auth: ['admin', 'perm:inventory.view'] },
					{ id: 'apps.inventory.reports.dept-stock', title: 'Dept Stock',      type: 'item', url: '/apps/inventory/reports/dept-stock',  end: true, auth: ['admin', 'perm:inventory.view'] },
					{ id: 'apps.inventory.reports.wh-stock',   title: 'Warehouse Stock', type: 'item', url: '/apps/inventory/reports/wh-stock',    end: true, auth: ['admin', 'perm:inventory.view'] },
					{ id: 'apps.inventory.reports.packing',    title: 'Packing Stock',   type: 'item', url: '/apps/inventory/reports/packing',     end: true, auth: ['admin', 'perm:inventory.view'] },
					{ id: 'apps.inventory.reports.box-wise',   title: 'Box Wise',        type: 'item', url: '/apps/inventory/reports/box-wise',    end: true, auth: ['admin', 'perm:inventory.view'] },
					{ id: 'apps.inventory.reports.grn',        title: 'GRN Register',    type: 'item', url: '/apps/inventory/reports/grn',         end: true, auth: ['admin', 'perm:inventory.view'] },
					{ id: 'apps.inventory.reports.ledger',     title: 'Stock Ledger',    type: 'item', url: '/apps/inventory/reports/ledger',      end: true, auth: ['admin', 'perm:inventory.view'] },
					{ id: 'apps.inventory.reports.dead-stock', title: 'Dead Stock',      type: 'item', url: '/apps/inventory/reports/dead-stock',  end: true, auth: ['admin', 'perm:inventory.view'] }
				]
			},
			{
				id: 'apps.inventory.advanced-stock',
				title: 'Advanced Stock Report',
				type: 'item',
				url: '/apps/inventory/advanced-stock',
				end: true,
				auth: ['admin', 'perm:inventory.view']
			}
		]
	},
	{
		id: 'customers',
		title: 'Customers',
		type: 'collapse',
		icon: 'lucide:user-check',
		auth: ['admin', 'perm:customers.view'],
		children: [
			{
				id: 'customers.list',
				title: 'Manage Customers',
				type: 'item',
				url: '/apps/customers/list',
				end: true,
				auth: ['admin', 'perm:customers.view']
			},
			{
				id: 'customers.rate-master',
				title: 'Rate Master',
				type: 'item',
				url: '/apps/customer-rates/list',
				end: true,
				auth: ['admin', 'perm:customers.view']
			},
			{
				id: 'customers.sales-orders',
				title: 'Sales Orders',
				type: 'item',
				url: '/apps/sales-orders/list',
				end: true,
				auth: ['admin', 'perm:customers.view']
			},
			{
				id: 'customers.proforma-invoices',
				title: 'Proforma Invoices',
				type: 'item',
				url: '/apps/proforma-invoices/list',
				end: true,
				auth: ['admin', 'perm:customers.view']
			}
		]
	},
	{
		id: 'suppliers',
		title: 'Suppliers',
		translate: 'SUPPLIERS',
		type: 'collapse',
		icon: 'lucide:users',
		auth: ['admin', 'perm:suppliers.view'],
		children: [
			{
				id: 'suppliers.list',
				title: 'Manage Suppliers',
				type: 'item',
				url: '/apps/suppliers/list',
				end: true,
				auth: ['admin', 'perm:suppliers.view']
			},
			{
				id: 'suppliers.rate-master',
				title: 'Rate Master',
				type: 'item',
				url: '/apps/supplier-rates/list',
				end: true,
				auth: ['admin', 'perm:suppliers.view']
			}
		]
	},
	{
		id: 'jobwork',
		title: 'Job Work',
		type: 'collapse',
		icon: 'lucide:hammer',
		url: '/apps/jobwork/overview',
		auth: ['admin', 'perm:jobwork.view'],
		children: [
			{
				id: 'jobwork.overview',
				title: 'Overview & Charts',
				type: 'item',
				icon: 'lucide:bar-chart-3',
				url: '/apps/jobwork/overview',
				end: true,
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.external',
				title: '1. External Job Work',
				type: 'item',
				icon: 'lucide:building-2',
				url: '/apps/jobwork/orders?mode=external',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.internal',
				title: '2. Internal Job Work',
				type: 'item',
				icon: 'lucide:factory',
				url: '/apps/jobwork/orders?mode=internal',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.orders.new',
				title: 'New Job Work Order',
				type: 'item',
				icon: 'lucide:plus-circle',
				url: '/apps/jobwork/orders/new',
				end: true,
				auth: ['admin', 'perm:jobwork.order.create']
			},
			{
				id: 'jobwork.orders',
				title: 'All Job Work Orders',
				type: 'item',
				icon: 'lucide:clipboard-list',
				url: '/apps/jobwork/orders',
				end: true,
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.assignments',
				title: 'Worker Assignments',
				type: 'item',
				icon: 'lucide:hard-hat',
				url: '/apps/jobwork/operations?tab=assignments',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.issues',
				title: 'Outward Issue DCs',
				type: 'item',
				icon: 'lucide:truck',
				url: '/apps/jobwork/operations?tab=issues',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.receipts',
				title: 'Inward Receipt DCs',
				type: 'item',
				icon: 'lucide:package-check',
				url: '/apps/jobwork/operations?tab=receipts',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.sheets',
				title: 'Cutting Job Sheets',
				type: 'item',
				icon: 'lucide:scissors',
				url: '/apps/jobwork/operations?tab=sheets',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.shortages',
				title: 'Shortages & Waivers',
				type: 'item',
				icon: 'lucide:alert-triangle',
				url: '/apps/jobwork/operations?tab=shortages',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.bills',
				title: 'Worker Bills & Payouts',
				type: 'item',
				icon: 'lucide:receipt',
				url: '/apps/jobwork/operations?tab=bills',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.delivery-dc',
				title: 'Delivery Job Work DCs',
				type: 'item',
				icon: 'lucide:file-symlink',
				url: '/apps/delivery/job-work',
				auth: ['admin', 'perm:jobwork.view']
			},
			{
				id: 'jobwork.masters',
				title: 'Job Work Masters',
				type: 'item',
				icon: 'lucide:sliders-horizontal',
				url: '/apps/jobwork/masters',
				end: true,
				auth: ['admin', 'perm:jobwork.view']
			}
		]
	},

	{
		id: 'apps.accounting',
		title: 'Accounts',
		translate: 'ACCOUNTS',
		type: 'collapse',
		icon: 'lucide:book-open',
		url: 'apps/accounting/approved-purchase-invoices',
		auth: ['admin', 'perm:accounts.view'],
		children: [
			{
				id: 'apps.accounts.payment-report',
				title: 'Payments Report',
				type: 'item',
				url: '/apps/accounting/payment-report',
				end: false,
				auth: ['admin', 'perm:accounts.payment-report.view']
			},
			{
				id: 'apps.accounts.payment',
				title: 'Approved Payments',
				type: 'item',
				url: '/apps/accounting/approved-purchase-invoices',
				auth: ['admin', 'perm:accounts.payment.view'],
				end: false
			},
			{
				id: 'apps.accounts.due-bills-report',
				title: 'Due Bills Report',
				type: 'item',
				url: '/apps/accounting/due-bills-report',
				auth: ['admin', 'perm:accounts.due-bills-report.view'],
				end: false
			},
			{
				id: 'apps.accounts.aging-report',
				title: 'Aging Report',
				type: 'item',
				url: '/apps/accounting/aging-report',
				auth: ['admin', 'perm:accounts.aging-report.view'],
				end: false
			},
			{
				id: 'apps.accounts.supplier-outstanding',
				title: 'Supplier Outstanding',
				type: 'item',
				url: '/apps/accounting/supplier-outstanding-report',
				auth: ['admin', 'perm:accounts.supplier-outstanding.view'],
				end: true
			},
			{
				id: 'apps.accounts.payment-register',
				title: 'Payment Register',
				type: 'item',
				url: '/apps/accounting/payment-register',
				auth: ['admin', 'perm:accounts.view'],
				end: true
			},
			{
				id: 'apps.accounts.rejected-payments',
				title: 'Rejected Payments',
				type: 'item',
				url: '/apps/purchases/rejected-payments',
				auth: ['admin', 'perm:purchase-invoices.payment-approval'],
				end: true
			},
			{
				id: 'apps.accounts.financial-years',
				title: 'Financial Years',
				type: 'item',
				url: '/apps/accounting/financial-years',
				auth: ['admin'],
				end: true
			}
		]
	},
	{
		id: 'apps.admin',
		title: 'Administration',
		type: 'collapse',
		icon: 'lucide:settings',
		auth: ['admin'],
		children: [
			{
				id: 'users',
				title: 'Users',
				translate: 'USERS',
				type: 'item',
				icon: 'lucide:user',
				url: 'apps/users',
				auth: ['admin', 'perm:users.view']
			},
			{
				id: 'roles',
				title: 'Roles',
				translate: 'ROLES',
				type: 'item',
				icon: 'lucide:shield',
				url: 'apps/roles',
				auth: ['admin', 'perm:roles.view']
			},
			{
				id: 'companies',
				title: 'Companies',
				type: 'item',
				icon: 'lucide:building-2',
				url: 'apps/companies',
				auth: ['superuser']
			}
		]
	}
];

export default navigationConfig;
