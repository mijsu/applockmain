
import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Baby, User } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [pairingCode, setPairingCode] = useState("");
  const [childName, setChildName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [role, setRole] = useState<"child" | "parent" | null>(null);
  const { toast } = useToast();

  const handlePairing = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Generate a unique child ID
      const childUid = `child_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      try {
        // Try to store in Firestore if available
        await setDoc(doc(db, "children", childUid), {
          uid: childUid,
          name: childName,
          pairingCode: pairingCode,
          pairedAt: new Date().toISOString(),
          isActive: true
        });
      } catch (firebaseError) {
        console.log("Firebase not available, using localStorage only");
      }

      // Store locally
      localStorage.setItem("childUid", childUid);
      localStorage.setItem("childName", childName);
      localStorage.setItem("pairingCode", pairingCode);
      localStorage.setItem("isPaired", "true");

      toast({
        title: "Successfully paired!",
        description: `Welcome ${childName}! You can now access your apps.`,
      });

      setLocation("/");
    } catch (error) {
      console.error("Pairing error:", error);
      toast({
        title: "Pairing failed",
        description: "Please check your pairing code and try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkipPairing = async () => {
    setIsLoading(true);
    try {
      const childUid = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      localStorage.setItem("childUid", childUid);
      localStorage.setItem("childName", "Guest");
      localStorage.setItem("isPaired", "false");

      setLocation("/");
    } catch (error) {
      console.error("Session error:", error);
      toast({
        title: "Error",
        description: "Failed to start session. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleParentLogin = () => {
    // For now, just redirect to a parent dashboard (you can build this later)
    localStorage.setItem("userRole", "parent");
    toast({
      title: "Parent mode activated",
      description: "Parent dashboard coming soon!",
    });
    // You can create a parent dashboard route later
    window.location.href = "https://console.firebase.google.com/project/test123-3a081/firestore";
  };

  if (!role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl">👶 Kids Control</CardTitle>
            <CardDescription>Select your role to continue</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={() => setRole("child")}
              className="w-full h-24 text-lg flex flex-col gap-2"
              variant="outline"
            >
              <Baby className="h-8 w-8" />
              I'm a Child
            </Button>
            <Button
              onClick={() => setRole("parent")}
              className="w-full h-24 text-lg flex flex-col gap-2"
              variant="outline"
            >
              <User className="h-8 w-8" />
              I'm a Parent
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (role === "parent") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl">👨‍👩‍👧‍👦 Parent Login</CardTitle>
            <CardDescription>Access parent controls and monitoring</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleParentLogin}
              className="w-full"
            >
              Access Firebase Console
            </Button>
            <Button
              variant="outline"
              onClick={() => setRole(null)}
              className="w-full"
            >
              Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">👶 Child Login</CardTitle>
          <CardDescription>Pair this device with your parent's account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePairing} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="childName">Your Name</Label>
              <Input
                id="childName"
                placeholder="Enter your name"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pairingCode">Pairing Code</Label>
              <Input
                id="pairingCode"
                placeholder="Enter 6-digit code from parent"
                value={pairingCode}
                onChange={(e) => setPairingCode(e.target.value)}
                maxLength={6}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Pairing...
                </>
              ) : (
                "Pair Device"
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleSkipPairing}
              disabled={isLoading}
            >
              Continue Without Pairing
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setRole(null)}
              className="w-full"
            >
              Back to Role Selection
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
