'use client';

import { VendorRegister } from '@/features/vendor/components/VendorRegister';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorRegisterPage() {
  useRequireRole('vendor');
  return <VendorRegister />;
}
