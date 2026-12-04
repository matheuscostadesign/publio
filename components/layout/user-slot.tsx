import { getSessionState } from "@/modules/auth/session";
import { UserMenu } from "@/components/layout/user-menu";

export async function UserSlot() {
  const { user, dbConfigured } = await getSessionState();
  return <UserMenu user={user} dbConfigured={dbConfigured} />;
}
