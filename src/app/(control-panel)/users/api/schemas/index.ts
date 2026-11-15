import { z } from 'zod';

// -------------------------------
// Region
// -------------------------------
export const RegionSchema = z.object({
	id: z.number(),
	name: z.string(),
	code: z.string().optional(),
	state: z.string().optional(),
	country: z.string(),
	is_active: z.boolean()
});

// -------------------------------
// BusinessProfile
// -------------------------------
export const BusinessProfileSchema = z.object({
	id: z.number(),
	user: z.number(),
	business_name: z.string().nonempty('Business name is required'),
	business_type: z.enum(['proprietorship', 'partnership', 'private_limited', 'public_limited', 'llp']),
	contact_person: z.string().optional(),
	gst_number: z.string().optional(),
	pan_number: z.string().optional(),
	registration_number: z.string().optional(),
	address_line1: z.string().optional(),
	address_line2: z.string().optional(),
	city: z.string().optional(),
	state: z.string().optional(),
	pincode: z.string().optional(),
	country: z.string().default('India'),
	phone: z.string().optional(),
	email: z.string().email().optional(),
	website: z.string().optional(),
	bank_name: z.string().optional(),
	account_number: z.string().optional(),
	ifsc_code: z.string().optional(),
	branch_name: z.string().optional(),
	established_year: z.number().optional(),
	annual_turnover: z.number().optional(),
	employee_count: z.number().optional(),
	is_verified: z.boolean().default(false),
	verified_date: z.string().optional(),
	verified_by: z.number().optional(),
	regions: z.array(RegionSchema).optional().default([]),
	region_names: z.array(z.string()).optional().default([]),
	created_at: z.string(),
	updated_at: z.string()
});

// -------------------------------
// Role
// -------------------------------
export const RoleSchema = z.object({
	id: z.number(),
	name: z.string(),
	display_name: z.string().optional(),
	description: z.string().optional(),
	permissions: z.record(z.any()).optional(),
	is_active: z.boolean(),
	created_at: z.string()
});

// -------------------------------
// User
// -------------------------------
export const UserSchema = z.object({
	id: z.string(),
	username: z.string().nonempty('Username is required'),
	password: z.string().optional(),
	first_name: z.string().optional(),
	last_name: z.string().optional(),
	full_name: z.string().optional(),
	email: z.string().email().optional(),
	// role: RoleSchema.optional(),
	role: z.coerce.number().min(1, 'Role is required').optional().nullable(),
	role_name: z.string().optional(),
	role_display: z.string().optional(),
	regions: z.array(RegionSchema).optional().default([]),
	region_names: z.array(z.string()).optional().default([]),
	phone_number: z.string().optional(),
	address: z.string().optional(),
	points: z.number().default(0),
	business_profile: BusinessProfileSchema.optional(),
	is_active: z.boolean().default(true),
	date_joined: z.string().optional(),
	last_login: z.string().nullable().optional(),
	company_ids: z.array(z.number()).optional().default([]),
	company_role_map: z.record(z.number().nullable()).optional().default({}),
});
