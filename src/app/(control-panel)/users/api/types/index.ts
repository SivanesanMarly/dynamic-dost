// -------------------------------
// Role
// -------------------------------
export interface Role {
	id: number;
	name: string;
	display_name?: string;
	description?: string;
	company_id?: number;
	company_name?: string;
	permissions?: Record<string, unknown>;
	is_active: boolean;
	created_at: string;
}

// -------------------------------
// Region
// -------------------------------
export interface Region {
	id: number;
	name: string;
	code?: string;
	state?: string;
	country: string;
	is_active: boolean;
	user_count?: number;
	business_count?: number;
	created_at?: string;
}

// -------------------------------
// BusinessProfile
// -------------------------------
export interface BusinessType {
	id: number;
	name: string;
}
export interface BusinessProfile {
	id: number;
	user: number; // user ID
	business_name: string;
	business_type: 'proprietorship' | 'partnership' | 'private_limited' | 'public_limited' | 'llp';
	contact_person?: string;
	gst_number?: string;
	pan_number?: string;
	registration_number?: string;
	address_line1?: string;
	address_line2?: string;
	city?: string;
	state?: string;
	pincode?: string;
	country: string;
	phone?: string;
	email?: string;
	website?: string;
	bank_name?: string;
	account_number?: string;
	ifsc_code?: string;
	branch_name?: string;
	established_year?: number;
	annual_turnover?: number;
	employee_count?: number;
	is_verified: boolean;
	verified_date?: string;
	verified_by?: number;
	regions?: Region[];
	region_names?: string[];
	created_at: string;
	updated_at: string;
}

// -------------------------------
// User
// -------------------------------
export interface User {
	id: string;
	username: string;
	password?: string;
	email?: string;
	first_name?: string;
	last_name?: string;
	full_name?: string;
	role?: number;
	roles?: Role[];
	role_name?: string | null;
	role_display?: string | null;
	regions?: Region[];
	region_names?: string[];
	phone_number?: string;
	address?: string;
	points: number;
	business_profile?: BusinessProfile | null;
	is_active: boolean;
	date_joined: string;
	last_login?: string | null;
	total_earned_points?: number;
	total_redeemed_points?: number;
	balance_points?: number;
	companies?: { id: number; name: string }[];
	company_ids?: number[];
	company_role_map?: Record<string, number | null>;
}
