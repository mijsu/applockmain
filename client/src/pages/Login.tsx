
import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { db, auth } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Baby, User } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [pairingCode, setPairingCode] = useState("");
  const [childName, setChildName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [role, setRole] = useState<"child" | "parent" | null>(null);
  const [isParentLogin, setIsParentLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [parentName, setParentName] = useState("");
  const { toast } = useToast();

  const handlePairing = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const childUid = `child_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      try {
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

      localStorage.setItem("childUid", childUid);
      localStorage.setItem("childName", childName);
      localStorage.setItem("pairingCode", pairingCode);
      localStorage.setItem("isPaired", "true");
      localStorage.setItem("userRole", "child");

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
      localStorage.setItem("userRole", "child");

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

  const handleParentSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Generate a 6-digit pairing code
      const newPairingCode = Math.floor(100000 + Math.random() * 900000).toString();

      // Store parent info in Firestore
      await setDoc(doc(db, "parents", user.uid), {
        uid: user.uid,
        name: parentName,
        email: email,
        pairingCode: newPairingCode,
        createdAt: new Date().toISOString(),
        children: []
      });

      localStorage.setItem("parentUid", user.uid);
      localStorage.setItem("parentName", parentName);
      localStorage.setItem("parentPairingCode", newPairingCode);
      localStorage.setItem("userRole", "parent");

      toast({
        title: "Account created!",
        description: `Your pairing code is: ${newPairingCode}. Share this with your child to pair their device.`,
      });

      // Redirect to Firebase console for now (you can build a parent dashboard later)
      window.location.href = "https://console.firebase.google.com/project/test123-3a081/firestore";
    } catch (error: any) {
      console.error("Signup error:", error);
      toast({
        title: "Signup failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleParentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Fetch parent data
      const parentDoc = await import("firebase/firestore").then(m => m.getDoc(doc(db, "parents", user.uid)));
      
      if (parentDoc.exists()) {
        const parentData = parentDoc.data();
        localStorage.setItem("parentUid", user.uid);
        localStorage.setItem("parentName", parentData.name);
        localStorage.setItem("parentPairingCode", parentData.pairingCode);
        localStorage.setItem("userRole", "parent");

        toast({
          title: "Welcome back!",
          description: `Logged in as ${parentData.name}`,
        });

        window.location.href = "https://console.firebase.google.com/project/test123-3a081/firestore";
      } else {
        throw new Error("Parent profile not found");
      }
    } catch (error: any) {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: error.message || "Please check your credentials.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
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
            <CardTitle className="text-3xl">👨‍👩‍👧‍👦 Parent {isParentLogin ? "Login" : "Sign Up"}</CardTitle>
            <CardDescription>
              {isParentLogin ? "Access your parent account" : "Create a parent account to manage your children's devices"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={isParentLogin ? handleParentLogin : handleParentSignup} className="space-y-4">
              {!isParentLogin && (
                <div className="space-y-2">
                  <Label htmlFor="parentName">Your Name</Label>
                  <Input
                    id="parentName"
                    placeholder="Enter your name"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isParentLogin ? "Logging in..." : "Creating account..."}
                  </>
                ) : (
                  isParentLogin ? "Login" : "Create Account"
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setIsParentLogin(!isParentLogin)}
              >
                {isParentLogin ? "Need an account? Sign up" : "Already have an account? Login"}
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
