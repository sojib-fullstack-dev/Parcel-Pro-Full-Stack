


const isSandbox =
  process.env.SSLCOMMERZ_IS_SANDBOX === "true";
const storeId = process.env.SSLCOMMERZ_STORE_ID;
const storePassword =
  process.env.SSLCOMMERZ_STORE_PASSWORD;
if (!storeId || !storePassword) {
  throw new Error(
    "SSLCommerz credentials are missing"
  );
}
export const sslcommerzConfig = {
  storeId,
  storePassword,
  sessionApiUrl: isSandbox
    ? "https://sandbox.sslcommerz.com/gwprocess/v4/api.php"
    : "https://securepay.sslcommerz.com/gwprocess/v4/api.php",
  validationApiUrl: isSandbox
    ? "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php"
    : "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php",
  successUrl:
    process.env.SSLCOMMERZ_SUCCESS_URL!,
  failUrl:
    process.env.SSLCOMMERZ_FAIL_URL!,
  cancelUrl:
    process.env.SSLCOMMERZ_CANCEL_URL!,
  ipnUrl:
    process.env.SSLCOMMERZ_IPN_URL!,
};