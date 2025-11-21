import { Link } from "react-router-dom";
import { LucideIcon } from "lucide-react";

interface CategoryButtonProps {
  icon: LucideIcon;
  label: string;
  to: string;
  description?: string;
}

const CategoryButton = ({ icon: Icon, label, to, description }: CategoryButtonProps) => {
  return (
    <Link
      to={to}
      className="group bg-card rounded-2xl p-6 shadow-soft hover:shadow-medium transition-all duration-200 hover:-translate-y-1 border border-border"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors">
          <Icon className="h-8 w-8 text-primary" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-lg text-foreground">{label}</h3>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
      </div>
    </Link>
  );
};

export default CategoryButton;
