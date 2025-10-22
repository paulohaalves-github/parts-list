import RomaneioEditor from "@/app/components/RomaneioEditor";
import ProtectedRoute from '@/app/components/ProtectedRoute'

export default function Romaneio() {
  return (
    <ProtectedRoute allowedRoles={['estoque', 'superadmin']}>
      <div>
        <RomaneioEditor/>
      </div>
    </ProtectedRoute>
  );
}


















