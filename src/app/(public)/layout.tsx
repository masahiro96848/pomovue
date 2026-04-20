import { GuestOnly } from "@/features/auth/components/GuestOnly";
import { AuthProvider } from "@/providers/AuthProvider";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <GuestOnly>{children}</GuestOnly>
    </AuthProvider>
  );
}
