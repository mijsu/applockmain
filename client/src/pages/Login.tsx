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
        if (isPairingMode) {
          // In pairing mode, check if code belongs to a parent and isn't used
          const parentsRef = collection(db, 'parents');
          const parentQuery = query(parentsRef, where('pairingCode', '==', pairingCode));
          const parentSnapshot = await getDocs(parentQuery);

          if (!parentSnapshot.empty) {
            // Check if code is already used by a child
            const childrenRef = collection(db, 'children');
            const childQuery = query(childrenRef, where('pairingCode', '==', pairingCode));
            const childSnapshot = await getDocs(childQuery);

            if (childSnapshot.empty) {
              // Code is valid and unused
              setMatchedChildName('New Device');
            } else {
              setMatchedChildName(null);
            }
          } else {
            setMatchedChildName(null);
          }
        } else {
          // In login mode, look for existing child
          const childrenRef = collection(db, 'children');
          const q = query(childrenRef, where('pairingCode', '==', pairingCode));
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
        }
      } catch (error) {
        console.error("Error looking up child:", error);
        setMatchedChildName(null);
      }
    };

    lookupChild();
  }, [pairingCode, role, isPairingMode]);



  // Function to clear usage data from localStorage
  const clearUsageData = () => {
    const today = new Date().toISOString().split('T')[0];
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith(`usage_`) && key.includes(today)) {
        localStorage.removeItem(key);
      }
    });
  };

  const handlePairing = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // First, check if this pairing code belongs to a parent
      const parentsRef = collection(db, 'parents');
      const parentQuery = query(parentsRef, where('pairingCode', '==', pairingCode));
      const parentSnapshot = await getDocs(parentQuery);

      if (parentSnapshot.empty) {
        toast({
          title: 'Invalid pairing code',
          description: 'This code does not match any parent account.',
          variant: 'destructive'
        });
        return;
      }

      // Check if this code is already used by another child
      const childrenRef = collection(db, 'children');
      const childQuery = query(childrenRef, where('pairingCode', '==', pairingCode));
      const childSnapshot = await getDocs(childQuery);

      if (!childSnapshot.empty) {
        const existingChild = childSnapshot.docs[0].data();
        if (existingChild.isActive) {
          toast({
            title: 'Code already in use',
            description: 'This pairing code is already linked to an active child device.',
            variant: 'destructive'
          });
          return;
        } else {
          // If the existing child is inactive, we can deactivate it and allow new pairing
          await setDoc(doc(childrenRef, existingChild.uid), { isActive: false }, { merge: true });
        }
      }

      // Check if parent already has a child linked
      const parentDoc = parentSnapshot.docs[0];
      const parentData = parentDoc.data();
      
      if (parentData.children?.length > 0) {
        const childrenRef = collection(db, 'children');
        const childrenDocs = await Promise.all(
          parentData.children.map(childId => getDoc(doc(childrenRef, childId)))
        );
        
        const activeChildren = childrenDocs
          .filter(doc => doc.exists())
          .map(doc => doc.data())
          .filter(child => child.isActive);

        if (activeChildren.length > 0) {
          toast({
            title: 'Parent account in use',
            description: 'This parent account is already linked to an active child device.',
            variant: 'destructive'
          });
          return;
        }
      }

      const parentId = parentDoc.id;
      const childUid = `child_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      try {
        // Create the child document
        await setDoc(doc(db, 'children', childUid), {
          uid: childUid,
          name: childName,
          pairingCode: pairingCode,
          parentId: parentId,
          pairedAt: new Date().toISOString(),
          isActive: true
        });

        // Update parent's children array
        await setDoc(doc(db, 'parents', parentId), {
          children: [...(parentDoc.data().children || []), childUid]
        }, { merge: true });
      } catch (firebaseError) {
        console.log('Firebase not available, using localStorage only');
      }

      // Clear any existing usage data before setting new child data
      clearUsageData();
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

      // Generate a unique 6-digit pairing code
      let newPairingCode;
      let isUnique = false;
      
      while (!isUnique) {
        newPairingCode = Math.floor(100000 + Math.random() * 900000).toString();
        // Check if code is already in use
        const parentsRef = collection(db, 'parents');
        const codeQuery = query(parentsRef, where('pairingCode', '==', newPairingCode));
        const codeSnapshot = await getDocs(codeQuery);
        isUnique = codeSnapshot.empty;
      }

      // Store parent info in Firestore
      await setDoc(doc(db, 'parents', user.uid), {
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
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-400 via-blue-500/10 to-purple-500/5 dark:from-gray-800 dark:via-gray-900/50 dark:to-purple-900/20 p-4">
        <div className="absolute inset-0 w-full h-full bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)] pointer-events-none opacity-40" />

        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob dark:opacity-10" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000 dark:opacity-10" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000 dark:opacity-10" />

        <Card className="relative w-full max-w-lg bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl transition-all duration-300">
          <CardHeader className="text-center space-y-2 pb-2">
            <div className="mx-auto rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900 w-20 h-20 flex items-center justify-center mb-2">
              <span className="text-4xl" role="img" aria-label="Kids Control Logo">👶</span>
            </div>
            <CardTitle className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">Kids Control</CardTitle>
            <CardDescription className="text-base">Select your role to continue</CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button
                onClick={() => setRole("child")}
                className="group relative overflow-hidden rounded-xl p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-blue-400"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-indigo-500 transition-transform duration-300 group-hover:scale-[1.02]" />
                <div className="relative rounded-[0.95rem] bg-white dark:bg-gray-900 p-4 transition-all duration-300 group-hover:bg-opacity-90 dark:group-hover:bg-opacity-90">
                  <div className="flex flex-col items-center gap-4 py-4">
                    <div className="rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900 p-3 transition-transform duration-300 group-hover:scale-110">
                      <Baby className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="space-y-1 text-center">
                      <h3 className="text-xl font-semibold">I'm a Child</h3>
                      <p className="text-sm text-muted-foreground">Access your apps and activities</p>
                    </div>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setRole("parent")}
                className="group relative overflow-hidden rounded-xl p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:focus-visible:ring-indigo-400"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 transition-transform duration-300 group-hover:scale-[1.02]" />
                <div className="relative rounded-[0.95rem] bg-white dark:bg-gray-900 p-4 transition-all duration-300 group-hover:bg-opacity-90 dark:group-hover:bg-opacity-90">
                  <div className="flex flex-col items-center gap-4 py-4">
                    <div className="rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 p-3 transition-transform duration-300 group-hover:scale-110">
                      <User className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="space-y-1 text-center">
                      <h3 className="text-xl font-semibold">I'm a Parent</h3>
                      <p className="text-sm text-muted-foreground">Manage your children's access</p>
                    </div>
                  </div>
                </div>
              </button>
            </div>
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
            <div className="mx-auto rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 w-16 h-16 flex items-center justify-center mb-4">
              <User className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
              Parent {isParentLogin ? "Login" : "Sign Up"}
            </CardTitle>
            <CardDescription>
              {isParentLogin ? "Access your parent account" : "Create a parent account to manage your children's devices"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={isParentLogin ? handleParentLogin : handleParentSignup} className="space-y-4">
              {!isParentLogin && (
                <div className="relative">
                  <Input
                    id="parentName"
                    placeholder=" "
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="block px-2.5 pb-2.5 pt-4 w-full text-sm bg-transparent rounded-lg border appearance-none focus:outline-none focus:ring-0 peer"
                    required
                  />
                  <Label 
                    htmlFor="parentName"
                    className="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white dark:bg-gray-900 px-2 peer-focus:px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto"
                  >
                    Your Name
                  </Label>
                </div>
              )}

              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  placeholder=" "
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block px-2.5 pb-2.5 pt-4 w-full text-sm bg-transparent rounded-lg border appearance-none focus:outline-none focus:ring-0 peer"
                  required
                />
                <Label 
                  htmlFor="email"
                  className="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white dark:bg-gray-900 px-2 peer-focus:px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto"
                >
                  Email
                </Label>
              </div>

              <div className="relative">
                <Input
                  id="password"
                  type="password"
                  placeholder=" "
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block px-2.5 pb-2.5 pt-4 w-full text-sm bg-transparent rounded-lg border appearance-none focus:outline-none focus:ring-0 peer"
                  required
                />
                <Label 
                  htmlFor="password"
                  className="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white dark:bg-gray-900 px-2 peer-focus:px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto"
                >
                  Password
                </Label>
              </div>

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-500 dark:to-purple-500 text-white hover:from-indigo-500 hover:to-purple-500 dark:hover:from-indigo-400 dark:hover:to-purple-400 transition-all duration-300 shadow-lg hover:shadow-indigo-500/25" 
                disabled={isLoading}
              >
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
                className="w-full hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 dark:hover:from-indigo-950 dark:hover:to-purple-950 transition-all duration-300"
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

    // If we don't have a matched child name, it means the pairing code is invalid
    if (!matchedChildName) {
      toast({
        title: "Login failed",
        description: "Invalid pairing code. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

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

      // Get child data and verify the account is active
      const childDoc = querySnapshot.docs[0];
      const childData = childDoc.data();
      if (!childData.isActive) {
        toast({
          title: "Login failed",
          description: "This child account has been deactivated.",
          variant: "destructive",
        });
        return;
      }

      // Verify that this child belongs to the claimed parent

      // Get parent data to verify relationship
      const parentDoc = await getDoc(doc(db, "parents", childData.parentId));
      if (!parentDoc.exists() || !parentDoc.data().children.includes(childData.uid)) {
        toast({
          title: "Login failed",
          description: "Invalid parent-child relationship.",
          variant: "destructive",
        });
        return;
      }

      // Clear any existing usage data before setting new child data
      clearUsageData();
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
          <div className="mx-auto rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900 w-16 h-16 flex items-center justify-center mb-4">
            <Baby className="h-8 w-8 text-blue-600 dark:text-blue-400" />
          </div>
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
            Child {isPairingMode ? "Registration" : "Login"}
          </CardTitle>
          <CardDescription>
            {isPairingMode 
              ? "Pair this device with your parent's account" 
              : "Login with your existing pairing code"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={isPairingMode ? handlePairing : handleChildLogin} className="space-y-4">
            {isPairingMode && (
              <div className="relative">
                <Input
                  id="childName"
                  placeholder=" "
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  className="block px-2.5 pb-2.5 pt-4 w-full text-sm bg-transparent rounded-lg border appearance-none focus:outline-none focus:ring-0 peer"
                  required
                />
                <Label 
                  htmlFor="childName"
                  className="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white dark:bg-gray-900 px-2 peer-focus:px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto"
                >
                  Your Name
                </Label>
              </div>
            )}

            <div className="relative">
              <Input
                id="pairingCode"
                placeholder=" "
                value={pairingCode}
                onChange={(e) => setPairingCode(e.target.value)}
                maxLength={6}
                className="block px-2.5 pb-2.5 pt-4 w-full text-sm bg-transparent rounded-lg border appearance-none focus:outline-none focus:ring-0 peer"
                required
              />
              <Label 
                htmlFor="pairingCode"
                className="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white dark:bg-gray-900 px-2 peer-focus:px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto"
              >
                Pairing Code
              </Label>
              {matchedChildName && (
                <div className="text-sm text-muted-foreground mt-1">
                  {isPairingMode ? "Matched child: " : "Welcome back, "}<strong>{matchedChildName}</strong>
                </div>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 text-white hover:from-blue-500 hover:to-indigo-500 dark:hover:from-blue-400 dark:hover:to-indigo-400 transition-all duration-300 shadow-lg hover:shadow-blue-500/25" 
              disabled={isLoading || (!isPairingMode && !matchedChildName)}
            >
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
              className="w-full hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 dark:hover:from-blue-950 dark:hover:to-indigo-950 transition-all duration-300"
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