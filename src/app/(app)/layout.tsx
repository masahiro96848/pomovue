import { AppLayout } from "@/components/layouts/AppLayout";
import { RequireAuth } from "@/features/auth/components/RequireAuth";
import { AuthProvider } from "@/providers/AuthProvider";

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <RequireAuth>
        <AppLayout>{children}</AppLayout>
      </RequireAuth>
    </AuthProvider>
  );
}
