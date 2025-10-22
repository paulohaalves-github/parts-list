import DevolverPecas from "@/app/components/DevolverPecas";
import ProtectedRoute from '@/app/components/ProtectedRoute'

// pages/sobre.jsx
export default function Sobre() {
  return (
     <ProtectedRoute allowedRoles={['estoque','superadmin']}>
        <div>
          <DevolverPecas/>
        </div>
     </ProtectedRoute>
    
  );
}
