
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, setDoc, getDoc } from "firebase/firestore";
import { LogOut, Lock, Unlock, Copy } from "lucide-react";

interface ChildDevice {
  uid: string;
  name: string;
  pairingCode: string;
  pairedAt: string;
  isActive: boolean;
}

export default function ParentDashboard() {
  const [, setLocation] = useLocation();
  const [parentName, setParentName] = useState("");
  const [pairingCode, setPairingCode] = useState("");
  const [children, setChildren] = useState<ChildDevice[]>([]);
  const [lockedDevices, setLockedDevices] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  useEffect(() => {
    const role = localStorage.getItem("userRole");
    if (role !== "parent") {
      setLocation("/login");
      return;
    }

    const name = localStorage.getItem("parentName") || "Parent";
    const code = localStorage.getItem("parentPairingCode") || "";
    setParentName(name);
    setPairingCode(code);

    loadChildren(code);
  }, [setLocation]);

  const loadChildren = async (code: string) => {
    try {
      const childrenRef = collection(db, "children");
      const q = query(childrenRef, where("pairingCode", "==", code));
      const querySnapshot = await getDocs(q);
      
      const childrenData: ChildDevice[] = [];
      querySnapshot.forEach((doc) => {
        childrenData.push(doc.data() as ChildDevice);
      });
      
      setChildren(childrenData);
    } catch (error) {
      console.error("Error loading children:", error);
    }
  };

  const handleLockDevice = async (childUid: string) => {
    try {
      console.log("[Parent] Attempting to lock device:", childUid);
      const commandRef = doc(db, "commands", childUid);
      
      // First check if the document exists
      try {
        const docSnap = await getDoc(commandRef);
        console.log("[Parent] Command document exists:", docSnap.exists());
        if (docSnap.exists()) {
          console.log("[Parent] Existing command data:", docSnap.data());
        }
      } catch (checkError) {
        console.error("[Parent] Error checking command document:", checkError);
      }
      
      console.log("[Parent] Sending lock command...");
      await setDoc(commandRef, {
        action: "lock",
        isActive: true,
        timestamp: new Date().toISOString(),
        updatedBy: localStorage.getItem("parentUid") || "unknown"
      });

      console.log("[Parent] Lock command sent successfully");
      setLockedDevices(prev => new Set(prev).add(childUid));
      
      // Verify the command was written
      try {
        const verifySnap = await getDoc(commandRef);
        if (verifySnap.exists()) {
          console.log("[Parent] Verification - Command was written:", verifySnap.data());
        } else {
          console.error("[Parent] Verification failed - Command document does not exist after writing");
        }
      } catch (verifyError) {
        console.error("[Parent] Error verifying command write:", verifyError);
      }
      
      toast({
        title: "Device locked",
        description: "The device has been locked remotely.",
      });
    } catch (error) {
      console.error("[Parent] Error locking device:", error);
      console.error("[Parent] Error details:", {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      toast({
        title: "Failed to lock device",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleUnlockDevice = async (childUid: string) => {
    try {
      console.log("[Parent] Attempting to unlock device:", childUid);
      const commandRef = doc(db, "commands", childUid);
      
      console.log("[Parent] Sending unlock command...");
      await setDoc(commandRef, {
        action: "unlock",
        isActive: false,
        timestamp: new Date().toISOString(),
        updatedBy: localStorage.getItem("parentUid") || "unknown"
      });

      console.log("[Parent] Unlock command sent successfully");
      setLockedDevices(prev => {
        const newSet = new Set(prev);
        newSet.delete(childUid);
        return newSet;
      });
      
      // Verify the command was written
      try {
        const verifySnap = await getDoc(commandRef);
        if (verifySnap.exists()) {
          console.log("[Parent] Verification - Unlock command was written:", verifySnap.data());
        } else {
          console.error("[Parent] Verification failed - Command document does not exist after writing");
        }
      } catch (verifyError) {
        console.error("[Parent] Error verifying unlock command write:", verifyError);
      }
      
      toast({
        title: "Device unlocked",
        description: "The device has been unlocked.",
      });
    } catch (error) {
      console.error("[Parent] Error unlocking device:", error);
      console.error("[Parent] Error details:", {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      toast({
        title: "Failed to unlock device",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(pairingCode);
    toast({
      title: "Copied!",
      description: "Pairing code copied to clipboard.",
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("parentUid");
    localStorage.removeItem("parentName");
    localStorage.removeItem("parentPairingCode");
    localStorage.removeItem("userRole");
    setLocation("/login");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <header className="border-b bg-white dark:bg-gray-950">
        <div className="container flex items-center justify-between py-4 px-4">
          <div>
            <h1 className="text-2xl font-bold">👨‍👩‍👧‍👦 Parent Dashboard</h1>
            <p className="text-sm text-muted-foreground">Welcome, {parentName}</p>
          </div>
          <Button onClick={handleLogout} variant="outline" size="sm">
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container py-8 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Your Pairing Code</CardTitle>
              <CardDescription>Share this code with your children to pair their devices</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <div className="text-3xl font-bold bg-primary/10 px-6 py-3 rounded-lg flex-1 text-center">
                  {pairingCode}
                </div>
                <Button onClick={handleCopyCode} variant="outline" size="icon">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Paired Devices</CardTitle>
              <CardDescription>Manage your children's devices</CardDescription>
            </CardHeader>
            <CardContent>
              {children.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No devices paired yet. Share your pairing code with your child to get started.
                </p>
              ) : (
                <div className="space-y-4">
                  {children.map((child) => (
                    <div key={child.uid} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h3 className="font-semibold">{child.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          Paired: {new Date(child.pairedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {lockedDevices.has(child.uid) ? (
                          <Button onClick={() => handleUnlockDevice(child.uid)} variant="outline" size="sm">
                            <Unlock className="h-4 w-4 mr-2" />
                            Unlock
                          </Button>
                        ) : (
                          <Button onClick={() => handleLockDevice(child.uid)} variant="destructive" size="sm">
                            <Lock className="h-4 w-4 mr-2" />
                            Lock
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
