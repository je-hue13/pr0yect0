import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description?: string;
  trend?: string;
}

const StatCard = ({ title, value, icon: Icon, description, trend }: StatCardProps) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
            <p className="text-2xl font-bold font-display text-foreground">{value}</p>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
            {trend && <p className="text-xs font-medium text-primary">{trend}</p>}
          </div>
          <div className="p-2.5 rounded-lg bg-accent">
            <Icon className="w-5 h-5 text-accent-foreground" />
          </div>
        </div>
      </CardContent>
    </Card>
  </motion.div>
);

export default StatCard;
