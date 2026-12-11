/**
 * =====================================================
 * PAYPAL CONFIGURATION & AUTHENTICATION
 * =====================================================
 * This module handles PayPal API configuration and
 * OAuth2 token generation for secure API access.
 * =====================================================
 */

// ==================== DEPENDENCIES ====================
import axios from "axios";

// ==================== PAYPAL CONFIGURATION ====================
/**
 * PayPal API Configuration Object
 * Contains credentials and base URL from environment variables
 */
const paypal = {
    clientId: process.env.PAYPAL_CLIENT_ID,       // PayPal Client ID
    clientSecret: process.env.PAYPAL_SECRET,      // PayPal Client Secret
    baseUrl: process.env.PAYPAL_BASE_URL,         // PayPal API Base URL (sandbox or live)
};


// ==================== AUTHENTICATION FUNCTIONS ====================

/**
 * Get PayPal OAuth2 Access Token
 * 
 * This function authenticates with PayPal's OAuth2 service
 * and retrieves an access token for making API requests.
 * 
 * @returns {Promise<string>} Access token for PayPal API
 * @throws {Error} If authentication fails
 * 
 * @example
 * const token = await getAccessToken();
 * // Use token in Authorization header: `Bearer ${token}`
 */
export const getAccessToken = async() => {
    try {
        // Step 1: Make POST request to PayPal OAuth2 token endpoint
        const response = await axios.post(
            `${paypal.baseUrl}/v1/oauth2/token`,           // OAuth2 endpoint
            "grant_type=client_credentials",               // Grant type for server-to-server auth
            {
                // HTTP Basic Authentication using client credentials
                auth: {
                    username: paypal.clientId,              // Client ID as username
                    password: paypal.clientSecret           // Client Secret as password
                },
                // Request headers
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"  // Required content type
                }
            }
        );

        // Step 2: Extract and return access token from response
        return response.data.access_token;

    } catch(error) {
        // Error handling and logging
        console.error("Error in fetching access token:", error.message);
        
        // Re-throw error for upstream error handling
        throw error;
    }
};


// ==================== EXPORTS ====================
export default paypal;  // Default export: configuration object
