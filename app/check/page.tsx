import type { Metadata } from 'next';
import { RegisterForm } from '@/components/register-form';

export const metadata: Metadata = {
  title: 'Check a doctor’s registration in India',
  description: 'Compare a doctor’s name and registration number with the Indian Medical Register kept by the National Medical Commission.',
};

export default function Page() {
  return <RegisterForm />;
}
