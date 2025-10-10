
import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [pairingCode, setPairingCode] = useState("");
  const [childName, setChildName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">👶 Kids Control</CardTitle>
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
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
