import DashboardHeader from '../DashboardHeader';

export default function DashboardHeaderExample() {
  return (
    <DashboardHeader
      childName="Alex Johnson"
      totalDailyMinutes={180}
      minutesUsed={85}
    />
  );
}
