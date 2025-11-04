import { collection, query, where, getDocs, doc, setDoc, getDoc, orderBy, limit } from 'firebase/firestore';
import { db } from "@/lib/firebase";

export interface AppUsage {
  appId: string;
  appName: string;
  minutesUsed: number;
  date?: string;
  lastUsed?: string;
  deviceInfo?: {
    platform?: string;
    userAgent?: string;
    timeZone?: string;
  };
}

export async function getAppUsage(childUid: string, startDate: string, endDate: string): Promise<AppUsage[]> {
  try {
    // Get all usage logs for the time period
    const usageRef = collection(db, 'usageLogs');
    const q = query(usageRef, 
      where("date", ">=", startDate),
      where("date", "<=", endDate),
      orderBy("date", "desc")
    );
    
    const querySnapshot = await getDocs(q);
    const usageData: Record<string, AppUsage> = {};
    
    // Process each usage log
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const appId = data.appId;
      const appName = appId.charAt(0).toUpperCase() + appId.slice(1); // Capitalize first letter
      
      if (!usageData[appId]) {
        usageData[appId] = {
          appId: appId,
          appName: appName,
          minutesUsed: 0,
          lastUsed: data.updatedAt || data.date,
          deviceInfo: data.deviceInfo || {},
        };
      }
      usageData[appId].minutesUsed = Math.max(usageData[appId].minutesUsed, data.minutesUsed);
      
      // Keep track of the most recent usage
      const currentLastUsed = new Date(usageData[data.appId].lastUsed);
      const docLastUsed = new Date(data.lastUpdated || data.date);
      if (docLastUsed > currentLastUsed) {
        usageData[data.appId].lastUsed = data.lastUpdated || data.date;
      }
    });
    
    // Convert to array and sort by minutes used
    return Object.values(usageData)
      .sort((a, b) => b.minutesUsed - a.minutesUsed);
  } catch (error) {
    console.error("Error fetching app usage:", error);
    return [];
  }
}

export async function getDailyUsageStats(childUid: string): Promise<{
  totalTime: number;
  mostUsedApp: string;
  appCount: number;
  recentApps: AppUsage[];
}> {
  try {
    const today = new Date().toISOString().split('T')[0];
    const usageData = await getAppUsage(childUid, today, today);
    
    return {
      totalTime: usageData.reduce((sum, app) => sum + app.minutesUsed, 0),
      mostUsedApp: usageData[0]?.appName || 'None',
      appCount: usageData.length,
      recentApps: usageData.slice(0, 5), // Top 5 most used apps
    };
  } catch (error) {
    console.error("Error fetching daily stats:", error);
    return {
      totalTime: 0,
      mostUsedApp: 'None',
      appCount: 0,
      recentApps: [],
    };
  }
}

export async function getWeeklyTrends(childUid: string): Promise<{
  dailyTotals: { date: string; minutesUsed: number }[];
  weeklyMostUsed: AppUsage[];
}> {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    
    const usageRef = collection(db, `children/${childUid}/usage`);
    const q = query(usageRef,
      where("date", ">=", startDate.toISOString().split('T')[0]),
      where("date", "<=", endDate.toISOString().split('T')[0]),
      orderBy("date", "desc")
    );
    
    const querySnapshot = await getDocs(q);
    const dailyData: Record<string, number> = {};
    const appTotals: Record<string, AppUsage> = {};
    
    // Initialize daily totals for the last 7 days
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      dailyData[date.toISOString().split('T')[0]] = 0;
    }
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      // Update daily totals
      dailyData[data.date] = (dailyData[data.date] || 0) + data.minutesUsed;
      
      // Update app totals
      if (!appTotals[data.appId]) {
        appTotals[data.appId] = {
          appId: data.appId,
          appName: data.appName,
          minutesUsed: 0,
        };
      }
      appTotals[data.appId].minutesUsed += data.minutesUsed;
    });
    
    return {
      dailyTotals: Object.entries(dailyData)
        .map(([date, minutesUsed]) => ({ date, minutesUsed }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      weeklyMostUsed: Object.values(appTotals)
        .sort((a, b) => b.minutesUsed - a.minutesUsed)
        .slice(0, 5), // Top 5 most used apps this week
    };
  } catch (error) {
    console.error("Error fetching weekly trends:", error);
    return {
      dailyTotals: [],
      weeklyMostUsed: [],
    };
  }
}

export async function getDailyUsage(childUid: string, appId: string, days: number): Promise<AppUsage[]> {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const usageRef = collection(db, `children/${childUid}/usage`);
    const q = query(usageRef, 
      where("appId", "==", appId),
      where("date", ">=", startDate.toISOString().split('T')[0]),
      where("date", "<=", endDate.toISOString().split('T')[0])
    );
    
    const querySnapshot = await getDocs(q);
    const usageData: AppUsage[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      usageData.push({
        appId: data.appId,
        appName: data.appName,
        minutesUsed: data.minutesUsed,
        date: data.date,
      });
    });
    
    return usageData;
  } catch (error) {
    console.error("Error fetching daily usage:", error);
    return [];
  }
}