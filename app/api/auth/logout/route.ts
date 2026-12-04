import { POST as adminLogout } from "../customer/logout/route";

export async function POST() {
  return adminLogout();
}
