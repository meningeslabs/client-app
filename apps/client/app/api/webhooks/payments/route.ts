// Razorpay's dashboard rejects webhook URLs that contain "razorpay", so this
// alias exposes the same handler at a neutral path.
export { POST } from "../razorpay/route";

export const runtime = "nodejs";
