import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { GraduationCap, ShieldCheck, BookOpen, User, LogIn } from "lucide-react";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

const roles: { value: UserRole; label: string; icon: React.ElementType; desc: string }[] = [
  { value: "admin", label: "Administrador", icon: ShieldCheck, desc: "Gestión total de la plataforma" },
  { value: "docente", label: "Docente", icon: BookOpen, desc: "Gestión de cursos y calificaciones" },
  { value: "estudiante", label: "Estudiante", icon: User, desc: "Acceso a cursos y materiales" },
];

const defaultCredentials: Record<UserRole, { email: string; password: string }> = {
  admin: { email: "admin@lms.edu", password: "Admin12345" },
  docente: { email: "docente@lms.edu", password: "Docente12345" },
  estudiante: { email: "estudiante@lms.edu", password: "Estudiante12345" },
};

const Login = () => {
  const [selectedRole, setSelectedRole] = useState<UserRole>("estudiante");
  const [email, setEmail] = useState(defaultCredentials.estudiante.email);
  const [password, setPassword] = useState(defaultCredentials.estudiante.password);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setEmail(defaultCredentials[role].email);
    setPassword(defaultCredentials[role].password);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const finalEmail = email.trim() || defaultCredentials[selectedRole].email;
      const finalPassword = password.trim() || defaultCredentials[selectedRole].password;
      await login(finalEmail, finalPassword, selectedRole);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-2">
            <GraduationCap className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-display font-bold text-foreground">EduPlatform</h1>
          <p className="text-muted-foreground text-sm">Sistema de Gestión de Aprendizaje</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {roles.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => handleRoleChange(r.value)}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-all text-xs ${
                selectedRole === r.value
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40"
              }`}
            >
              <r.icon className="w-5 h-5" />
              <span className="font-medium">{r.label}</span>
            </button>
          ))}
        </div>

        <Card className="border-border shadow-lg">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={`${selectedRole}@lms.edu`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full gap-2" disabled={loading}>
                <LogIn className="w-4 h-4" />
                {loading ? "Ingresando..." : "Ingresar"}
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                Si el usuario no existe, se crea automaticamente con el rol seleccionado.
              </p>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default Login;
