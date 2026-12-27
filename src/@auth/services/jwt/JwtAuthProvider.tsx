import { useState, useEffect, useCallback, useMemo, useImperativeHandle } from 'react';
import { FuseAuthProviderComponentProps, FuseAuthProviderState } from '@fuse/core/FuseAuthProvider/types/FuseAuthTypes';
import useLocalStorage from '@fuse/hooks/useLocalStorage';
import { authRefreshToken, authSignIn, authSignInWithToken, authSignUp, authUpdateDbUser } from '@auth/authApi';
import { User } from '../../user';
import { removeGlobalHeaders, setGlobalHeaders } from '@/utils/api';
import { isTokenValid } from './utils/jwtUtils';
import JwtAuthContext from '@auth/services/jwt/JwtAuthContext';
import { JwtAuthContextType } from '@auth/services/jwt/JwtAuthContext';
import { HTTPError } from 'ky';
import { useQueryClient } from '@tanstack/react-query';

export type JwtSignInPayload = {
	email: string;
	password: string;
};

export type JwtSignUpPayload = {
	displayName: string;
	email: string;
	password: string;
};

function normalizeUser(raw: unknown): User {
	const u = raw as Record<string, unknown>;
	return {
		...u,
		displayName: (u['displayName'] as string) || (u['full_name'] as string) || (u['username'] as string) || ''
	} as User;
}

function JwtAuthProvider(props: FuseAuthProviderComponentProps) {
	const { ref, children, onAuthStateChanged } = props;
	const queryClient = useQueryClient();

	const {
		value: tokenStorageValue,
		setValue: setTokenStorageValue,
		removeValue: removeTokenStorageValue
	} = useLocalStorage<string>('jwt_access_token');

	/**
	 * Fuse Auth Provider State
	 */
	const [authState, setAuthState] = useState<FuseAuthProviderState<User>>({
		authStatus: 'configuring',
		isAuthenticated: false,
		user: null
	});

	/**
	 * Watch for changes in the auth state
	 * and pass them to the FuseAuthProvider
	 */
	useEffect(() => {
		if (onAuthStateChanged) {
			onAuthStateChanged(authState);
		}
	}, [authState, onAuthStateChanged]);

	/**
	 * Attempt to auto login with the stored token
	 */
	useEffect(() => {
		const attemptAutoLogin = async () => {
			const accessToken = tokenStorageValue;
			const rawSavedCompanyId = localStorage.getItem('company_id');
			const savedCompanyId =
				rawSavedCompanyId && /^\d+$/.test(rawSavedCompanyId) ? rawSavedCompanyId : null;

			if (isTokenValid(accessToken)) {
				try {
					const response = await authSignInWithToken(accessToken, savedCompanyId ?? undefined);
					const userData = normalizeUser(await response.json());

					const validCompanyIds = new Set((userData.companies ?? []).map((c) => String(c.id)));
					const resolvedCompanyId =
						(savedCompanyId && validCompanyIds.has(savedCompanyId) ? savedCompanyId : null) ??
						(userData.default_company?.id ? String(userData.default_company.id) : null) ??
						(userData.companies?.[0]?.id ? String(userData.companies[0].id) : null);

					if (resolvedCompanyId) {
						localStorage.setItem('company_id', resolvedCompanyId);
					} else {
						localStorage.removeItem('company_id');
					}

					setGlobalHeaders({
						Authorization: `Bearer ${accessToken}`,
						...(resolvedCompanyId ? { 'X-Company-ID': resolvedCompanyId } : {})
					});
					return userData;
				} catch (error) {
					if (error instanceof HTTPError) {
						console.error('Auto login failed:', error.response.status);
					}

					return false;
				}
			}

			return false;
		};

		if (!authState.isAuthenticated) {
			attemptAutoLogin().then((userData) => {
				if (userData) {
					setAuthState({
						authStatus: 'authenticated',
						isAuthenticated: true,
						user: userData
					});
				} else {
					removeTokenStorageValue();
					removeGlobalHeaders(['Authorization']);
					setAuthState({
						authStatus: 'unauthenticated',
						isAuthenticated: false,
						user: null
					});
				}
			});
		}
		// eslint-disable-next-line
	}, [authState.isAuthenticated]);

	/**
	 * Sign in
	 */
	const signIn: JwtAuthContextType['signIn'] = useCallback(
		async (credentials) => {
			try {
				const session = await authSignIn(credentials);
				setAuthState({
					authStatus: 'authenticated',
					isAuthenticated: true,
					user: normalizeUser(session.user)
				});
				setTokenStorageValue(session.access_token);

				const resolvedCompanyId =
					(session?.user?.default_company?.id ? String(session.user.default_company.id) : null) ??
					(session?.user?.companies?.[0]?.id ? String(session.user.companies[0].id) : null);

				if (resolvedCompanyId) {
					localStorage.setItem('company_id', resolvedCompanyId);
				} else {
					localStorage.removeItem('company_id');
				}

				setGlobalHeaders({
					Authorization: `Bearer ${session.access_token}`,
					...(resolvedCompanyId ? { 'X-Company-ID': resolvedCompanyId } : {})
				});
				// Clear stale query cache so dashboard re-fetches with new auth headers
				queryClient.clear();
				return session;
			} catch (error) {
				if (error instanceof HTTPError) {
					const data = await error.response.json();

					// 🔥 rethrow with parsed backend payload
					throw {
						status: error.response.status,
						data
					};
				}

				throw error;
			}
		},
		[setTokenStorageValue, queryClient]
	);

	/**
	 * Sign up
	 */
	const signUp: JwtAuthContextType['signUp'] = useCallback(
		async (data) => {
			try {
				const session = await authSignUp(data);
				setAuthState({
					authStatus: 'authenticated',
					isAuthenticated: true,
					user: session.user
				});
				setTokenStorageValue(session.access_token);
				setGlobalHeaders({ Authorization: `Bearer ${session.access_token}` });
				return session;
			} catch (error) {
				if (error instanceof HTTPError) {
					console.error('Sign up failed:', error.response.status);
				}

				throw error;
			}
		},
		[setTokenStorageValue]
	);

	/**
	 * Sign out
	 */
	const signOut: JwtAuthContextType['signOut'] = useCallback(() => {
		removeTokenStorageValue();
		removeGlobalHeaders(['Authorization']);
		localStorage.removeItem('company_id');
		localStorage.removeItem('selected_financial_year');
		// Clear all cached query data to prevent leaking data between sessions
		queryClient.clear();
		setAuthState({
			authStatus: 'unauthenticated',
			isAuthenticated: false,
			user: null
		});
	}, [removeTokenStorageValue, queryClient]);

	/**
	 * Update user
	 */
	const updateUser: JwtAuthContextType['updateUser'] = useCallback(async (_user) => {
		try {
			const response = await authUpdateDbUser(_user);
			return response;
		} catch (error) {
			if (error instanceof HTTPError) {
				console.error('Update user failed:', error.response.status);
			}

			throw error;
		}
	}, []);

	/**
	 * Refresh access token
	 */
	const refreshToken: JwtAuthContextType['refreshToken'] = useCallback(async () => {
		try {
			const response = await authRefreshToken();
			return response;
		} catch (error) {
			if (error instanceof HTTPError) {
				console.error('Token refresh failed:', error.response.status);
			}

			throw error;
		}
	}, []);

	/**
	 * Auth Context Value
	 */
	const authContextValue = useMemo(
		() =>
			({
				...authState,
				signIn,
				signUp,
				signOut,
				updateUser,
				refreshToken
			}) as JwtAuthContextType,
		[authState, signIn, signUp, signOut, updateUser, refreshToken]
	);

	/**
	 * Expose methods to the FuseAuthProvider
	 */
	useImperativeHandle(ref, () => ({
		signOut,
		updateUser
	}));

	/**
	 * Intercept fetch requests to refresh the access token
	 */
	const interceptFetch = useCallback(() => {
		const { fetch: originalFetch } = window;

		window.fetch = async (...args) => {
			const [resource, config] = args;
			try {
				const response = await originalFetch(resource, config);
				const newAccessToken = response.headers.get('New-Access-Token');

				if (newAccessToken) {
					setGlobalHeaders({ Authorization: `Bearer ${newAccessToken}` });
					setTokenStorageValue(newAccessToken);
				}

				if (response.status === 401) {
					signOut();
					console.error('Unauthorized request. User was signed out.');
				}

				return response;
			} catch (error) {
				if (error instanceof HTTPError && error.response.status === 401) {
					signOut();
					console.error('Unauthorized request. User was signed out.');
				}

				throw error;
			}
		};
	}, [setTokenStorageValue, signOut]);

	useEffect(() => {
		if (authState.isAuthenticated) {
			interceptFetch();
		}
	}, [authState.isAuthenticated, interceptFetch]);

	return <JwtAuthContext value={authContextValue}>{children}</JwtAuthContext>;
}

export default JwtAuthProvider;
