/**
 * Type definitions for the Neon PostgreSQL auth client.
 *
 * These types replace the Base44 auth types during the decoupling process.
 * After full migration, these can be simplified or replaced with native types.
 */

// User type (JSDoc)
/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} email
 * @property {string|null} name
 * @property {'admin'|'seller'|'customer'|'guest'} role
 * @property {string} password_hash
 * @property {Record<string, any>} metadata
 * @property {string} created_at
 * @property {string|null} last_sign_in_at
 * @property {boolean} current_session
 * @property {string|null} last_ip
 * @property {string|null} user_agent
 */

/**
 * @typedef {Object} SignInCredentials
 * @property {string} email
 * @property {string} password
 */

/**
 * @typedef {Object} SignUpData
 * @property {string} email
 * @property {string} password
 * @property {string} name
 * @property {'admin'|'seller'|'customer'|'guest'} [role]
 * @property {Record<string, any>} [metadata]
 */

/**
 * @typedef {Object} AuthResponse
 * @property {User} user
 * @property {string} accessToken
 * @property {number} expiresIn
 */

/**
 * @typedef {Object} AuthError
 * @property {'VALIDATION'|'AUTHENTICATION'|'NOT_FOUND'|'DATABASE_ERROR'|'RATE_LIMITED'} code
 * @property {string} message
 * @property {number} [status]
 */

export {};
