import LiberarPecas from "@/app/components/LiberarPecas";
import ProtectedRoute from '@/app/components/ProtectedRoute'


// pages/sobre.jsx
export default function Sobre() {
  return (
    <ProtectedRoute allowedRoles={['estoque', 'superadmin']}>
          <div>
            <LiberarPecas/>
          </div>
    </ProtectedRoute>

  );
}
