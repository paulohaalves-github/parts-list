
import RomaneioViewer from "@/app/components/RomaneioViewer";
import ProtectedRoute from '@/app/components/ProtectedRoute'

// pages/sobre.jsx
export default function Sobre() {
  return (
    <ProtectedRoute allowedRoles={['estoque']}>
      <div>
        <RomaneioViewer/>
      </div>
    </ProtectedRoute>

  );
}
