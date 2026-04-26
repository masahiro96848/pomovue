import { AuthProvider } from "@shared/providers/AuthProvider";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
