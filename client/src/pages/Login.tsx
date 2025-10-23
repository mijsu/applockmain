import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { db, auth } from "@/lib/firebase";
import { doc, setDoc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Baby, User } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Core state
  const [role, setRole] = useState<"child" | "parent" | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Parent form state
  const [isParentLogin, setIsParentLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [parentName, setParentName] = useState("");

  // Child form state
  const [isPairingMode, setIsPairingMode] = useState(true);
  const [pairingCode, setPairingCode] = useState("");
  const [childName, setChildName] = useState("");
  const [matchedChildName, setMatchedChildName] = useState<string | null>(null);

  // Effect: Look up child when pairing code is entered
  useEffect(() => {
    const lookupChild = async () => {
      if (!pairingCode || pairingCode.length !== 6 || !role || role !== "child") {
        setMatchedChildName(null);
        return;
      }

      try {
        const childrenRef = collection(db, "children");
        const q = query(childrenRef, where("pairingCode", "==", pairingCode));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const childData = querySnapshot.docs[0].data();
          setMatchedChildName(childData.name);
          // If in login mode, autofill the name
          if (!isPairingMode) {
            setChildName(childData.name);
          }
        } else {
          setMatchedChildName(null);
        }
      } catch (error) {
        console.error("Error looking up child:", error);
        setMatchedChildName(null);
      }
    };

    lookupChild();
  }, [pairingCode, role, isPairingMode]);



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
        title: "Account created successfully!",
        description: `Your pairing code is: ${newPairingCode}. Share this with your child to pair their device.`,
        duration: 10000,
      });

      // Redirect to parent dashboard
      setLocation("/parent");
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
      const parentDocSnap = await getDoc(doc(db, "parents", user.uid));

      if (parentDocSnap.exists()) {
        const parentData = parentDocSnap.data();
        localStorage.setItem("parentUid", user.uid);
        localStorage.setItem("parentName", parentData.name);
        localStorage.setItem("parentPairingCode", parentData.pairingCode);
        localStorage.setItem("userRole", "parent");

        toast({
          title: "Welcome back!",
          description: `Logged in as ${parentData.name}`,
        });

        // Redirect to parent dashboard
        setLocation("/parent");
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

  // Child login section

  const handleChildLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Query Firebase for existing child with this pairing code
      const childrenRef = collection(db, "children");
      const q = query(childrenRef, where("pairingCode", "==", pairingCode));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        toast({
          title: "Login failed",
          description: "Invalid pairing code. Please try again.",
          variant: "destructive",
        });
        return;
      }

      // Use the first matching child account
      const childDoc = querySnapshot.docs[0];
      const childData = childDoc.data();

      localStorage.setItem("childUid", childData.uid);
      localStorage.setItem("childName", childData.name);
      localStorage.setItem("pairingCode", pairingCode);
      localStorage.setItem("isPaired", "true");
      localStorage.setItem("userRole", "child");

      toast({
        title: "Welcome back!",
        description: `Logged in as ${childData.name}`,
      });

      setLocation("/");
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: "Please check your pairing code and try again.",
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
          <CardTitle className="text-3xl">👶 Child {isPairingMode ? "Registration" : "Login"}</CardTitle>
          <CardDescription>
            {isPairingMode 
              ? "Pair this device with your parent's account" 
              : "Login with your existing pairing code"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={isPairingMode ? handlePairing : handleChildLogin} className="space-y-4">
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
              {matchedChildName && (
                <div className="text-sm text-muted-foreground mt-1">Matched child: <strong>{matchedChildName}</strong></div>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isPairingMode ? "Pairing..." : "Logging in..."}
                </>
              ) : (
                isPairingMode ? "Pair Device" : "Login"
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setIsPairingMode(!isPairingMode)}
              disabled={isLoading}
            >
              {isPairingMode
                ? (matchedChildName ? `Login as ${matchedChildName}` : "Already have a pairing code? Login")
                : "New device? Pair with parent"}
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