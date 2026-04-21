import { AppLayout } from "@/components/layouts/AppLayout";
import { AuthProvider } from "@/providers/AuthProvider";

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AppLayout>{children}</AppLayout>
    </AuthProvider>
  );
}
