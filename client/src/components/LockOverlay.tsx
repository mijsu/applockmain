
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface LockOverlayProps {
  appName: string;
  onClose: () => void;
  isParentLock?: boolean;
  reason?: 'parent_lock' | 'time_limit';
}

export default function LockOverlay({ appName, onClose, isParentLock, reason = 'time_limit' }: LockOverlayProps) {
  console.log("LockOverlay rendered with appName:", appName);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
    >
      <div className="text-center space-y-6 p-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ 
            type: "spring", 
            stiffness: 200, 
            damping: 10,
            delay: 0.2 
          }}
        >
          <Lock className="h-24 w-24 mx-auto text-red-500" />
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-2"
        >
          <h2 className="text-3xl font-bold text-white">
            {isParentLock ? "Device Locked" : "Time's Up!"}
          </h2>
          <p className="text-xl text-gray-300">
            {isParentLock 
              ? "Your device has been locked by your parent"
              : `You've reached your daily limit for ${appName}`
            }
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          {!isParentLock ? (
            <>
              <p className="text-gray-400 mb-6">
                Come back tomorrow to play again!
              </p>
              <Button 
                size="lg" 
                onClick={onClose}
                className="bg-primary hover:bg-primary/90"
              >
                Back to Dashboard
              </Button>
            </>
          ) : (
            <p className="text-gray-400 mb-6">
              Please wait for your parent to unlock the device.
            </p>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
