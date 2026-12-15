const requiredEnv = (name: string): string => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". Please add it to parcelpro-server/.env.`
    );
  }

  return value;
};

const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === "true";

export const sslcommerzConfig = {
  isSandbox,
  storeId: requiredEnv("SSLCOMMERZ_STORE_ID"),
  storePassword: requiredEnv("SSLCOMMERZ_STORE_PASSWORD"),
  sessionApiUrl: isSandbox
    ? "https://sandbox.sslcommerz.com/gwprocess/v4/api.php"
    : "https://securepay.sslcommerz.com/gwprocess/v4/api.php",
  validationApiUrl: isSandbox
    ? "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php"
    : "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php",
  successUrl: requiredEnv("SSLCOMMERZ_SUCCESS_URL"),
  failUrl: requiredEnv("SSLCOMMERZ_FAIL_URL"),
  cancelUrl: requiredEnv("SSLCOMMERZ_CANCEL_URL"),
  ipnUrl: requiredEnv("SSLCOMMERZ_IPN_URL"),
};
