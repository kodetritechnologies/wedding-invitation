import { NextRequest } from "next/server";
import { GET as adminMe, PATCH as adminUpdateMe } from "../customer/me/route";

export async function GET(req: NextRequest) {
  return adminMe(req);
}

export async function PATCH(req: NextRequest) {
  return adminUpdateMe(req);
}
