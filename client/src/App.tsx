import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Login from "@/pages/Login";
import ParentDashboard from "@/pages/ParentDashboard";
import { useEffect } from "react";
import { useLocation } from "wouter";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Add connection status check
    console.log('Checking auth state...');
    const checkAuth = async () => {
      try {
    const childUid = localStorage.getItem("childUid");
    const isPaired = localStorage.getItem("isPaired");
    const userRole = localStorage.getItem("userRole");

    if (userRole === "parent") {
      return;
    }

    if (!childUid || !isPaired) {
      console.log('No auth found, redirecting to login');
      setLocation("/login");
    } else {
      console.log('Auth found:', { childUid, isPaired, userRole });
    }
    } catch (error) {
      console.error('Auth check error:', error);
      setLocation("/login");
    }
  };
  checkAuth();
  }, [setLocation]);

  return <>{children}</>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/parent" component={ParentDashboard} />
        <Route path="/">
          <AuthGuard>
            <Dashboard />
          </AuthGuard>
        </Route>
        <Route component={NotFound} />
      </Switch>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;