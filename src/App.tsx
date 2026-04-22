import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppLayout from "@/components/AppLayout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Cursos from "@/pages/Cursos";
import CursoDetalle from "@/pages/CursoDetalle";
import Tareas from "@/pages/Tareas";
import Calificaciones from "@/pages/Calificaciones";
import Examenes from "@/pages/Examenes";
import Foro from "@/pages/Foro";
import Calendario from "@/pages/Calendario";
import Reuniones from "@/pages/Reuniones";
import Chat from "@/pages/Chat";
import Unauthorized from "@/pages/Unauthorized";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 1000 * 60 * 5 },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <Routes>
            {/* Públicas */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Protegidas */}
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/cursos" element={<Cursos />} />
              <Route path="/cursos/:courseId" element={<CursoDetalle />} />
              <Route path="/calificaciones" element={<Calificaciones />} />
              <Route path="/tareas" element={<Tareas />} />
              <Route path="/examenes" element={<Examenes />} />
              <Route path="/calendario" element={<Calendario />} />
              <Route path="/reuniones" element={<Reuniones />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/mensajes" element={<Foro />} />
              <Route path="/certificados" element={<Examenes />} />

              {/* Admin only */}
              <Route path="/usuarios" element={<ProtectedRoute allowedRoles={["admin"]}><Foro /></ProtectedRoute>} />
              <Route path="/reportes" element={<ProtectedRoute allowedRoles={["admin"]}><Calificaciones /></ProtectedRoute>} />
              <Route path="/configuracion" element={<ProtectedRoute allowedRoles={["admin"]}><Cursos /></ProtectedRoute>} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;