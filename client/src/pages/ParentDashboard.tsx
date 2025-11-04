
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import { UsageChart } from "@/components/analytics/UsageChart";
import { UsageDistribution } from "@/components/analytics/UsageDistribution";
import { getAppUsage, getDailyUsageStats, getWeeklyTrends, type AppUsage } from "@/lib/analytics";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { collection, query, where, getDocs, doc, setDoc, getDoc } from "firebase/firestore";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { LogOut, Lock, Unlock, Copy } from "lucide-react";

interface ChildDevice {
  uid: string;
  name: string;
  pairingCode: string;
  pairedAt: string;
  isActive: boolean;
  installedApps?: { id: string; name: string; icon: string; timeLimit?: number }[];
}

export default function ParentDashboard() {
  const [, setLocation] = useLocation();
  const [parentName, setParentName] = useState("");
  const [pairingCode, setPairingCode] = useState("");
  const [children, setChildren] = useState<ChildDevice[]>([]);
  const [lockedDevices, setLockedDevices] = useState<Set<string>>(new Set());
  const [usageData, setUsageData] = useState<AppUsage[]>([]);
  const [allApps, setAllApps] = useState<{ id: string; name: string; icon: string; timeLimit: number }[]>([]);
  const [showLimitsFor, setShowLimitsFor] = useState<Record<string, boolean>>({});
  const [editLimits, setEditLimits] = useState<Record<string, Record<string, number>>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalChild, setModalChild] = useState<ChildDevice | null>(null);
  const [modalApp, setModalApp] = useState<any | null>(null);
  const [selectedChild, setSelectedChild] = useState<string>("");
  const [weeklyTrends, setWeeklyTrends] = useState<{
    dailyTotals: { date: string; minutesUsed: number }[];
    weeklyMostUsed: AppUsage[];
  }>({ dailyTotals: [], weeklyMostUsed: [] });
  const [dailyStats, setDailyStats] = useState<{
    totalTime: number;
    mostUsedApp: string;
    appCount: number;
    recentApps: AppUsage[];
  }>({
    totalTime: 0,
    mostUsedApp: 'None',
    appCount: 0,
    recentApps: []
  });
  const { toast } = useToast();

  // Fallback apps (same defaults used in child Dashboard)
  const FALLBACK_APPS = [
    {
      id: "roblox",
      name: "Roblox",
      icon: (
        <img 
          src="https://upload.wikimedia.org/wikipedia/commons/f/f2/Roblox_%282025%29_%28App_Icon%29.svg" 
          width="28" 
          height="28" 
          alt="Roblox"
          style={{ borderRadius: '6px' }}
        />
      ),
      timeLimit: 60
    },
    {
      id: "minecraft",
      name: "Minecraft",
      icon: (
        <img 
          src="https://cdn.freebiesupply.com/logos/large/2x/minecraft-1-logo-png-transparent.png"
          width="28" 
          height="28" 
          alt="Minecraft"
          style={{ borderRadius: '6px', objectFit: 'contain', background: '#1C1C1C' }}
        />
      ),
      timeLimit: 60
    },
    {
      id: "fortnite",
      name: "Fortnite",
      icon: (
        <img 
          src="https://cdn2.unrealengine.com/12br-delay-social-news-header-02-1920x1080-119208936.jpg"
          width="28" 
          height="28" 
          alt="Fortnite"
          style={{ borderRadius: '6px', objectFit: 'cover', objectPosition: 'center 20%' }}
        />
      ),
      timeLimit: 60
    },
    {
      id: "amongus",
      name: "Among Us",
      icon: (
        <img 
          src="https://preview.redd.it/w0lmb8i7odo51.png?width=640&crop=smart&auto=webp&s=82a5726a72b8f635114261681e066f0db26d5751"
          width="28" 
          height="28" 
          alt="Among Us"
          style={{ borderRadius: '6px', objectFit: 'contain' }}
        />
      ),
      timeLimit: 45
    },
    {
      id: "pokemon",
      name: "Pokémon GO",
      icon: (
        <img 
          src="https://upload.wikimedia.org/wikipedia/en/thumb/0/0f/Pokemon_Go.svg/1200px-Pokemon_Go.svg.png"
          width="28" 
          height="28" 
          alt="Pokemon GO"
          style={{ borderRadius: '6px', objectFit: 'contain' }}
        />
      ),
      timeLimit: 45
    },
    {
      id: "youtube",
      name: "YouTube",
      icon: (
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M23.498 6.186a2.998 2.998 0 0 0-2.11-2.12C19.26 3.333 12 3.333 12 3.333s-7.26 0-9.387.733A2.998 2.998 0 0 0 .502 6.186C0 8.333 0 12 0 12s0 3.667.502 5.814a2.998 2.998 0 0 0 2.11 2.12C4.74 20.667 12 20.667 12 20.667s7.26 0 9.387-.733a2.998 2.998 0 0 0 2.11-2.12C24 15.667 24 12 24 12s0-3.667-.502-5.814z" fill="#FF0000"/>
          <path d="M9.545 15.568l6.364-3.568-6.364-3.568v7.136z" fill="#fff"/>
        </svg>
      ),
      timeLimit: 60
    },
    {
      id: "drawing",
      name: "Drawing",
      icon: "🎨",
      timeLimit: 30
    }
  ];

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
    loadAllApps();
  }, [setLocation]);

  const loadAllApps = async () => {
    try {
      const appsRef = collection(db, 'apps');
      const snapshot = await getDocs(appsRef);
      if (!snapshot.empty) {
        const appsList = snapshot.docs.map(d => d.data() as any);
        setAllApps(appsList);
      }
    } catch (err) {
      console.warn('Failed to load apps for parent controls:', err);
    }
  };

  const loadAnalytics = async (childUid: string) => {
    if (!childUid) return;
    
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Get today's usage data
      const usage = await getAppUsage(childUid, today, today);
      setUsageData(usage);
      
      // Get weekly trends
      const weeklyData = await getWeeklyTrends(childUid);
      setWeeklyTrends(weeklyData);
      
      // Get daily stats
      const dailyStats = await getDailyUsageStats(childUid);
      setDailyStats(dailyStats);
    } catch (error) {
      console.error("Error loading analytics:", error);
      toast({
        title: "Error loading analytics",
        description: "Failed to load some analytics data. Please try again.",
        variant: "destructive",
      });
    }
  };

  const loadChildren = async (code: string) => {
    try {
      console.log('[Parent] Loading children with code:', code);
      const childrenRef = collection(db, "children");
      const q = query(childrenRef, where("pairingCode", "==", code));
      const querySnapshot = await getDocs(q);
      
      const childrenData: ChildDevice[] = [];
      for (const docSnap of querySnapshot.docs) {
        const data = docSnap.data();
        console.log(`[Parent] Loading data for child ${docSnap.id}:`, data);
        
        // Get latest app limits
        let currentLimits = {};
        try {
          const freshSnap = await getDoc(doc(db, 'children', docSnap.id));
          if (freshSnap.exists()) {
            const freshData = freshSnap.data();
            if (freshData.appLimits) {
              currentLimits = freshData.appLimits;
              console.log(`[Parent] Got fresh limits for ${docSnap.id}:`, currentLimits);
            }
          }
        } catch (err) {
          console.error(`[Parent] Error getting fresh limits for ${docSnap.id}:`, err);
        }
        
        const childObj: any = {
          uid: data.uid,
          name: data.name,
          pairingCode: data.pairingCode,
          pairedAt: data.pairedAt,
          isActive: data.isActive,
          appLimits: currentLimits
        };
        
        if (data.installedApps) {
          // Apply current limits to installed apps
          childObj.installedApps = data.installedApps.map((app: any) => ({
            ...app,
            timeLimit: app.id in currentLimits ? currentLimits[app.id] : app.timeLimit
          }));
        }
        
        childrenData.push(childObj as ChildDevice);
      }
      
      console.log('[Parent] Setting children data:', childrenData);
      setChildren(childrenData);
      
      // Update app limits state
      const newLimits: Record<string, Record<string, number>> = {};
      childrenData.forEach(child => {
        if (child.appLimits) {
          newLimits[child.uid] = child.appLimits;
        }
      });
      setAppLimits(newLimits);
      
    } catch (error) {
      console.error("[Parent] Error loading children:", error);
    }
  };

  const toggleManageLimits = (childUid: string) => {
    setShowLimitsFor(prev => ({ ...prev, [childUid]: !prev[childUid] }));

    // initialize editLimits for this child from existing children data
    const child = children.find(c => c.uid === childUid);
    const initial: Record<string, number> = {};

    // Prefer child's installedApps if present, otherwise use global allApps
    const appsForChild = (child && (child as any).installedApps && (child as any).installedApps.length > 0)
      ? (child as any).installedApps
      : allApps;

    appsForChild.forEach((a: any) => {
      const childLimits = (child as any)?.appLimits || {};
      initial[a.id] = childLimits[a.id] ?? a.timeLimit ?? 0;
    });
    setEditLimits(prev => ({ ...prev, [childUid]: initial }));
  };

  const openSetTimerModal = (child: ChildDevice, app: any) => {
    setModalChild(child);
    setModalApp(app);
    // ensure editLimits initialized
    if (!editLimits[child.uid]) toggleManageLimits(child.uid);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalChild(null);
    setModalApp(null);
  };

  const saveModalLimit = async () => {
    if (!modalChild || !modalApp) return;
    await saveLimits(modalChild.uid);
    closeModal();
  };

  const handleLimitChange = (childUid: string, appId: string, value: number) => {
    console.log(`[Parent] Updating limit for child ${childUid}, app ${appId}:`, value);
    setEditLimits(prev => ({
      ...prev,
      [childUid]: {
        ...(prev[childUid] || {}),
        [appId]: value
      }
    }));
  };

  const saveLimits = async (childUid: string) => {
    try {
      const limits = editLimits[childUid] || {};
      console.log(`[Parent] Saving limits for child ${childUid}:`, limits);
      
      // Save to Firestore
      const childRef = doc(db, 'children', childUid);
      await setDoc(childRef, { 
        appLimits: limits,
        lastUpdated: new Date().toISOString()
      }, { merge: true });
      
      // Verify the update
      const verifyDoc = await getDoc(childRef);
      if (verifyDoc.exists()) {
        const data = verifyDoc.data();
        console.log(`[Parent] Verified saved limits:`, data.appLimits);
      }
      
      toast({ title: 'Saved', description: 'App time limits updated.' });
      // refresh children list with latest data
      loadChildren(pairingCode);
    } catch (err) {
      console.error('[Parent] Failed to save limits:', err);
      toast({ title: 'Save failed', description: 'Could not update limits', variant: 'destructive' });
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
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-gray-950 dark:via-gray-900 dark:to-purple-950">
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white/80 backdrop-blur-sm dark:bg-gray-900/80 sticky top-0 z-10">
        <div className="container flex items-center justify-between py-6 px-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <span className="text-2xl">👨‍👩‍👧‍👦</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">Parent Dashboard</h1>
              <p className="text-sm text-muted-foreground">Welcome back, {parentName}</p>
            </div>
          </div>
          <Button onClick={handleLogout} variant="ghost" size="sm" className="hover:bg-primary/10">
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container py-8 px-4">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Quick Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm hover:bg-white/80 dark:hover:bg-gray-800/80 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Devices</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{children.length}</div>
              </CardContent>
            </Card>
            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Active Now</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{children.filter(c => c.isActive).length}</div>
              </CardContent>
            </Card>
            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Locked Devices</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{lockedDevices.size}</div>
              </CardContent>
            </Card>
            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Apps Used</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{usageData.length}</div>
              </CardContent>
            </Card>
          </div>
          <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 transform translate-x-16 translate-y-[-50%] rounded-full bg-primary/10" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <span role="img" aria-label="link" className="text-xl">🔗</span>
                </div>
                Your Pairing Code
              </CardTitle>
              <CardDescription>Share this code with your children to pair their devices</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <div className="text-3xl font-bold bg-gradient-to-r from-primary/10 to-purple-500/10 dark:from-primary/5 dark:to-purple-500/5 px-6 py-4 rounded-xl flex items-center justify-center border border-primary/20 dark:border-primary/10 shadow-sm">
                    <span className="tracking-wide font-mono">{pairingCode}</span>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-shine" />
                </div>
                <Button 
                  onClick={handleCopyCode} 
                  variant="outline" 
                  size="icon"
                  className="h-12 w-12 rounded-xl hover:bg-primary/10 transition-colors"
                >
                  <Copy className="h-5 w-5" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <span role="img" aria-label="devices" className="text-xl">📱</span>
                </div>
                Paired Devices
              </CardTitle>
              <CardDescription>Manage your children's devices</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="devices" className="space-y-6">
                <TabsList className="bg-background/50 dark:bg-gray-800/50 backdrop-blur-sm">
                  <TabsTrigger value="devices" className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700">Devices</TabsTrigger>
                  <TabsTrigger value="analytics" className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700">Analytics</TabsTrigger>
                </TabsList>

                <TabsContent value="devices">
                  {children.length === 0 ? (
                    <div className="text-center py-12 px-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
                        <span role="img" aria-label="no devices" className="text-2xl">📱</span>
                      </div>
                      <p className="text-lg font-semibold mb-2">No Devices Yet</p>
                      <p className="text-muted-foreground">
                        Share your pairing code with your child to get started.
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {children.map((child) => (
                        <div 
                          key={child.uid} 
                          className={cn(
                            "p-6 rounded-xl border transition-all",
                            "bg-gradient-to-br from-white to-primary/5 dark:from-gray-800/50 dark:to-primary/10",
                            "hover:shadow-lg hover:scale-[1.02] dark:shadow-gray-950/50",
                            lockedDevices.has(child.uid) && "grayscale"
                          )}
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="text-lg font-semibold mb-1">{child.name}</h3>
                              <p className="text-sm text-muted-foreground">
                                Paired: {new Date(child.pairedAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className={cn(
                              "h-3 w-3 rounded-full mt-2",
                              child.isActive ? "bg-green-500" : "bg-gray-300"
                            )} />
                          </div>
                          <div className="flex gap-2">
                            {lockedDevices.has(child.uid) ? (
                              <Button 
                                onClick={() => handleUnlockDevice(child.uid)} 
                                variant="outline" 
                                size="sm"
                                className="w-full hover:bg-green-500/10"
                              >
                                <Unlock className="h-4 w-4 mr-2" />
                                Unlock Device
                              </Button>
                            ) : (
                              <Button 
                                onClick={() => handleLockDevice(child.uid)} 
                                variant="outline"
                                size="sm"
                                className="w-full hover:bg-red-500/10"
                              >
                                <Lock className="h-4 w-4 mr-2" />
                                Lock Device
                              </Button>
                            )}
                            <Button
                              onClick={() => toggleManageLimits(child.uid)}
                              variant="ghost"
                              size="sm"
                              className="w-full"
                            >
                              Manage App Limits
                            </Button>
                          </div>
                          {showLimitsFor[child.uid] && (
                            <div className="mt-4 space-y-3">
                              <div className="text-sm text-muted-foreground">Apps for {child.name}</div>
                              <div className="space-y-2">
                                {((child.installedApps && child.installedApps.length > 0) ? child.installedApps : (allApps.length > 0 ? allApps : FALLBACK_APPS)).map((app: any) => (
                                  <div key={app.id} className="flex items-center justify-between gap-2 p-2 border rounded">
                                    <div className="flex items-center gap-3">
                                      <div className="flex-shrink-0 w-7 h-7 flex items-center justify-center">
                                        {typeof app.icon === 'string' ? (
                                          <span className="text-2xl">{app.icon}</span>
                                        ) : (
                                          app.icon
                                        )}
                                      </div>
                                      <div>
                                        <div className="text-sm font-medium">{app.name}</div>
                                        <div className="text-xs text-muted-foreground">Current: {(editLimits[child.uid] && editLimits[child.uid][app.id]) ?? app.timeLimit} min</div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Button size="sm" onClick={() => openSetTimerModal(child, app)}>Set timer</Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>                <TabsContent value="analytics">
                  {children.length > 0 ? (
                    <div className="space-y-6">
                      <div className="flex gap-4 items-center">
                        <div className="relative">
                          <select
                            className="appearance-none w-64 p-3 pr-10 border rounded-xl bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm hover:bg-white/80 dark:hover:bg-gray-800/80 transition-colors dark:text-gray-100"
                            value={selectedChild}
                            onChange={(e) => {
                              setSelectedChild(e.target.value);
                              loadAnalytics(e.target.value);
                            }}
                          >
                            <option value="">Select a child</option>
                            {children.map((child) => (
                              <option key={child.uid} value={child.uid}>
                                {child.name}
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                            </svg>
                          </div>
                        </div>
                      </div>

                      {selectedChild ? (
                        <div className="space-y-6">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors overflow-hidden">
                              <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                    <span role="img" aria-label="chart" className="text-xl">📊</span>
                                  </div>
                                  App Usage Today
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <UsageChart
                                  data={dailyStats.recentApps}
                                  title="App Usage Today"
                                />
                              </CardContent>
                            </Card>

                            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors overflow-hidden">
                              <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                    <span role="img" aria-label="pie chart" className="text-xl">🎯</span>
                                  </div>
                                  Weekly Activity
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <ResponsiveContainer width="100%" height={300}>
                                  <LineChart data={weeklyTrends.dailyTotals}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis 
                                      dataKey="date" 
                                      tickFormatter={(date) => new Date(date).toLocaleDateString(undefined, { weekday: 'short' })}
                                    />
                                    <YAxis label={{ value: 'Minutes', angle: -90, position: 'insideLeft' }} />
                                    <Tooltip
                                      labelFormatter={(date) => new Date(date).toLocaleDateString()}
                                      formatter={(value: number) => [`${value} minutes`, 'Usage']}
                                    />
                                    <Line 
                                      type="monotone" 
                                      dataKey="minutesUsed" 
                                      stroke="#8884d8" 
                                      strokeWidth={2}
                                      dot={{ fill: '#8884d8' }}
                                    />
                                  </LineChart>
                                </ResponsiveContainer>
                              </CardContent>
                            </Card>

                            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors overflow-hidden">
                              <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                    <span role="img" aria-label="pie chart" className="text-xl">🎯</span>
                                  </div>
                                  Weekly App Distribution
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <UsageDistribution
                                  data={weeklyTrends.weeklyMostUsed}
                                  title="Weekly App Usage"
                                />
                              </CardContent>
                            </Card>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Most Used App</CardTitle>
                              </CardHeader>
                              <CardContent>
                                  <div className="text-2xl font-bold">{dailyStats.mostUsedApp}</div>
                                {dailyStats.recentApps[0] && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {dailyStats.recentApps[0].minutesUsed} minutes today
                                  </p>
                                )}
                              </CardContent>
                            </Card>
                            
                            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Total Time Today</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="text-2xl font-bold">{dailyStats.totalTime} min</div>
                                <p className="text-sm text-muted-foreground mt-1">
                                  Across {dailyStats.appCount} apps
                                </p>
                              </CardContent>
                            </Card>

                            <Card className="bg-white/50 backdrop-blur-sm hover:bg-white/80 transition-colors">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Weekly Average</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="text-2xl font-bold">
                                  {Math.round(
                                    weeklyTrends.dailyTotals.reduce((sum, day) => sum + day.minutesUsed, 0) / 
                                    Math.max(1, weeklyTrends.dailyTotals.length)
                                  )} min
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">
                                  Last 7 days
                                </p>
                              </CardContent>
                            </Card>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12 px-4">
                          <div className="h-12 w-12 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
                            <span role="img" aria-label="analytics" className="text-2xl">📊</span>
                          </div>
                          <p className="text-lg font-semibold mb-2">Select a Child</p>
                          <p className="text-muted-foreground">
                            Choose a child from the dropdown to view their usage analytics.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-12 px-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
                        <span role="img" aria-label="no data" className="text-2xl">📱</span>
                      </div>
                      <p className="text-lg font-semibold mb-2">No Data Available</p>
                      <p className="text-muted-foreground">
                        Pair a device with your child to start tracking usage analytics.
                      </p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </main>
      {/* Modal for setting single app timer */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set timer for {modalApp?.name}</DialogTitle>
            <DialogDescription>
              Adjust the time limit for this app. 0 means no limit.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {(() => {
              const value = modalChild && modalApp ? ((editLimits[modalChild.uid] && editLimits[modalChild.uid][modalApp.id]) ?? modalApp.timeLimit ?? 0) : 0;
              const max = 240;
              const pct = Math.round((Math.min(value, max) / max) * 100);
              const stroke = 10;
              const radius = 56;
              const circ = 2 * Math.PI * radius;
              const dash = Math.max(0, Math.min(circ, (pct / 100) * circ));

              return (
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="w-32 h-32 md:w-36 md:h-36 flex items-center justify-center">
                    <svg width="100%" height="100%" viewBox="0 0 128 128" preserveAspectRatio="xMidYMid meet">
                      <defs />
                      <g transform="translate(64,64)">
                        <circle r={radius} strokeWidth={stroke} stroke="#e6e9ee" fill="none" />
                        <circle
                          r={radius}
                          strokeWidth={stroke}
                          stroke="#6366f1"
                          strokeLinecap="round"
                          fill="none"
                          strokeDasharray={`${dash} ${circ - dash}`}
                          transform="rotate(-90)"
                        />
                        <text x="0" y="6" textAnchor="middle" fontSize="18" fontWeight={700} fill="#0f172a">
                          {value}
                        </text>
                        <text x="0" y="28" textAnchor="middle" fontSize="10" fill="#6b7280">
                          min
                        </text>
                      </g>
                    </svg>
                  </div>

                  <div className="flex-1 w-full">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-2 gap-3 w-full">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold truncate">{modalApp?.name}</div>
                        <div className="text-xs text-muted-foreground">Set a daily time limit for this app</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" onClick={() => modalChild && modalApp && handleLimitChange(modalChild.uid, modalApp.id, Math.max(0, value - 1))}>-</Button>
                        <div className="text-lg font-bold w-20 text-center">{value} min</div>
                        <Button size="sm" onClick={() => modalChild && modalApp && handleLimitChange(modalChild.uid, modalApp.id, Math.min(max, value + 1))}>+</Button>
                      </div>
                    </div>

                    <input
                      aria-label="Modal time limit"
                      type="range"
                      min={0}
                      max={max}
                      step={1}
                      value={value}
                      onChange={(e) => modalChild && modalApp && handleLimitChange(modalChild.uid, modalApp.id, parseInt(e.target.value || '0', 10))}
                      className="w-full h-2 accent-primary"
                    />

                    <div className="flex flex-wrap gap-3 mt-3">
                      <Button size="sm" variant="ghost" onClick={() => modalChild && modalApp && handleLimitChange(modalChild.uid, modalApp.id, 5)}>5 min</Button>
                      <Button size="sm" variant="ghost" onClick={() => modalChild && modalApp && handleLimitChange(modalChild.uid, modalApp.id, 15)}>15 min</Button>
                      <Button size="sm" variant="ghost" onClick={() => modalChild && modalApp && handleLimitChange(modalChild.uid, modalApp.id, 30)}>30 min</Button>
                      <Button size="sm" variant="ghost" onClick={() => modalChild && modalApp && handleLimitChange(modalChild.uid, modalApp.id, 60)}>60 min</Button>
                      <Button size="sm" variant="ghost" onClick={() => modalChild && modalApp && handleLimitChange(modalChild.uid, modalApp.id, 0)}>No limit</Button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          <DialogFooter>
            <Button onClick={saveModalLimit}>Save</Button>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
