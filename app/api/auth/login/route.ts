import { NextRequest } from "next/server";
import { POST as adminLogin } from "../customer/login/route";

export async function POST(req: NextRequest) {
  return adminLogin(req);
}
