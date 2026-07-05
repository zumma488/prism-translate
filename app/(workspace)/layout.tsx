import { TranslationWorkspaceShell } from '@/features/translation/components/TranslationWorkspaceShell';

export default function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <TranslationWorkspaceShell>{children}</TranslationWorkspaceShell>;
}
