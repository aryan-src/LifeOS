import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In | Stash',
  description: 'Sign in to your private Stash workspace. Protected by Row-Level Security.',
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
