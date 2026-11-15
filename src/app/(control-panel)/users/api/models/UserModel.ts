import _ from 'lodash';
import { PartialDeep } from 'type-fest';
import { User } from '../types';

const UserModel = (data: PartialDeep<User>): User => {
	const user = _.defaultsDeep(data || {}, {
		id: '',
		username: '',
		password: '',
		first_name: '',
		last_name: '',
		email: '',
		full_name: '',
		role: 0,
		role_name: null,
		role_display: null,
		regions: [],
		region_names: [],
		phone_number: '',
		address: '',
		points: 0,
		business_profile: null,
		is_active: true,
		date_joined: new Date().toISOString(),
		last_login: null,
		company_ids: [],
		company_role_map: {}
	}) as User;

	return user;
};

export default UserModel;
