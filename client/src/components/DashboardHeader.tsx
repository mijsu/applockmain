import { Moon, Sun, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { getAuth, signOut } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";

export default function DashboardHeader() {
  const [isDark, setIsDark] = useState(false);
  const [childName, setChildName] = useState("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const auth = getAuth();

  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains("dark");
    setIsDark(isDarkMode);
    const name = localStorage.getItem("childName") || "Guest";
    setChildName(name);
  }, []);

  const toggleTheme = () => {
    document.documentElement.classList.toggle("dark");
    setIsDark(!isDark);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem("childUid");
      localStorage.removeItem("childName");
      localStorage.removeItem("isPaired");

      toast({
        title: "Logged out",
        description: "You have been logged out successfully.",
      });

      setLocation("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <header className="border-b bg-card">
      <div className="container flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">👶</span>
          <h1 className="text-xl font-bold">Kids Control</h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 mr-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{childName}</span>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}