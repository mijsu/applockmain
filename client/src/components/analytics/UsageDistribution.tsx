import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface AppUsage {
  appId: string;
  appName: string;
  minutesUsed: number;
}

interface Props {
  data: AppUsage[];
  title: string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export function UsageDistribution({ data, title }: Props) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="minutesUsed"
                nameKey="appName"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={(entry) => `${entry.appName}: ${entry.minutesUsed}m`}
              >
                {data.map((entry, index) => (
                  <Cell key={entry.appId} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}